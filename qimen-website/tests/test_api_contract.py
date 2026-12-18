"""Contract tests validating api/qimen.py responses against contracts/qimen-api.schema.json."""
import json
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'api'))

from qimen import run_analysis  # noqa: E402

SCHEMA_PATH = ROOT / 'contracts' / 'qimen-api.schema.json'


def _resolve_ref(root_schema, ref):
    assert ref.startswith('#/'), f'Unsupported $ref: {ref}'
    node = root_schema
    for part in ref[2:].split('/'):
        node = node[part]
    return node


def _check_type(value, expected):
    if isinstance(expected, list):
        return any(_check_type(value, item) for item in expected)
    if expected == 'object':
        return isinstance(value, dict)
    if expected == 'array':
        return isinstance(value, list)
    if expected == 'string':
        return isinstance(value, str)
    if expected == 'integer':
        return isinstance(value, int) and not isinstance(value, bool)
    if expected == 'boolean':
        return isinstance(value, bool)
    if expected == 'null':
        return value is None
    raise AssertionError(f'Unsupported schema type: {expected}')


def validate_schema(instance, schema, root_schema, path='$'):
    if '$ref' in schema:
        schema = _resolve_ref(root_schema, schema['$ref'])
    if 'type' in schema:
        if not _check_type(instance, schema['type']):
            raise AssertionError(f"{path}: expected type {schema['type']}, got {type(instance).__name__} ({instance!r})")
    if 'enum' in schema and instance not in schema['enum']:
        raise AssertionError(f"{path}: value {instance!r} not in enum {schema['enum']}")
    if isinstance(instance, str) and 'minLength' in schema and len(instance) < schema['minLength']:
        raise AssertionError(f"{path}: string length {len(instance)} < minLength {schema['minLength']}")
    if isinstance(instance, list):
        if 'minItems' in schema and len(instance) < schema['minItems']:
            raise AssertionError(f"{path}: array length {len(instance)} < minItems {schema['minItems']}")
        if 'maxItems' in schema and len(instance) > schema['maxItems']:
            raise AssertionError(f"{path}: array length {len(instance)} > maxItems {schema['maxItems']}")
        if 'items' in schema:
            for idx, item in enumerate(instance):
                validate_schema(item, schema['items'], root_schema, f'{path}[{idx}]')
    if isinstance(instance, dict):
        for req in schema.get('required', []):
            if req not in instance:
                raise AssertionError(f'{path}: missing required field {req!r}')
        for key, prop_schema in schema.get('properties', {}).items():
            if key in instance:
                validate_schema(instance[key], prop_schema, root_schema, f'{path}.{key}')


class QimenApiContractTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.root_schema = json.loads(SCHEMA_PATH.read_text(encoding='utf-8'))

    def assertMatchesDef(self, payload, def_name):
        validate_schema(payload, {'$ref': f'#/$defs/{def_name}'}, self.root_schema)

    def test_chart_mode_matches_contract(self):
        res = run_analysis({'mode': 'chart', 'time': '2026-06-22 14:30'})
        self.assertMatchesDef(res, 'chartResponse')
        self.assertEqual(sorted(c['palace'] for c in res['cells']), list(range(1, 10)))

    def test_all_12_event_categories_match_contract(self):
        categories = [
            ('事业官运', '近期换工作或晋升前景如何？'),
            ('求财', '短期合作投资与回款如何？'),
            ('婚姻', '这段感情发展走势如何？'),
            ('健康', '长辈近期调养恢复走势如何？'),
            ('官司', '合同纠纷起诉与调解走势如何？'),
            ('考试', '这次资格考试发挥和录取前景如何？'),
            ('出行', '下周出差高铁行程是否顺畅？'),
            ('走失', '手机在商场丢了能找回吗？'),
            ('择吉', '所选时辰开业动土是否合宜？'),
            ('天气', '明天会不会下雨？'),
            ('风水阳宅', '新居阳宅居住气场如何？'),
            ('风水阴宅', '祖坟阴宅气场如何？'),
        ]
        for category, question in categories:
            with self.subTest(category=category):
                res = run_analysis({
                    'mode': 'event',
                    'time': '2026-06-22 14:30',
                    'category': category,
                    'question': question,
                    'outcome': '结合现实结果核验',
                })
                self.assertMatchesDef(res, 'eventResponse')
                self.assertEqual(sorted(c['palace'] for c in res['cells']), list(range(1, 10)))

    def test_compare_review_cases_lifetime_modes_match_contract(self):
        self.assertMatchesDef(
            run_analysis({'mode': 'compare', 'time': '2026-06-22 14:30', 'sourcePalace': 4, 'targetPalaces': [1, 6]}),
            'compareResponse',
        )
        self.assertMatchesDef(
            run_analysis({'mode': 'review', 'time': '2026-06-22 14:30', 'transcription': {'盘头': {'局式': '阴遁九局'}, '九宫': {}}}),
            'reviewResponse',
        )
        self.assertMatchesDef(
            run_analysis({'mode': 'cases', 'category': '求财'}),
            'casesResponse',
        )
        self.assertMatchesDef(
            run_analysis({'mode': 'lifetime', 'birth': '1995-08-15 10:30', 'order': '九宫数序'}),
            'lifetimeResponse',
        )


if __name__ == '__main__':
    unittest.main()
