import sys
import unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'api'))
from qimen import run_analysis

BASE = {'time': '2026-06-22 12:00', 'category': '求财', 'question': '合同尾款能否回收', 'outcome': '收到尾款'}

class ApiTest(unittest.TestCase):
    def test_chart_and_prediction_share_v26(self):
        result = run_analysis(BASE)
        self.assertEqual(result['header']['ju_name'], '阴遁九局')
        self.assertEqual(result['header']['值使'], ('死门', '震3'))
        self.assertEqual(next(c for c in result['cells'] if c['palace'] == 3)['gate'], '死门')
        self.assertEqual(result['scope']['主用神'], '伤门')
        self.assertIn('【本问】', result['report'])
    def test_question_specific_scope(self):
        result = run_analysis({**BASE, 'category': '考试', 'question': '孩子考试通过吗', 'outcome': '考试通过'})
        self.assertEqual(result['scope']['主用神'], '时干')
    def test_rain_stopping_inverts(self):
        result = run_analysis({**BASE, 'category': '天气', 'question': '雨停转晴吗', 'outcome': '雨停转晴'})
        self.assertEqual(result['scope']['主用神'], '天蓬')
        self.assertTrue(result['scope']['评分反向'])
    def test_no_horizon_keeps_candidates(self):
        self.assertIn('未提供观察期限', run_analysis(BASE)['timingNote'])
    def test_bad_inputs_rejected(self):
        for change in ({'time': '2026-02-30 12:00'}, {'category': '终身局'}, {'question': ''}, {'firstMover': 'anything'}, {'time': '1800-01-01 12:00'}):
            with self.subTest(change=change), self.assertRaises(ValueError):
                run_analysis({**BASE, **change})

class ExpandedApiTest(unittest.TestCase):
    def test_lifetime_without_hour_stops(self):
        result = run_analysis({'mode':'lifetime','birth':'1990-01-01'})
        self.assertEqual(result['status']['状态'], '出生时辰待核')
        self.assertNotIn('header', result)
    def test_lifetime_with_comparison_and_focus(self):
        result = run_analysis({'mode':'lifetime','birth':'1990-01-01 12:00','compareOrder':True,'focus':'事业官运'})
        self.assertEqual(len(result['stages']), 8)
        self.assertEqual(result['focus'], '事业官运')
        self.assertTrue(result['orderComparison']['差异阶段'])
        self.assertTrue(result['focusReport'])
    def test_solar_time_requires_longitude(self):
        with self.assertRaises(ValueError): run_analysis({**BASE,'trueSolar':True})
        result = run_analysis({**BASE,'trueSolar':True,'longitude':121.47})
        self.assertTrue(result['header']['use_true_solar'])
        self.assertEqual(result['header']['longitude'],121.47)
    def test_review_preserves_unknown_and_flags_differences(self):
        result=run_analysis({'mode':'review','time':BASE['time'],'transcription':{'盘头':{'局式':'阳遁一局'}}})
        self.assertEqual(result['review']['状态'],'存在差异')
        self.assertGreater(len(result['review']['未读或未提供']),0)
        self.assertEqual(result['review']['差异'][0]['字段'],'局式')
    def test_case_search_and_safe_summary(self):
        result=run_analysis({'mode':'cases','category':'求财'})
        self.assertEqual(result['status'],'命中')
        self.assertTrue(result['items'])
        self.assertIn('basis',result['items'][0])
    def test_comparison_uses_same_chart(self):
        result=run_analysis({'mode':'compare','time':BASE['time'],'sourcePalace':4,'targetPalaces':[1,6]})
        self.assertEqual(result['source']['palace'],4)
        self.assertEqual([x['palace'] for x in result['targets']],[1,6])
        self.assertIn('人工复核',result['note'])
    def test_manual_bureau_and_screenshot_partial(self):
        result=run_analysis({**BASE,'manualJu':'阴遁二局'})
        self.assertEqual(result['header']['ju_name'],'阴遁二局')
        self.assertEqual(result['header']['term'],None)
    def test_event_case_references(self):
        result=run_analysis(BASE)
        self.assertEqual(result['cases']['检索状态'],'命中')
        self.assertTrue(result['cases']['书例'])

class AdditionalCapabilitiesTest(unittest.TestCase):
    def test_manual_four_pillars(self):
        result = run_analysis({**BASE, 'mode':'manual','manualGanzhi':'丙午年 甲午月 丁卯日 丙午时','manualJu':'阴遁九局'})
        self.assertEqual(result['header']['值使'], ('死门','震3'))
        self.assertEqual(result['scope']['主用神'], '伤门')
    def test_manual_requires_bureau(self):
        with self.assertRaises(ValueError): run_analysis({**BASE,'mode':'manual','manualGanzhi':'丙午年 甲午月 丁卯日 丙午时'})
    def test_transcription_all_fields(self):
        from calendar_util import auto_pan
        from workflow import chart_header
        from chart_review import snapshot
        chart,info=auto_pan(BASE['time'],use_true_solar=False)
        reference=snapshot(chart,chart_header(chart,info))
        result=run_analysis({'mode':'review','time':BASE['time'],'transcription':reference})
        self.assertEqual(result['review']['状态'],'全部一致')
        self.assertEqual(result['review']['差异'],[])
    def test_solar_boundary_produces_distinct_hour_when_corrected(self):
        normal=run_analysis({**BASE,'time':'2026-07-11 21:02'})
        solar=run_analysis({**BASE,'time':'2026-07-11 21:02','trueSolar':True,'longitude':116.41})
        self.assertNotEqual(normal['header']['bazi']['hour'], solar['header']['bazi']['hour'])
    def test_casebook_original_and_feedback_separated(self):
        import tempfile, os
        from casebook import record, feedback, read_case
        with tempfile.TemporaryDirectory() as folder:
            db=os.path.join(folder,'cases.db')
            record(db,'1','事前判断',{'来源':'自测','盘面':'示例','问题':'回款','原断':'观察','可观察结果':'到账','观察窗口':'一周','失效条件':'未到账'})
            feedback(db,'f1','1','结果未知','未收到反馈','2026-06-30')
            item=read_case(db,'1')
            self.assertEqual(item['原始记录']['原断'],'观察')
            self.assertEqual(item['历次反馈'][0][1],'结果未知')
    def test_unmapped_case_is_explicit(self):
        result=run_analysis({'mode':'cases','category':'健康','technique':'不存在标签'})
        self.assertEqual(result['items'],[])
        self.assertNotEqual(result['status'],'命中')

class UnifiedPageTest(unittest.TestCase):
    def test_chart_only_matches_event_chart(self):
        chart = run_analysis({'mode':'chart','time':BASE['time']})
        event = run_analysis(BASE)
        self.assertEqual(chart['header'], event['header'])
        self.assertEqual(chart['cells'], event['cells'])
        self.assertNotIn('report', chart)
    def test_confirmed_sheng_gate_is_earth(self):
        from analyze import gate_wuxing
        from pan_engine import gate_wuxing as pan_gate_wuxing
        self.assertEqual(gate_wuxing['生门'], '土')
        self.assertEqual(pan_gate_wuxing['生门'], '土')
    def test_disabled_true_solar_omits_longitude_warning(self):
        result = run_analysis(BASE)
        self.assertIn('未做真太阳时校正', result['timeConvention'])
        self.assertNotIn('默认经度', result['report'])
    def test_manual_chinese_ju_parses_number(self):
        from calendar_util import auto_pan
        _, info = auto_pan(BASE['time'], use_true_solar=False, ju='阴遁二局')
        self.assertEqual(info['ju_name'], '阴遁二局')
        self.assertEqual(info['ju'], 2)
    def test_cells_carry_keying_and_structured_package(self):
        result = run_analysis(BASE)
        center = next(c for c in result['cells'] if c['palace'] == 5)
        outer = next(c for c in result['cells'] if c['palace'] == 3)
        self.assertIn('中宫寄', center['summary'])
        self.assertTrue(outer['keying'])
        self.assertIn(outer['innerOuter'], ('内盘', '外盘'))
        self.assertIn('tendency', result['structured'])
        self.assertIn('eye', result['structured'])


class VerdictNarrativeTest(unittest.TestCase):
    def test_time_only_chart_returns_complete_verdict(self):
        result = run_analysis({'mode': 'chart', 'time': '2026-06-22 14:30'})
        self.assertIn('verdict', result)
        v = result['verdict']
        self.assertEqual(v['tag'], '综合时局推演')
        self.assertTrue(v['conclusion'])
        self.assertGreaterEqual(len(v['grounds']), 3)
        self.assertEqual(len(v['actions']), 3)

    def test_marriage_dual_birth_year_conversion_and_switch(self):
        r1 = run_analysis({
            'mode': 'event',
            'time': '2026-06-22 14:30',
            'category': '婚姻',
            'question': '目前未婚，在与异性交往，这段感情怎么样？',
            'outcome': '关系明朗推进',
            'yearLife': '1997',
            'gender': '女',
        })
        self.assertEqual(r1['verdict']['yearLifeInfo']['self']['gz'], '丁丑')
        r2 = run_analysis({
            'mode': 'event',
            'time': '2026-06-22 14:30',
            'category': '婚姻',
            'question': '能不能结婚？',
            'outcome': '顺利结婚',
            'yearLife': '1999',
            'targetYearLife': '1964',
            'gender': '女',
        })
        self.assertEqual(r2['verdict']['yearLifeInfo']['self']['gz'], '己卯')
        self.assertEqual(r2['verdict']['yearLifeInfo']['target']['gz'], '甲辰')
        self.assertEqual(r2['verdict']['yearLifeInfo']['target']['stem'], '壬')
        self.assertEqual(len(r2['verdict']['grounds']), 4)

    def test_health_and_finance_verdicts(self):
        health = run_analysis({
            'mode': 'event',
            'time': '2009-05-25 19:26',
            'category': '健康',
            'question': '奶奶病情状态怎么样？',
            'outcome': '体征平稳',
        })
        self.assertEqual(health['verdict']['tag'], '问身心健康')
        self.assertIn('天芮', ''.join(b for g in health['verdict']['grounds'] for b in g['bullets']))
        fin = run_analysis(BASE)
        self.assertEqual(fin['verdict']['tag'], '问财运投资')
        self.assertIn('生门', ''.join(b for g in fin['verdict']['grounds'] for b in g['bullets']))

    def test_weather_verdict_is_weather_specific(self):
        weather = run_analysis({
            'mode': 'event',
            'time': '2026-12-07 11:45',
            'category': '天气',
            'question': '明天天气怎么样',
            'outcome': '观察当地晴雨实况',
        })
        v = weather['verdict']
        self.assertEqual(v['tag'], '问晴雨气象')
        full_text = v['conclusion'] + ' '.join(b for g in v['grounds'] for b in g['bullets'])
        self.assertIn('天蓬', full_text)
        self.assertIn('天英', full_text)
        self.assertIn('天辅', full_text)
        self.assertIn('气象预报', full_text + ' '.join(v['actions']))
        for off_topic in ('单据文书', '所谋事项', '审批签约', '主客换位'):
            self.assertNotIn(off_topic, full_text)

    def test_domain_verdicts_include_specialized_analysis_and_actions(self):
        cases = [
            ('官司', '这个合同纠纷起诉胜诉机会如何？', ('裁决与审理风向', '惊门', '六合', '执业律师')),
            ('出行', '下周出差乘高铁出行是否顺畅？', ('行程通道看开门', '驿马', '缓冲时间')),
            ('择吉', '这个时辰开业择日是否合适？', ('硬伤排查', '吉门配合校验', '备选时段')),
            ('求财', '短期合作投资项目的回款与利润如何？', ('利润看生门', '本金甲子戊', '不构成投资建议')),
            ('事业官运', '近期申请晋升新岗位是否顺利？', ('岗位与平台看开门', '年干太岁', '职场推进要点')),
            ('考试', '这次资格考试发挥和录取前景如何？', ('天辅星', '景门', '备考与临场策略')),
            ('走失', '手机在商场丢了能找回来吗？', ('目标方位与远近线索', '现实排查路线')),
        ]
        for category, question, expected_tokens in cases:
            with self.subTest(category=category):
                res = run_analysis({
                    'mode': 'event',
                    'time': '2026-06-22 14:30',
                    'category': category,
                    'question': question,
                    'outcome': '结合现实节点复盘验证',
                })
                v = res['verdict']
                full_text = ' '.join(
                    [v['tag'], v['headline'], v['conclusion']]
                    + [b for g in v['grounds'] for b in ([g['title']] + g['bullets'])]
                    + v['actions']
                )
                for token in expected_tokens:
                    self.assertIn(token, full_text)

    def test_zhang_zhichun_kun2_jigong_and_general_question_mode(self):
        # 阳遁中五寄坤二：坤二宫应含地盘寄干克应，中五摘要应为「中宫寄坤二」
        yang = run_analysis({
            'mode': 'chart',
            'time': '2026-06-16 12:00',
            'question': '今天顺不顺利？',
        })
        center = next(c for c in yang['cells'] if c['palace'] == 5)
        kun2 = next(c for c in yang['cells'] if c['palace'] == 2)
        self.assertEqual(center['summary'], '中宫寄坤二')
        self.assertEqual(len(kun2['earth']), 2)
        self.assertTrue(any(row.get('位置') in ('地盘寄干', '寄干') for row in kun2['keying']))
        self.assertEqual(yang['verdict']['tag'], '综合时局推演')

    def test_invalid_birth_year_rejected(self):
        for bad in ('1850', '甲卯'):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                run_analysis({'mode': 'chart', 'time': '2026-06-22 14:30', 'yearLife': bad})

    def test_specialized_lost_fengshui_and_no_auspicious_bottleneck(self):
        # 1. 风水阳宅/阴宅专属直断
        fs = run_analysis({
            'mode': 'event',
            'time': '2004-07-21 08:40',
            'category': '风水阳宅',
            'question': '这套住宅居住环境如何？',
        })
        self.assertEqual(fs['verdict']['tag'], '问阳宅环境')
        self.assertIn('阳宅', fs['verdict']['conclusion'])
        self.assertNotIn('飞鸟跌穴', fs['verdict']['conclusion'].split('核心卡点在于')[-1] if '核心卡点在于' in fs['verdict']['conclusion'] else '')

        # 2. 通用/竞争/官司盘中吉格不得被归为“但另一方面”的负面短板
        for ts, cat in [('1999-02-20 10:30', '官司'), ('2001-06-11 13:20', '事业官运')]:
            res = run_analysis({'mode': 'event', 'time': ts, 'category': cat, 'question': f'问{cat}'})
            conc = res['verdict']['conclusion']
            if '但另一方面' in conc:
                neg_part = conc.split('但另一方面', 1)[1]
                for good_geju in ('青龙转光', '狱神得奇', '飞鸟跌穴', '青龙返首'):
                    self.assertNotIn(good_geju, neg_part)

        # 3. 健康危重局（天芮临死门玄武）不得误判为 good
        health = run_analysis({
            'mode': 'event',
            'time': '2016-12-02 17:48',
            'category': '健康',
            'question': '问长辈重病走势',
        })
        self.assertEqual(health['verdict']['tendencyLevel'], 'caution')


if __name__ == '__main__':
    unittest.main()


