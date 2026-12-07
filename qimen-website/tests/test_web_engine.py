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
    "event_scope.py", "chart_review.py", "original_cases.py", "prediction_conclusion.py", "shenqi_cases.sqlite",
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

    def test_public_conclusion_changes_with_its_chart_and_hides_raw_analysis(self):
        base = {"mode": "event", "question": "这笔尾款本月能到账吗？", "presentation": "conclusion"}
        edge, mixed, slow = browser_results([
            {**base, "time": "2026-12-07 11:01"},
            {**base, "time": "2026-12-10 12:30"},
            {**base, "time": "2026-12-11 12:30"},
        ])
        self.assertIn("核对起局", edge["verdict"]["title"])
        self.assertIn("暂不能定", mixed["verdict"]["title"])
        self.assertIn("有阻力", slow["verdict"]["title"])
        self.assertIn("以实际到账为准", slow["verdict"]["action"])
        self.assertIn("本月", slow["verdict"]["window"])
        for result in (edge, mixed, slow):
            self.assertFalse({"report", "cases", "timingNote"} & result.keys())
            self.assertEqual(set(result["scope"]), {"观察期限"})

    def test_public_conclusion_does_not_make_medical_or_money_decisions(self):
        base = {"mode": "event", "time": "2026-12-11 12:30", "presentation": "conclusion"}
        health, trading, unclear = browser_results([
            {**base, "question": "病情会不会好转？"},
            {**base, "question": "明天股票能不能买入？", "category": "求财"},
            {**base, "question": "昨天或明天面试能录用吗？", "category": "事业官运",
             "asker": "A", "subject": "B"},
        ])
        self.assertIn("不根据盘面判断病情", health["verdict"]["conclusion"])
        self.assertEqual(trading["verdict"]["window"], "")
        self.assertIn("专业判断", trading["verdict"]["conclusion"])
        self.assertIn("代问", unclear["verdict"]["conclusion"])
        self.assertEqual(unclear["verdict"]["window"], "此时不定应期。")

    def test_ordinary_weather_gets_a_reading_but_not_a_forecast(self):
        base = {"mode": "event", "presentation": "conclusion", "category": "天气"}
        screenshot, edge, warning, stops, mixed = browser_results([
            {**base, "time": "2026-12-07 11:45", "question": "明天天气怎么样"},
            {**base, "time": "2026-12-07 11:01", "question": "明天天气怎么样"},
            {**base, "time": "2026-12-07 11:45", "question": "明天有暴雨预警吗？"},
            {**base, "time": "2026-12-07 11:45", "question": "明天的雨会不会停"},
            {**base, "time": "2026-07-15 12:30", "question": "明天晴还是下雨？"},
        ])
        self.assertEqual(screenshot["verdict"]["title"], "盘面偏阴，带雨意")
        self.assertIn("明天", screenshot["verdict"]["window"])
        self.assertIn("非气象预报", screenshot["verdict"]["certainty"])
        self.assertNotIn("report", screenshot)
        self.assertEqual(edge["verdict"]["title"], "晴雨先待核")
        self.assertIn("暴雨", warning["verdict"]["title"])
        self.assertIn("雨势未见明显转弱", stops["verdict"]["title"])
        self.assertEqual(mixed["verdict"]["title"], "晴雨暂不明")

    def test_case_style_matches_method_and_keeps_current_chart_facts(self):
        base = {"mode": "event", "presentation": "conclusion", "time": "2026-12-07 11:45",
                "trueSolar": False}
        weather, debt, doc, exam, interview, extreme = browser_results([
            {**base, "question": "明天天气怎么样"},
            {**base, "question": "月底前尾款能到账吗"},
            {**base, "question": "我的发票丢失了"},
            {**base, "question": "女儿这次考试能通过吗"},
            {**base, "question": "这场面试能通过吗"},
            {**base, "question": "明天有暴雨预警吗"},
        ])
        for result, expected in zip((weather, debt, doc, exam), ("25", "15", "18", "11")):
            verdict = result["verdict"]
            self.assertEqual(verdict["caseReference"]["id"], expected)
            self.assertTrue(verdict["analysisBrief"])
            self.assertNotIn("outcome", verdict["caseReference"])
            self.assertFalse({"report", "cases", "timingNote"} & result.keys())
        self.assertIn("壬落坤2逢空", weather["verdict"]["analysisBrief"])
        self.assertIn("不按大雨或持续下雨断", weather["verdict"]["conclusion"])
        self.assertIn("天乙未定位", debt["verdict"]["analysisBrief"])
        self.assertIn("景门文书", doc["verdict"]["analysisBrief"])
        self.assertEqual(interview["verdict"]["caseReference"]["status"], "unmatched")
        self.assertNotIn("caseReference", extreme["verdict"])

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
