#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
verify-benchmark.py · 时家奇门回归基准门禁脚本（npm run verify:benchmark）

验证 4 项核心质量底线，防止后续迭代引起排盘或断语退化：
1. 拆补法 / 置闰法双法定局一致性与边界自洽
2. 终身局白话总断与专项直断完整性
3. 跨 10 大领域代表性实战金标：
   - 0 明显逻辑 Bug（大吉格不得出现在“核心卡点在于”或“但另一方面”的负面描述中）
   - 0 致命乐观误断（危重/破败局不得误判为 good）
   - 100% 专项领域用神覆盖
   - >= 90% 未反向误断率
"""

import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
sys.path.insert(0, os.path.join(ROOT, 'qimen_engine'))

from api.qimen import run_analysis  # noqa: E402
from calendar_util import determine_ju  # noqa: E402

AUSPICIOUS_GEJU = (
    '飞鸟跌穴', '青龙返首', '狱神得奇', '奇仪相佐', '玉女奇生',
    '青龙耀明', '青龙转光', '日月并行', '星奇朱雀',
)

DOMAIN_KEYWORDS = {
    '健康': ('天芮', '天心', '乙奇', '就医', '病', '调养'),
    '求财': ('生门', '戊', '财', '资金', '利润', '收益'),
    '婚姻': ('六合', '乙', '庚', '感情', '婚', '关系'),
    '走失': ('内盘', '外盘', '伏吟', '反吟', '方位', '寻', '找回'),
    '风水阳宅': ('阳宅', '生门', '死门', '地基', '环境', '居住'),
    '风水阴宅': ('阴宅', '生门', '死门', '地基', '环境'),
    '官司': ('开门', '惊门', '争讼', '裁决', '调解'),
    '事业官运': ('开门', '值符', '岗位', '平台'),
    '天气': ('天蓬', '天英', '雨', '晴', '水汽'),
    '出行': ('开门', '驿马', '行程', '出行'),
}

# (id, datetime, category, question, expected_direction: positive/negative/mixed)
BENCHMARK_CASES = [
    ('B01', '2016-12-02 17:48', '健康', '问长辈重病走势', 'negative'),
    ('B02', '2000-07-17 07:30', '健康', '问呼吸系统重病走势', 'negative'),
    ('B03', '2018-08-03 13:58', '健康', '问孕期产检结果', 'negative'),
    ('B04', '1997-11-03 13:30', '健康', '问家中老人安全健康', 'negative'),
    ('B05', '1996-12-26 10:00', '求财', '问辞职办厂投资求财', 'negative'),
    ('B06', '1997-09-03 09:30', '求财', '问向人借钱能否借到', 'negative'),
    ('B07', '2009-05-15 13:10', '求财', '问大宗交易能否成交', 'negative'),
    ('B08', '1997-05-07 17:40', '求财', '问买入字画转卖能否获利', 'positive'),
    ('B09', '2009-07-01 08:51', '婚姻', '问感情关系走向', 'negative'),
    ('B10', '2015-07-20 10:00', '婚姻', '问婚姻能否维持', 'negative'),
    ('B11', '2005-03-09 18:40', '婚姻', '问相亲对象能否成', 'negative'),
    ('B12', '1998-11-10 21:08', '婚姻', '问当前婚姻状态', 'negative'),
    ('B13', '1997-07-10 13:50', '走失', '问遗失证件能否找回', 'positive'),
    ('B14', '2009-10-13 11:15', '走失', '问被盗自行车能否找回', 'negative'),
    ('B15', '1997-10-07 22:50', '走失', '问人车外出失联情况', 'negative'),
    ('B16', '2004-07-21 08:40', '风水阳宅', '问住宅环境吉凶', 'mixed'),
    ('B17', '2004-07-13 08:50', '风水阳宅', '问阳宅周边环境影响', 'negative'),
    ('B18', '2002-03-12 14:00', '风水阴宅', '问祖坟阴宅环境', 'negative'),
    ('B19', '1999-02-20 10:30', '官司', '问谈判冲突与争端走向', 'negative'),
    ('B20', '1998-02-07 13:20', '官司', '问对峙争端是否升级', 'positive'),
    ('B21', '2009-10-28 14:56', '事业官运', '问职务提拔能否任命', 'positive'),
    ('B22', '2007-12-06 17:00', '事业官运', '问明天公司面试能否录用', 'negative'),
    ('B23', '1998-08-09 19:30', '天气', '问近期降雨水势走势', 'negative'),
    ('B24', '1998-05-12 15:45', '天气', '问今年是否会有大水', 'positive'),
]


def check_dual_ju_methods():
    cb = determine_ju(1999, 2, 20, hour=10.5, method='chaibu')
    zr = determine_ju(1999, 2, 20, hour=10.5, method='zhirun')
    assert cb['yin_yang'] == '阳' and cb['ju'] == 6, f'拆补法异常: {cb}'
    assert zr['yin_yang'] == '阳' and zr['ju'] == 5, f'置闰法异常: {zr}'

    r_cb = run_analysis({'mode': 'chart', 'time': '1999-02-20 10:30', 'juMethod': 'chaibu'})
    r_zr = run_analysis({'mode': 'chart', 'time': '1999-02-20 10:30', 'juMethod': 'zhirun'})
    assert r_cb['header']['ju_name'] == '阳遁六局' and '拆补' in r_cb['header']['体系']
    assert r_zr['header']['ju_name'] == '阳遁五局' and '置闰' in r_zr['header']['体系']


def check_lifetime_verdict():
    res = run_analysis({
        'mode': 'lifetime',
        'birth': '1990-08-15 10:30',
        'order': '九宫数序',
        'focus': '事业官运',
        'gender': '男',
        'juMethod': 'zhirun',
    })
    assert res['mode'] == 'lifetime' and isinstance(res['verdict'], dict)
    for k in ('tag', 'headline', 'tendencyLabel', 'tendencyLevel', 'conclusion', 'grounds', 'actions'):
        assert res['verdict'].get(k), f'终身局白话总断缺少字段: {k}'
    assert res['verdict']['tendencyLevel'] in ('good', 'neutral', 'caution')
    assert isinstance(res['focusVerdict'], dict) and res['focusVerdict'].get('conclusion')


def check_verdict_benchmark():
    total = len(BENCHMARK_CASES)
    non_reverse = 0
    fatal_optimistic = []
    logic_bugs = []
    domain_hits = 0

    for cid, dt, cat, q, gold in BENCHMARK_CASES:
        res = run_analysis({'mode': 'event', 'time': dt, 'category': cat, 'question': q})
        v = res['verdict']
        lvl = v['tendencyLevel']
        text = f"{v['headline']} {v['conclusion']}"

        if gold == 'negative' and lvl == 'good':
            fatal_optimistic.append((cid, cat, lvl, v['tendencyLabel']))
        elif gold == 'positive' and lvl == 'caution':
            pass
        else:
            non_reverse += 1

        kws = DOMAIN_KEYWORDS.get(cat, ())
        if any(k in text for k in kws):
            domain_hits += 1
        else:
            raise AssertionError(f'{cid}({cat}) 缺少专项关键词 {kws}: {text[:120]}')

        for gj in AUSPICIOUS_GEJU:
            if '核心卡点在于' in text and gj in text.split('核心卡点在于', 1)[1][:60]:
                logic_bugs.append((cid, f'吉格误当卡点:{gj}'))
            if '但另一方面' in text and gj in text.split('但另一方面', 1)[1][:60]:
                logic_bugs.append((cid, f'吉格误当风险:{gj}'))

    rate = non_reverse / total
    print(
        f'基准门禁统计：共 {total} 例 | 未反向误断 {non_reverse}/{total} ({rate*100:.1f}%) | '
        f'致命乐观误断 {len(fatal_optimistic)} 例 | 专项覆盖 {domain_hits}/{total} | 逻辑Bug {len(logic_bugs)} 例'
    )
    assert not logic_bugs, f'检出逻辑 Bug: {logic_bugs}'
    assert not fatal_optimistic, f'检出致命乐观误断: {fatal_optimistic}'
    assert domain_hits == total, f'专项覆盖未达 100%: {domain_hits}/{total}'
    assert rate >= 0.90, f'未反向误断率低于 90% 门禁: {rate*100:.1f}%'


def main():
    check_dual_ju_methods()
    check_lifetime_verdict()
    check_verdict_benchmark()
    print('Benchmark 回归基准全部通过 ✓')


if __name__ == '__main__':
    main()
