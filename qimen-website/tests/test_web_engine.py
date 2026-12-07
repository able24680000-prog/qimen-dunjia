"""Check the Python entry point loaded by the browser, not the legacy JS engine."""

import json
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
ENGINE_FILES = (
    "analyze.py", "pan_engine.py", "calendar_util.py", "workflow.py",
    "event_scope.py", "chart_review.py", "original_cases.py", "shenqi_cases.sqlite",
)


def browser_results(inputs):
    # A fresh interpreter prevents imports from tests/test_shijia_api.py from
    # redirecting these checks to the non-browser copy of the engine.
    code = """
import json, sys
sys.path.insert(0, sys.argv[1])
from qimen import run_analysis
print(json.dumps([run_analysis(item) for item in json.load(sys.stdin)]))
"""
    result = subprocess.run(
        [sys.executable, "-B", "-c", code, str(PUBLIC / "qimen_api")],
        input=json.dumps(inputs), text=True, encoding="utf-8", capture_output=True, check=True,
        cwd=PUBLIC, timeout=30,
    )
    return json.loads(result.stdout)


class BrowserEngineTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        stamps = (
            "2024-02-03 22:59", "2024-02-03 23:00",
            "2024-02-04 16:00", "2024-02-04 17:00", "2024-02-04 16:26",
            "2026-06-16 12:00", "2026-06-22 12:00",
        )
        cls.results = dict(zip(stamps, browser_results([
            {"mode": "chart", "time": stamp} for stamp in stamps
        ])))

    def test_submitted_time_changes_day_at_23(self):
        before = self.results["2024-02-03 22:59"]["header"]["bazi"]
        after = self.results["2024-02-03 23:00"]["header"]["bazi"]
        self.assertEqual((before["day"], before["hour"]), ("丁酉", "辛亥"))
        self.assertEqual((after["day"], after["hour"]), ("戊戌", "壬子"))

    def test_results_on_both_sides_of_spring_boundary(self):
        checks = (
            ("2024-02-04 16:00", ("大寒", "癸卯", "乙丑", "阳遁三局")),
            ("2024-02-04 17:00", ("立春", "甲辰", "丙寅", "阳遁八局")),
        )
        for stamp, expected in checks:
            with self.subTest(stamp=stamp):
                header = self.results[stamp]["header"]
                self.assertEqual(
                    (header["term"], header["bazi"]["year"], header["bazi"]["month"], header["ju_name"]),
                    expected,
                )

    def test_spring_boundary_returns_caution_without_claiming_minute_precision(self):
        header = self.results["2024-02-04 16:26"]["header"]
        self.assertTrue(any(note.startswith("接近立春交节") for note in header["input_notes"]))
        far = self.results["2024-02-04 17:00"]["header"]
        self.assertFalse(any(note.startswith("接近立春交节") for note in far["input_notes"]))

    def test_advanced_modes_retain_boundary_caution(self):
        stamp = "2024-02-04 16:26"
        results = browser_results([
            {"mode": "lifetime", "birth": stamp},
            {"mode": "compare", "time": stamp, "sourcePalace": 4, "targetPalaces": [1, 6]},
            {"mode": "review", "time": stamp, "transcription": {"盘头": {}, "九宫": {}}},
        ])
        expected = self.results[stamp]["header"]["input_notes"]
        for result in results:
            with self.subTest(mode=result["mode"]):
                self.assertEqual(result["header"]["input_notes"], expected)
                self.assertTrue(any(note.startswith("接近立春交节") for note in expected))

    def test_december_boundary_warns_for_estimated_switch(self):
        stamps = ["2026-12-07 10:30", "2026-12-07 10:51", "2026-12-07 11:10"]
        before, near, after = [
            result["header"] for result in browser_results([
                {"mode": "chart", "time": stamp} for stamp in stamps
            ])
        ]
        self.assertEqual((before["term"], before["bazi"]["month"], before["ju_name"]),
                         ("小雪", "己亥", "阴遁八局"))
        self.assertEqual((after["term"], after["bazi"]["month"], after["ju_name"]),
                         ("大雪", "庚子", "阴遁七局"))
        self.assertTrue(any(note.startswith("接近大雪交节") for note in near["input_notes"]))

    def test_direct_prediction_without_optional_fields(self):
        base = {"mode": "event", "time": "2024-02-04 16:26"}
        inferred, selected, detailed = browser_results([
            {**base, "question": "这笔合同的尾款，本月能收到吗？"},
            {**base, "question": "这件事能不能成？", "category": "事业官运"},
            {**base, "question": "尾款什么时候到账？", "category": "求财",
             "outcome": "收到尾款", "horizon": "月底前", "urgency": "急", "firstMover": "本人"},
        ])
        self.assertEqual((inferred["category"], inferred["categoryInferred"]), ("求财", True))
        self.assertEqual(inferred["scope"]["观察结果"], "")
        self.assertTrue(inferred["report"])
        self.assertEqual((selected["category"], selected["categoryInferred"]), ("事业官运", False))
        self.assertEqual(detailed["scope"]["观察结果"], "收到尾款")
        self.assertEqual(detailed["scope"]["观察期限"], "月底前")
        self.assertEqual(detailed["scope"]["行动顺序"], "本人")

    def test_category_is_not_guessed_for_generic_or_conflicting_question(self):
        for question in ("这件事能成吗？", "尾款能到账、面试也能通过吗？"):
            with self.subTest(question=question):
                with self.assertRaises(subprocess.CalledProcessError) as error:
                    browser_results([{"mode": "event", "time": "2024-02-04 16:26", "question": question}])
                self.assertIn("暂时无法确定问的哪一类", error.exception.stderr)

    def test_yang_and_yin_charts_and_nine_palaces(self):
        for stamp, expected in (
            ("2026-06-16 12:00", ("芒种", "阳遁九局", ["天冲", "震3"], ["伤门", "震3"])),
            ("2026-06-22 12:00", ("夏至", "阴遁九局", None, ["死门", "震3"])),
        ):
            with self.subTest(stamp=stamp):
                result = self.results[stamp]
                head = result["header"]
                term, bureau, chief_star, chief_gate = expected
                self.assertEqual((head["term"], head["ju_name"], head["值使"]), (term, bureau, chief_gate))
                if chief_star is not None:
                    self.assertEqual(head["值符"], chief_star)
                self.assertEqual({row["palace"] for row in result["cells"]}, set(range(1, 10)))
                self.assertEqual(len(result["cells"]), 9)
                self.assertTrue(all({"star", "gate", "god", "heaven", "earth", "void", "horse"} <= row.keys()
                                    for row in result["cells"]))

    def test_browser_assets_match_source(self):
        files = [(ROOT / "api/qimen.py", PUBLIC / "qimen_api/qimen.py")]
        files.extend((ROOT / "qimen_engine" / name, PUBLIC / "qimen_engine" / name) for name in ENGINE_FILES)
        for source, deployed in files:
            with self.subTest(file=source.name):
                if source.suffix == ".py":
                    # Ignore CRLF versus LF checkout formatting, not code differences.
                    self.assertEqual(source.read_text(encoding="utf-8"), deployed.read_text(encoding="utf-8"))
                else:
                    self.assertEqual(source.read_bytes(), deployed.read_bytes())


if __name__ == "__main__":
    unittest.main()
