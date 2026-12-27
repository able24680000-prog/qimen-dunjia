# -*- coding: utf-8 -*-
"""
verdict_narrative.py · 时家奇门本地白话直断生成引擎

将 analyze.py 的确定性盘面数据包（九宫星门神干、81 组十干克应、十二长生、四害、
月令旺衰、主客内外盘、双方年命）结合实战断法模型，转化为通俗易读的三段式结构报告：
1. 核心预测结论（conclusion）
2. 分条分析依据（grounds：1 / 2 / 3 / 4…）
3. 行动建议与应期提示（adviceIntro + actions + timingSummary）
"""

import re
from analyze import (
    CHANGSHENG,
    GAN_LIST,
    GENERATES,
    GOD_ORIENT,
    INNER_PALACES,
    JIXING,
    KE,
    ORGAN,
    OPPOSITE,
    PALACE_NAME,
    SEASON_BY_BRANCH,
    STAR_ORIENT,
    XING_WANG,
    analyze,
    detect,
    gan_wuxing,
    gate_palace_relation,
    gate_wuxing,
    palace_relation,
    palace_wuxing,
    seasonal_grade,
    tomb_sources,
)
from pan_engine import branch_order, gan, get_xun_head, real_palace_tp, valid_gz, visible_stem

PALACE_FULL = {
    1: '坎一宫', 2: '坤二宫', 3: '震三宫', 4: '巽四宫', 5: '中五宫',
    6: '乾六宫', 7: '兑七宫', 8: '艮八宫', 9: '离九宫',
}
PALACE_DIR = {
    1: '正北', 2: '西南', 3: '正东', 4: '东南', 5: '中宫',
    6: '西北', 7: '正西', 8: '东北', 9: '正南',
}

JIAZI_60 = [gan[i % 10] + branch_order[i % 12] for i in range(60)]

# 81 组十干克应白话释义（源自 01-core-knowledge 3.4，去除恐吓性古语，保留实战核心象意）
GEJU_DESC = {
    '戊+戊': '双戊伏吟，资金或计划暂时卡滞，道路闭塞，宜守不宜强攻',
    '戊+乙': '青龙和会，有合作聚拢之机，吉凶取决于同宫八门是否通畅',
    '乙+戊': '阴害阳门，表面温和但推进偏慢，更利幕后协调与柔性沟通',
    '戊+丙': '青龙返首（第一吉格），贵人或上级助力明显，主动推进易见成效',
    '丙+戊': '飞鸟跌穴（大吉格），事来就人、顺水推舟，把握现成机会即可省力成事',
    '戊+丁': '青龙耀明，利文书签约、拜访贵人或向上争取资源',
    '丁+戊': '青龙转光，局面有转机与亮点浮现，事业与口碑向好',
    '戊+己': '贵人入狱，核心资源或资金受困于墓库，短期施展不开，需待冲开时机',
    '己+戊': '犬遇青龙，内心有筹划但需吉门配合，否则易空费心力',
    '戊+庚': '值符飞宫，主变动换位、换人或换方案，死守原处反受阻',
    '庚+戊': '天乙伏宫，外部阻力压顶，往往需要调整场地、人选或策略方可破局',
    '戊+辛': '青龙折足，推进中途易遇突发折损或资金耗散，忌冒进重投',
    '辛+戊': '困龙被伤，处境受制，宜低调稳守，强行出头易招财务或口舌损耗',
    '戊+壬': '青龙入天牢，内外条件受限，公私事务推进皆易卡壳',
    '壬+戊': '小蛇化龙，想法渐趋成形，有向上转化与成长的潜力',
    '戊+癸': '青龙华盖，戊癸相合带牵绊，得吉门则合作可成，逢凶门则虚耗拖延',
    '癸+戊': '天乙会合，有合作或感情牵系之象，门吉则顺，门迫则反生纠葛',
    '乙+乙': '日奇伏吟，只宜安分守成、蓄养实力，不宜急于求名求快',
    '乙+丙': '奇仪顺遂，顺势递进之象，但若临凶星凶神须防关系表面和气内藏分歧',
    '丙+乙': '日月并行，阴阳配合得当，公私事务协同推进较为顺畅',
    '乙+丁': '奇仪相佐，最利文书、考试、沟通与方案落地',
    '丁+乙': '玉女奇生，易得巧思、新机缘或柔和贵人帮扶',
    '乙+己': '日奇入墓，想法与才华被琐事遮蔽，门吉尚有救应，门凶则郁结难舒',
    '己+乙': '地户逢星，形势未明朗，宜退守观望、收敛锋芒',
    '乙+庚': '日奇被刑，虽有合象但各怀心思、彼此牵制，易因利益或立场不合争执',
    '庚+乙': '太白逢星，合中带克，往往先热后冷、进退拉锯，宜稳不宜逼',
    '乙+辛': '青龙逃走，主变动抽身、人员流失或一方萌生退意；谈判中反可作以退为进之策',
    '辛+乙': '白虎猖狂，对方攻势较强或矛盾正面激化，硬碰易受挫伤',
    '乙+壬': '日奇入天罗，人际关系纠缠不清，须防背后是非或流程旁生枝节',
    '壬+乙': '小蛇得势，变动中得柔和助力，局势可逐步理顺',
    '乙+癸': '日奇入地网，外部约束较多，宜避开锋芒、暂缓激进动作',
    '癸+乙': '华盖逢星，心思细腻但行动偏缓，得吉门方能平稳落地',
    '丙+丙': '月奇悖师，急躁反复、单据文书易出错漏，须防节外生枝',
    '丙+丁': '星奇朱雀，文书明朗、沟通顺达，利签约宣传与达成共识',
    '丁+丙': '星随月转，局面活跃有新变化，但普通事务须防过热生变、乐极生烦',
    '丙+己': '火悖入刑，热情受压、文书审批或沟通流程易卡在细节',
    '己+丙': '火悖地户，私心与急躁交织，易因误判或边界不清引发互相消耗',
    '丙+庚': '荧入太白，主动出击易损耗财力精力，若是防备风险则代表压力渐退',
    '庚+丙': '白入荧，外部竞争或对手逼近，宜提前设防；若自身占主动则可借势推进',
    '丙+辛': '月奇相合，刚柔相济、合作有妥协空间，谋事与调理皆有转机',
    '辛+丙': '干合悖师，因财或合作权责不清引发口舌分歧，表面合拍实则易起争议',
    '丙+壬': '火入天罗，水火相激、是非较多，主动强推反易陷入被动',
    '壬+丙': '水蛇入火，情绪与局势对冲激烈，硬顶易两败俱伤',
    '丙+癸': '月奇地网，信息不够透明，须防暗中阻力或沟通误会',
    '癸+丙': '华盖悖师，内外步调不一，唯有沉住气理顺规则方能化险为夷',
    '丁+丁': '星奇伏吟，好消息或文书凭证将至，适合聚焦细节稳步收口',
    '丁+己': '火入勾陈，夹杂隐情或私下顾虑，沟通不够坦诚导致推进受阻',
    '己+丁': '朱雀入墓，前期沟通曲折、文书受阻，需耐心梳理后先难后易',
    '丁+庚': '星奇受阻，消息滞后、沟通遇阻隔；若测行人走失反有归来之象',
    '庚+丁': '亭亭之格，易因私情、利益分配或细节分歧引发是非争执',
    '丁+辛': '朱雀入狱，既有卡点松动或旧问题暴露，行事须守规矩留凭据',
    '辛+丁': '狱神得奇，困境中觅得巧门与转机，商业求财或纠错补救多有意外收获',
    '丁+壬': '奇仪相合，表面互动热络、易达成临时默契，但感情中须辨真心与一时吸引',
    '壬+丁': '干合蛇刑，事务与文书互相牵连，节奏匆忙，更需核实条款细节',
    '丁+癸': '朱雀投江，音信沉溺、口舌误解较重，承诺或文书极易落空',
    '癸+丁': '螣蛇夭矫，焦虑纠缠、口舌反复，越急躁催促越容易激化矛盾',
    '己+己': '地户逢鬼，心思郁结、暗藏隐患，强求好事难成，宜先清理旧账与内耗',
    '己+庚': '刑格返名，主客颠倒、先动吃亏，切忌意气用事抢先发难',
    '庚+己': '官府刑格，规则约束极强，易有制度摩擦或严厉问责，务必合规谨慎',
    '己+辛': '游魂入墓，内心迷茫犹疑、底气不足，关系或事务中易藏看不清的隐情',
    '辛+己': '入狱自刑，受自身过往决策或执念所困，有苦难言，不宜孤注一掷',
    '己+壬': '地网高张，变数与情绪冲撞并存，须防暗中纠葛导致局面失控',
    '壬+己': '反吟蛇刑，前后摇摆冲撞，顺势保守尚可安稳，盲目折腾必受其累',
    '己+癸': '地刑玄武，隐忧积聚、进展受困，健康与合作均需及时排查隐患',
    '癸+己': '华盖地户，音信阻隔、沟通闭塞，当下以避让休整、保存实力为上',
    '庚+庚': '太白同宫，双方皆强硬不让，同侪或合作方正面顶牛，极易爆发冲突',
    '庚+辛': '白虎干格，刚猛相撞、阻力重重，远行或强推新事易生波折',
    '辛+庚': '白虎出力，针锋相对、主客相伤，退让一步尚可缓和，强进则矛盾升级',
    '庚+壬': '小格（移荡格），局势动荡未定、音信多变，人或计划皆有游移不定之象',
    '壬+庚': '太白擒蛇，推进缓慢但是非分明，靠实力与规则说话方能立足',
    '庚+癸': '大格，冲撞剧烈、行人不至或沟通中断，重大动作务必暂缓避险',
    '癸+庚': '太白入网，冲动争执易把好局搅空，切忌用强硬手段解决问题',
    '辛+辛': '伏吟天庭，进退两难、自我消耗，急于求变反而容易因小失大',
    '辛+壬': '凶蛇入狱，纠葛缠绕难断，先发难或情绪化争辩者反而失理被动',
    '壬+辛': '螣蛇相缠，纵有表面机会也难安稳，须防信息隐瞒或他人摇摆牵连',
    '辛+癸': '虎投地网，判断易受遮蔽而进退失据，重大决定需按下暂停键核实真相',
    '癸+辛': '网盖天牢，外部限制严密、压力沉重，只宜收缩战线、切勿顶风硬上',
    '壬+壬': '天狱自刑，内部思绪纷乱、外部变数交织，先稳住内部阵脚最为关键',
    '壬+癸': '天罗地网，内外缠绕、界限模糊，感情与合作皆须警惕暧昧不清或私下隐患',
    '癸+壬': '复见螣蛇，局面易生反复或另起炉灶之变，原有约定较难一成不变',
    '癸+癸': '天网四张，四面受缚、视线受阻，当下不宜强行破局，退一步静待网开方吉',
}

GATE_BRIEF = {
    '休门': ('吉门', '主休养调和、从容接纳与贵人扶持'),
    '生门': ('吉门', '主生机活力、现实财源与稳健增长'),
    '开门': ('吉门', '主公开明朗、平台岗位与正式拍板通道'),
    '景门': ('平门', '主文书消息、表面热络、计划方案与舆论视线'),
    '杜门': ('平凶门', '主封闭保守、沟通设防、技术卡点或有所保留'),
    '伤门': ('凶门', '主情绪冲撞、博弈争胜、言语刺痛；仅在催收讨债中反主得力'),
    '惊门': ('凶门', '主口舌争执、焦虑多疑、心神不宁与舆论风波'),
    '死门': ('凶门', '主停滞固执、心门紧闭、毫无转圜余地'),
}

GOD_BRIEF = {
    '值符': '核心贵人或主导权护持，大面有底气',
    '螣蛇': '思绪反复、纠结缠绕，事情易一波三折或言不由衷',
    '太阴': '心思细腻隐秘、暗中筹划，表面不露声色',
    '六合': '合作撮合、感情纽带与多方协调之象',
    '白虎': '刚猛强势、现实压力大，沟通或推进中易见硬伤与冲突',
    '玄武': '信息不透明、藏有隐情水分或心思暧昧难测',
    '九地': '节奏慢热稳健、重根基与防守，利持久战而不利速决',
    '九天': '姿态高调主动、志向远大，利积极开拓但忌好高骛远',
}

STAR_BRIEF = {
    '天蓬': '胆大敢闯但伴随风险波动与较大消耗',
    '天任': '踏实肯干、任劳任怨，虽慢但有韧性',
    '天冲': '行动果决、雷厉风行，但易急躁冲动',
    '天辅': '重文书教化、理性沟通与专业辅助',
    '天英': '重体面表现、热情急切，易受情绪冷热影响',
    '天芮': '代表症结、短板、病灶或尚待磨合的隐患问题',
    '芮禽': '天芮与天禽同宫，既暴露核心症结，也带有中枢统筹转化的契机',
    '天禽': '中正统筹、稳健包容',
    '天柱': '个性鲜明、善辩抗压，但也主阻碍、口舌与破旧立新之痛',
    '天心': '富有谋略与理性决断力，也代表专业顾问与医药良方',
}


def parse_year_life(raw):
    """支持输入公历年份（如 '1997'、'1997年'、'1970年庚戌'）或干支（如 '丁丑'）。
    返回 dict: {'raw': str, 'year': int|None, 'gz': str, 'stem': str, 'label': str} 或 None。"""
    if raw is None:
        return None
    text = str(raw).strip()
    if not text:
        return None
    m_year = re.search(r'(19\d{2}|20\d{2})', text)
    m_gz = re.search(r'([甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥])', text)
    year_num = int(m_year.group(1)) if m_year else None
    if year_num is not None:
        if not (1901 <= year_num <= 2099):
            raise ValueError('出生年份请填写 1901 至 2099 之间的四位年份。')
        calc_gz = JIAZI_60[(year_num - 4) % 60]
        if m_gz and m_gz.group(1) != calc_gz:
            gz = m_gz.group(1)
        else:
            gz = calc_gz
        if not valid_gz(gz):
            raise ValueError(f"非法年命干支 '{gz}'。")
        v_stem = visible_stem(gz)
        hide_note = f'·遁{v_stem}' if gz[0] == '甲' else ''
        return {
            'raw': text,
            'year': year_num,
            'gz': gz,
            'stem': v_stem,
            'label': f'{year_num}{gz}年{hide_note}',
        }
    if m_gz and len(text) <= 4:
        gz = m_gz.group(1)
        if not valid_gz(gz):
            raise ValueError(f"非法年命干支 '{gz}'：须为合法六十甲子（如庚戌、丁丑）。")
        v_stem = visible_stem(gz)
        hide_note = f'·遁{v_stem}' if gz[0] == '甲' else ''
        return {'raw': text, 'year': None, 'gz': gz, 'stem': v_stem, 'label': f'{gz}年命{hide_note}'}
    raise ValueError('年命请填写四位出生年份（如 1997）或合法六十甲子干支（如 丁丑）。')


def _palace_profile(d, det, pal, stem_hint=None):
    if not pal or pal == 5:
        pal = 2
    p_name = PALACE_FULL[pal]
    short_name = PALACE_NAME[pal]
    wx = palace_wuxing[pal]
    inner_set = INNER_PALACES.get(bool(d['yg']), {1, 8, 3, 4})
    io = '内盘' if pal in inner_set else '外盘'
    is_void = pal in d['void']
    is_horse = (d.get('horse') == pal)
    gate = d['gates'].get(pal, '')
    star = d['stars'].get(pal, '')
    god = d['gods'].get(pal, '')
    men_rel = gate_palace_relation(gate, pal) if gate else ''
    month_b = d['mgz'][1]
    season = SEASON_BY_BRANCH[month_b]
    star_norm = '天芮' if star == '芮禽' else star
    star_wang = XING_WANG[season].get(star_norm, '平')
    gate_wang = seasonal_grade(gate_wuxing[gate], month_b) if gate else '平'
    pal_wang = seasonal_grade(wx, month_b)

    ke_rows = det['keying'].get(short_name, {}).get('逐干', [])
    chosen = None
    if stem_hint and len(stem_hint) == 1 and stem_hint in GAN_LIST:
        chosen = next((r for r in ke_rows if r['天盘干'] == stem_hint), None)
    if chosen is None and ke_rows:
        chosen = ke_rows[0]

    h_stem = chosen['天盘干'] if chosen else (d['tp'].get(pal, [''])[0] if d['tp'].get(pal) else '')
    e_stem = chosen['地盘干'] if chosen else d['gp'].get(pal, '')
    pair = chosen['组合'] if chosen else f'{h_stem}+{e_stem}'
    geju = chosen['格局'] if chosen else '平格'
    grade = chosen['吉凶'] if chosen else '平'
    jixing = bool(chosen.get('击刑')) if chosen else False
    tomb = bool(chosen.get('墓库候选')) if chosen else False
    stem_month = seasonal_grade(gan_wuxing[h_stem], month_b) if h_stem in gan_wuxing else '平'
    tomb_kind = ('入库蓄力' if stem_month in ('旺', '相') else '入墓受困') if tomb else ''

    h_cs = CHANGSHENG.get(h_stem, {}).get(pal, '') if h_stem else ''
    e_cs = CHANGSHENG.get(e_stem, {}).get(pal, '') if e_stem else ''

    return {
        'pal': pal,
        'name': p_name,
        'short': short_name,
        'dir': PALACE_DIR[pal],
        'wx': wx,
        'io': io,
        'void': is_void,
        'horse': is_horse,
        'gate': gate,
        'gateRel': men_rel,
        'gateWang': gate_wang,
        'star': star,
        'starNorm': star_norm,
        'starWang': star_wang,
        'god': god,
        'palWang': pal_wang,
        'hStem': h_stem,
        'eStem': e_stem,
        'pair': pair,
        'geju': geju,
        'grade': grade,
        'gejuDesc': GEJU_DESC.get(pair, ''),
        'jixing': jixing,
        'tomb': tomb,
        'tombKind': tomb_kind,
        'hCs': h_cs,
        'eCs': e_cs,
        'organ': ORGAN.get(pal, ''),
    }


def _describe_cs_and_harms(pf, role_label):
    parts = []
    if pf['hCs']:
        if any(w in pf['hCs'] for w in ('帝旺', '临官', '长生', '冠带')):
            if pf['void']:
                parts.append(f"天盘{pf['hStem']}虽处「{pf['hCs']}」旺地，但落宫逢旬空，呈“外强中干、表面声势足而底气未落实”之象")
            elif any(x in pf['eCs'] for x in ('死', '墓', '绝')):
                parts.append(f"天盘{pf['hStem']}处「{pf['hCs']}」而地盘{pf['eStem']}在「{pf['eCs']}」地，表面积极或条件不错，实则根基动力不足")
            else:
                parts.append(f"天盘{pf['hStem']}处十二长生「{pf['hCs']}」位，自身能量与抗压度尚可")
        elif '沐浴' in pf['hCs']:
            parts.append(f"天盘{pf['hStem']}处「沐浴」之地，心思易波动或受外缘情绪牵引，定性稍欠")
        elif any(x in pf['hCs'] for x in ('死', '墓', '绝')):
            if any(x in pf['eCs'] for x in ('死', '墓', '绝')):
                parts.append(f"天盘{pf['hStem']}处「{pf['hCs']}」、地盘{pf['eStem']}处「{pf['eCs']}」，天地盘能量双重低迷，{role_label}眼下颇感疲惫压抑或有心无力")
            else:
                parts.append(f"天盘{pf['hStem']}处「{pf['hCs']}」低位，{role_label}当前动能受限、推进乏力")
        else:
            parts.append(f"天盘{pf['hStem']}处「{pf['hCs']}」状态，尚在酝酿观望阶段")

    harms = []
    if pf['void'] and not any('旬空' in p for p in parts):
        harms.append('落宫逢空亡（代表悬而未决、心里没底或承诺暂难兑现）')
    if pf['jixing']:
        harms.append(f"{pf['hStem']}犯六仪击刑（易自我拧巴、急躁犯错或遭遇规则掣肘）")
    if pf['tomb']:
        harms.append(f"{pf['hStem']}逢{pf['tombKind']}（{'暂时收藏待冲而动' if pf['tombKind']=='入库蓄力' else '有力使不出、易卡在瓶颈'}）")
    if pf['gateRel'] == '门迫':
        harms.append(f"{pf['gate']}门迫（门克宫，行事方式别扭、阻力倍增）")
    if pf['horse']:
        harms.append('临驿马星（主变动、奔波或即将迎来转折动作）')
    if harms:
        parts.append('；'.join(harms))
    return '；'.join(parts) + '。' if parts else ''


def _describe_star_gate_god(pf, role_label):
    _, g_desc = GATE_BRIEF.get(pf['gate'], ('平门', '参看人事互动通道'))
    god_desc = GOD_BRIEF.get(pf['god'], '')
    star_desc = STAR_BRIEF.get(pf['star'], STAR_BRIEF.get(pf['starNorm'], ''))
    rel_note = f"（{pf['gateRel']}）" if pf['gateRel'] in ('门迫', '门制') else ''
    return (
        f"{role_label}在{pf['name']}临「{pf['god']}」+「{pf['star']}」+「{pf['gate']}{rel_note}」："
        f"{pf['god']}主{god_desc}；{pf['gate']}{g_desc}；{pf['star']}提示{star_desc}。"
    )


def _wuxing_interaction(pf_a, label_a, pf_b, label_b):
    if pf_a['pal'] == pf_b['pal']:
        return '同宫', (
            f"{label_a}与{label_b}同落{pf_a['name']}（五行皆属{pf_a['wx']}）：双方处在同一现实场域内，"
            f"绑定紧密、直接碰面交锋，好坏信号同步放大。"
        )
    a_wx, b_wx = pf_a['wx'], pf_b['wx']
    opp = OPPOSITE.get(pf_a['pal']) == pf_b['pal']
    opp_str = '，且两宫正处对冲之位（气场正面相撞、立场分歧明显）' if opp else ''
    if a_wx == b_wx:
        return '比和', (
            f"{label_a}落{pf_a['name']}（属{a_wx}）与{label_b}落{pf_b['name']}（属{b_wx}）五行比和{opp_str}："
            f"双方实力或诉求处在对等层面，{'虽同属一类但对冲易各持己见' if opp else '具备平起平坐协商的基础'}。"
        )
    if GENERATES[a_wx] == b_wx:
        return 'A生B', (
            f"{label_a}落{pf_a['name']}（属{a_wx}）生助{label_b}落{pf_b['name']}（属{b_wx}，{a_wx}生{b_wx}）{opp_str}："
            f"由{label_a}主动付出、迁就或投入精力去滋养{label_b}，需留意对方是否给予对等回应，防单向消耗。"
        )
    if GENERATES[b_wx] == a_wx:
        return 'B生A', (
            f"{label_b}落{pf_b['name']}（属{b_wx}）生助{label_a}落{pf_a['name']}（属{a_wx}，{b_wx}生{a_wx}）{opp_str}："
            f"{label_b}对{label_a}具有扶持、接纳或顺水推舟之势，外部助力偏向{label_a}。"
        )
    if KE[a_wx] == b_wx:
        return 'A克B', (
            f"{label_a}落{pf_a['name']}（属{a_wx}）克制{label_b}落{pf_b['name']}（属{b_wx}，{a_wx}克{b_wx}）{opp_str}："
            f"{label_a}掌握主动施压权，但若操之过急或标准过高，也容易给{label_b}造成紧迫压力。"
        )
    return 'B克A', (
        f"{label_b}落{pf_b['name']}（属{b_wx}）克制{label_a}落{pf_a['name']}（属{a_wx}，{b_wx}克{a_wx}）{opp_str}："
        f"属于典型的“客/事克主”压力格局，{label_b}的条件、态度或客观门槛对{label_a}形成压制，推进时易感束手束脚。"
    )


def _global_pattern_bullet(det):
    bullets = []
    if det.get('fanyin_type'):
        bullets.append(
            f"本局出现「{det['fanyin_type']}」：奇门中反吟主快、主反复折腾与变数突生，"
            f"事情往往难以一次定音，极易经历分合摇摆或方案推倒重来。"
        )
    elif det.get('fuyin_type'):
        bullets.append(
            f"本局出现「{det['fuyin_type']}」：伏吟主慢、主停滞拉锯，利主不利客——"
            f"当下僵局很难靠一时猛推迅速破冰，越急于逼出结果越容易碰壁。"
        )
    if det.get('wubuyu'):
        bullets.append(
            "时干同性克制日干，逢「五不遇时」：代表当下时机别扭、外部配合度偏低，推进过程中易遇临门卡壳或沟通不顺。"
        )
    if det.get('tianxian') and not det.get('star_fuyin'):
        bullets.append(
            "逢六甲「天显时格」：阳光明朗之象，只要核心用神不空不破，合规公开推进易得正面的制度或贵人支持。"
        )
    return bullets


def _timing_text(pkg, d):
    yq = pkg.get('yingqi') or {}
    clues = yq.get('应期线索') or []
    det = pkg.get('detect') or {}
    pace = (
        '大局带伏吟，整体进展偏慢，应期多有延后；'
        if det.get('fuyin_type')
        else '大局带反吟，节奏变化快但易反复，须防阶段性假象；'
        if det.get('fanyin_type')
        else ''
    )
    if clues:
        clean_clues = '；'.join(clues[:3])
        return f"{pace}盘面关键时间窗口参考：{clean_clues}（对应农历节月或相关地支日/月，宜结合现实排期核验）。"
    tn = yq.get('时干宫数') or {}
    if tn.get('宫'):
        return (
            f"{pace}时干落{tn['宫']}，传统时间节奏常参看{yq.get('应期单位', '阶段节点').split('（')[0]}尺度，"
            f"可重点留意带「{yq.get('推荐取数', tn.get('后天', ''))}」数的节点或空亡填实之时。"
        )
    return f"{pace}当前盘面未见剧烈冲填硬节点，宜按现实推进节奏分步观察。"


# ==================== 各门类实战白话断语构建 ====================

def _build_marriage_verdict(d, pkg, question, self_yl, target_yl, gender):
    det = pkg['detect']
    rg_stem = visible_stem(d['rgz'])
    sg_stem = visible_stem(d['hgz'])
    pf_rg = _palace_profile(d, det, det['palaces']['日干'], rg_stem)
    pf_sg = _palace_profile(d, det, det['palaces']['时干'], sg_stem)

    loc_shen = pkg.get('locate', {}).get('shen', {})
    liuhe_pal = loc_shen.get('六合') or next((p for p, g in d['gods'].items() if g == '六合'), 2)
    xiumen_pal = loc_shen.get('休门') or next((p for p, g in d['gates'].items() if g == '休门'), 1)
    yi_pal = loc_shen.get('乙') or real_palace_tp(d, '乙丑')
    geng_pal = loc_shen.get('庚') or real_palace_tp(d, '庚辰')

    pf_liuhe = _palace_profile(d, det, liuhe_pal)
    pf_xiu = _palace_profile(d, det, xiumen_pal)
    pf_yi = _palace_profile(d, det, yi_pal, '乙')
    pf_geng = _palace_profile(d, det, geng_pal, '庚')

    pf_self_yl = _palace_profile(d, det, real_palace_tp(d, self_yl['gz']), self_yl['stem']) if self_yl else None
    pf_target_yl = _palace_profile(d, det, real_palace_tp(d, target_yl['gz']), target_yl['stem']) if target_yl else None

    # 确定双方主代表宫位：有双方年命优先双年命；有性别且无对方年命兼看乙庚；默认日干=你、时干=对方/关系现状
    actor_self = pf_self_yl or pf_rg
    label_self = f"你的年命（{self_yl['label']}）" if pf_self_yl else f"你（日干{rg_stem}）"
    if pf_target_yl:
        actor_other = pf_target_yl
        label_other = f"对方年命（{target_yl['label']}）"
    elif gender == '女':
        actor_other = pf_geng
        label_other = '男方用神（庚金）'
    elif gender == '男':
        actor_other = pf_yi
        label_other = '女方用神（乙奇）'
    else:
        actor_other = pf_sg
        label_other = f"对方（时干{sg_stem}）"

    rel_code, rel_text = _wuxing_interaction(actor_self, label_self, actor_other, label_other)
    rg_sg_code, rg_sg_text = _wuxing_interaction(pf_rg, f"你当下心境（日干{rg_stem}）", pf_sg, f"关系走势/对方态度（时干{sg_stem}）")
    lh_code, lh_text = _wuxing_interaction(actor_self, label_self, pf_liuhe, '婚姻与感情纽带（六合宫）')
    yg_code, yg_text = _wuxing_interaction(pf_yi, '女方符号（乙奇）', pf_geng, '男方符号（庚金）')

    # 评分与核心症结提取
    risk_flags = []
    good_flags = []
    if det.get('fanyin_type'):
        risk_flags.append('全局反吟，感情易分合反复、难以安稳落定')
    if det.get('fuyin_type'):
        risk_flags.append('全局伏吟，关系推进温吞迟缓、处于拉锯停滞期')
    if actor_other['void']:
        risk_flags.append('对方落宫逢空亡，态度有所保留、心意未定或承诺难兑现')
    if pf_liuhe['void']:
        risk_flags.append('代表婚姻与正式关系的六合宫逢空，短期确立名分或走入婚姻的机缘尚虚')
    if pf_liuhe['gate'] in ('死门', '伤门', '惊门') or pf_liuhe['gateRel'] == '门迫':
        risk_flags.append(f"六合婚姻宫临{pf_liuhe['gate']}{'且门迫' if pf_liuhe['gateRel'] == '门迫' else ''}，关系纽带承压、易因现实分歧起口舌损耗")
    if actor_other['god'] in ('白虎', '玄武', '螣蛇') or actor_other['gate'] in ('杜门', '伤门', '死门', '惊门'):
        risk_flags.append(f"对方宫临{actor_other['god']}与{actor_other['gate']}，沟通上存在设防、冷淡或情绪刺痛")
    if rel_code == 'B克A':
        risk_flags.append('对方落宫克制于你，在这段关系中你易处被动受压位置')
    elif rel_code == 'A生B' and (actor_other['void'] or actor_other['gate'] in ('杜门', '死门')):
        risk_flags.append('你主动滋养付出，但对方回应封闭或虚浮，投入产出失衡')
    if lh_code == 'B克A':
        risk_flags.append('六合婚姻宫反克于你，强推关系升级会给你带来较大现实阻力与内耗')

    # 乙奇（女方）与庚（男方）专项核验：对冲/相克/击刑/龙逃走/三者象意
    yg_code, _ = _wuxing_interaction(pf_yi, '女方（乙奇）', pf_geng, '男方（庚）')
    if OPPOSITE.get(pf_yi['pal']) == pf_geng['pal'] or yg_code in ('A克B', 'B克A'):
        risk_flags.append('代表男女双方的乙奇与庚宫相冲或相克，双方立场分歧较大、易见聚散拉锯')
    if pf_yi['pair'] == '乙+辛' or pf_geng['jixing'] or pf_yi['jixing']:
        risk_flags.append('乙奇或庚宫见龙逃走/六仪击刑，感情易生变动抽身、离异或中途折损之象')
    if pf_yi['hStem'] in ('丁', '丙') or pf_geng['hStem'] in ('丁', '丙') or '丁' in (pf_geng['eStem'],) or '丙' in (pf_yi['eStem'],):
        risk_flags.append('乙庚宫位见丙丁奇仪夹杂，须留意第三方介入、旧情牵绊或心意分心')

    if rel_code in ('B生A', '比和') and not actor_other['void']:
        good_flags.append('双方落宫气场相生或比和，底层仍有互动吸引力与协商基础')
    if yg_code in ('A生B', 'B生A', '比和', '同宫') and OPPOSITE.get(pf_yi['pal']) != pf_geng['pal']:
        good_flags.append('乙奇与庚宫相生比和，男女双方存在真实的感情引力与结合意愿')
    if not pf_liuhe['void'] and pf_liuhe['grade'] in ('大吉', '吉') and lh_code in ('A生B', 'B生A', '比和'):
        good_flags.append('六合宫格局向好且不落空，关系纽带具备现实承载力')
    if pf_xiu['gateRel'] != '门迫' and not pf_xiu['void'] and pf_xiu['god'] in ('值符', '六合', '九地', '太阴'):
        good_flags.append('休门柔和不破，只要放缓施压节奏，日常相处仍有回旋升温空间')

    # 检测“日干与年命矛盾”（参考图2经典断法）
    contradiction_note = ''
    if pf_self_yl and pf_self_yl['pal'] != pf_rg['pal']:
        rg_to_other, _ = _wuxing_interaction(pf_rg, '日干', actor_other, '对方')
        yl_to_other, _ = _wuxing_interaction(pf_self_yl, '年命', actor_other, '对方')
        if rg_to_other == 'A生B' and yl_to_other == 'B克A':
            contradiction_note = (
                f"你的日干（{rg_stem}，代表当下的主观想法）落{pf_rg['name']}去生助对方，说明你主观上很想迁就、对人家好；"
                f"但你的年命（{self_yl['gz']}，代表根本处境）落{pf_self_yl['name']}却被对方所克——"
                f"形成典型的“主观想付出、本体却受压制消耗”结构，越是单方面主动迎合，越容易感到委屈受伤。"
            )
        elif rg_to_other == 'B克A' and yl_to_other in ('A生B', 'B生A', '比和'):
            contradiction_note = (
                f"你当下心境（日干{rg_stem}落{pf_rg['name']}）虽感压抑受挫，但你的根本年命（{self_yl['gz']}落{pf_self_yl['name']}）"
                f"与对方并无根本死结，说明眼前更多是阶段性情绪卡点，而非完全无缘。"
            )

    tendency = pkg.get('tendency', {}).get('倾向', '两可')
    is_marry_q = bool(re.search(r'结婚|领证|婚期|嫁|娶|托付终身', question or ''))

    if (tendency == '成' and len(risk_flags) <= 1) or (len(good_flags) >= 2 and len(risk_flags) <= 1 and not pf_liuhe['void']):
        level, label = 'good', '缘分向好 · 顺势升温'
        headline = '双方互动基础尚稳，宜借柔和沟通循序推进'
        conclusion = (
            f"综合当前盘面来看，这段感情具备正向发展的现实基础{('，向婚姻推进有可期窗口' if is_marry_q else '')}。"
            f"{good_flags[0] if good_flags else '核心用神落宫得助'}，表明彼此之间并非单方空想，而是存在真实的连接意愿。"
            f"{'不过需要留意的是，' + risk_flags[0] + '。' if risk_flags else '虽然细节沟通上仍需磨合节奏，但整体并无颠覆性的硬伤。'}"
            f"建议保持真诚从容的互动频率，不必过度试探猜忌，在日常具体事务的共同参与中水到渠成地稳固关系。"
        )
    elif len(risk_flags) >= 3 or (tendency == '败' and len(risk_flags) >= 2 and len(good_flags) <= 1):
        level, label = 'caution', '阻力偏大 · 谨慎止损'
        headline = '关系基础不稳且隐患明显，切忌盲目强推或自我消耗'
        conclusion = (
            f"从盘面信号直断，当前这段感情{('想要顺利修成正果的难度很大，暂不建议仓促谈婚论嫁' if is_marry_q else '正处于彼此消耗或冷热失衡的瓶颈期，短期内很难按期待快速升温定型')}。"
            f"主要症结在于：{'；'.join(risk_flags[:2])}。"
            f"{'同时结合你的年命来看，你在这段关系中承受的现实与心理压力偏重，容易陷入“费力不讨好”的被动局面。' if rel_code == 'B克A' or contradiction_note else '双方目前的节奏与投入度并不对等，强行索要结果或急于推进关系，反而容易激化冷漠与抵触。'}"
            f"建议先稳住自己的生活重心，拉开适度的观察距离，看清对方真实行动再决定去留，保护好自身情绪边界。"
        )
    else:
        level, label = 'neutral', '温吞拉锯 · 留心观察'
        headline = '看似有往来但升温动能不足，宜耐心观其行动一致性'
        conclusion = (
            f"这段感情目前的状态有些“温吞拉锯”，表面仍有联系或牵挂，但缺乏一锤定音的升温动能与落定信号。"
            f"{risk_flags[0] if risk_flags else '盘中主客信号存在一定分歧'}，显示对方当下心态仍有犹豫保留，或客观现实条件尚未完全成熟，关系进程容易出现忽冷忽热的反复。"
            f"{'好在' + good_flags[0] + '，关系并未彻底关死大门。' if good_flags else ''}"
            f"建议当下放慢推进脚步，用轻松自然的日常互动代替高频追问，重点观察对方在实际行动中是否给出对等回应。"
        )

    grounds = []
    # 依据 1：大局与核心用神格局
    g1_bullets = _global_pattern_bullet(det)
    g1_bullets.append(
        f"你当下状态（日干{rg_stem}）落{pf_rg['name']}，成「{pf_rg['pair']} · {pf_rg['geju']}」格：{pf_rg['gejuDesc']}。"
        + _describe_cs_and_harms(pf_rg, '你自身')
    )
    g1_bullets.append(
        f"{label_other}落{actor_other['name']}，成「{actor_other['pair']} · {actor_other['geju']}」格：{actor_other['gejuDesc']}。"
        + _describe_cs_and_harms(actor_other, '对方')
    )
    liuhe_tail = (
        '，且宫位逢空亡，直接表明当前关系承诺或见面推进尚虚、难以立刻落到实处'
        if pf_liuhe['void']
        else f"（{pf_liuhe['gejuDesc']}）"
    )
    g1_bullets.append(
        f"婚姻与关系纽带（六合）落{pf_liuhe['name']}，成「{pf_liuhe['pair']} · {pf_liuhe['geju']}」格{liuhe_tail}。"
    )
    grounds.append({
        'title': '1. 核心用神落宫与十干格局揭示双方底盘状态',
        'bullets': g1_bullets,
    })

    # 依据 2：五行生克与互动模式
    g2_bullets = [rel_text]
    if actor_self['pal'] != pf_rg['pal'] or actor_other['pal'] != pf_sg['pal']:
        g2_bullets.append(rg_sg_text)
    g2_bullets.append(lh_text)
    if OPPOSITE.get(pf_yi['pal']) == pf_geng['pal'] or KE[pf_yi['wx']] == pf_geng['wx'] or KE[pf_geng['wx']] == pf_yi['wx']:
        g2_bullets.append(f"传统夫妻星对照：{yg_text}")
    grounds.append({
        'title': '2. 用神宫位五行生克揭示关系中的主被动与付出失衡度',
        'bullets': g2_bullets,
    })

    # 依据 3：宫内星门神具体症结
    zs_smooth = (
        not (d['zs'] in d['void'])
        and det['zhishi_quality']['门宫关系'] not in ('门迫', '门制')
        and d['zhishi_gate'] not in ('死门', '杜门', '伤门', '惊门')
    )
    g3_bullets = [
        _describe_star_gate_god(pf_rg, '你的日干落宫'),
        _describe_star_gate_god(actor_other, '对方代表落宫'),
        f"负责感情调和与婚嫁落地的「休门」落{pf_xiu['name']}（月令{pf_xiu['gateWang']}，{pf_xiu['gateRel']}{'，逢空' if pf_xiu['void'] else ''}），"
        f"值使门「{d['zhishi_gate']}」落{PALACE_FULL[d['zs']]}：提示关系实际推进通道"
        f"{'顺畅有据' if zs_smooth else '易遇冷场封闭或现实顾虑掣肘，需耐心破冰、不宜强求速成'}。",
    ]
    grounds.append({
        'title': '3. 宫内星、门、神组合点明沟通卡点与真实心态',
        'bullets': g3_bullets,
    })

    # 依据 4（可选）：年命深度参看与矛盾分析
    if pf_self_yl or pf_target_yl:
        g4_bullets = []
        if pf_self_yl:
            g4_bullets.append(
                f"你的出生年命（{self_yl['label']}）天盘落{pf_self_yl['name']}（属{pf_self_yl['wx']}），"
                f"格局「{pf_self_yl['pair']} · {pf_self_yl['geju']}」，临{pf_self_yl['god']}、{pf_self_yl['gate']}。"
                + _describe_cs_and_harms(pf_self_yl, '你的年命本体')
            )
        if pf_target_yl:
            g4_bullets.append(
                f"对方出生年命（{target_yl['label']}）天盘落{pf_target_yl['name']}（属{pf_target_yl['wx']}），"
                f"格局「{pf_target_yl['pair']} · {pf_target_yl['geju']}」，临{pf_target_yl['god']}、{pf_target_yl['gate']}。"
                + _describe_cs_and_harms(pf_target_yl, '对方年命本体')
            )
        if contradiction_note:
            g4_bullets.append(contradiction_note)
        grounds.append({
            'title': '4. 结合出生年命核验根本气场与内在矛盾',
            'bullets': g4_bullets,
        })

    advice_intro = (
        "真正的良性关系建立在双向奔赴与节奏共鸣之上，而非单方面的透支迁就。"
        "当盘面提示对方逢空、设防（杜门/白虎）或婚姻宫受阻时，最明智的做法是把注意力收回自身，用定力代替焦虑。"
        if level != 'good'
        else "盘面气场整体站在顺势一侧，保持情绪稳定、坦诚沟通具体规划，更有助于把好感转化为扎实的长期承诺。"
    )
    actions = [
        (
            "1. 调整付出节奏，拒绝单向自我感动：停止高频追问或急于索要名分承诺，观察对方在你不主动施压时的真实主动度与兑现力。"
            if level != 'good'
            else "1. 借势开展低压力线下互动：可选择双方放松的场景推进具体约会或共同事项，在真实相处中加深信任。"
        ),
        (
            f"2. 针对沟通卡点设好观察期：对方宫位见「{actor_other['gate']}·{actor_other['god']}」，忌在情绪激动时翻旧账硬碰；建议给自己设定明确的观察期限（如 1 个月），以实际行动而非口头表态作为判断标准。"
        ),
        (
            f"3. 把握关键时间与精力重心：{_timing_text(pkg, d)}在此之前，先把七成精力放回自身事业、健康与生活圈，你的独立与从容本身就是最好的破局点。"
        ),
    ]

    return {
        'tag': '问婚姻感情',
        'headline': headline,
        'tendencyLabel': label,
        'tendencyLevel': level,
        'conclusion': conclusion,
        'grounds': grounds,
        'adviceIntro': advice_intro,
        'actions': actions,
        'timingSummary': _timing_text(pkg, d),
    }


def _build_health_verdict(d, pkg, question, self_yl, target_yl):
    det = pkg['detect']
    is_elder = bool(re.search(r'奶奶|爷爷|外婆|外公|父母|母亲|妈妈|父亲|爸爸|老人|长辈', question or ''))
    if target_yl:
        subj_pal = real_palace_tp(d, target_yl['gz'])
        subj_stem = target_yl['stem']
        subj_label = f"所测人年命（{target_yl['label']}）"
    elif is_elder:
        subj_pal = det['palaces']['年干']
        subj_stem = visible_stem(d['ygz'])
        subj_label = f"长辈代表用神（年干{subj_stem}）"
    elif self_yl:
        subj_pal = real_palace_tp(d, self_yl['gz'])
        subj_stem = self_yl['stem']
        subj_label = f"求测人年命（{self_yl['label']}）"
    else:
        subj_pal = det['palaces']['日干']
        subj_stem = visible_stem(d['rgz'])
        subj_label = f"求测人自身（日干{subj_stem}）"

    rui_pal = next((p for p, s in d['stars'].items() if s in ('天芮', '芮禽')), 2)
    xin_pal = next((p for p, s in d['stars'].items() if s == '天心'), 6)
    yi_pal = real_palace_tp(d, '乙丑') or 2
    simen_pal = next((p for p, g in d['gates'].items() if g == '死门'), 2)
    sg_pal = det['palaces']['时干']

    pf_subj = _palace_profile(d, det, subj_pal, subj_stem)
    pf_rui = _palace_profile(d, det, rui_pal)
    pf_xin = _palace_profile(d, det, xin_pal)
    pf_yi = _palace_profile(d, det, yi_pal, '乙')
    pf_si = _palace_profile(d, det, simen_pal)
    pf_sg = _palace_profile(d, det, sg_pal, visible_stem(d['hgz']))

    # 月令与病人落宫关系
    month_b = d['mgz'][1]
    season = SEASON_BY_BRANCH[month_b]
    season_wx = {'春': '木', '夏': '火', '秋': '金', '冬': '水', '四季': '土'}[season]
    month_press = (KE[season_wx] == pf_subj['wx'])

    rui_rel, rui_rel_text = _wuxing_interaction(pf_subj, subj_label, pf_rui, '病星（天芮星）')
    si_rel, _ = _wuxing_interaction(pf_subj, subj_label, pf_si, '死门宫')
    xin_to_rui, _ = _wuxing_interaction(pf_xin, '西医/专科名医（天心星）', pf_rui, '病星（天芮星）')
    yi_to_rui, _ = _wuxing_interaction(pf_yi, '中药/日常调理（乙奇）', pf_rui, '病星（天芮星）')
    xin_to_subj, _ = _wuxing_interaction(pf_xin, '天心星', pf_subj, subj_label)

    severe_signals = []
    positive_signals = []

    if (
        any(x in pf_subj['hCs'] for x in ('死', '墓', '绝'))
        or month_press
        or pf_subj['grade'] in ('凶', '大凶')
        or pf_subj['void']
        or pf_subj['jixing']
        or pf_subj['tomb']
    ):
        severe_signals.append('事主落宫见休囚受制、空墓击刑或凶格干扰，自身抗压与恢复底盘偏弱')
    else:
        positive_signals.append('自身代表符号得一定生扶地利，基础元气与恢复底子尚在')

    # 天芮为病神（反向用神）：临死门/凶神/旺相不空/克泄事主均为病势偏重信号
    rui_has_harsh = (
        pf_rui['gate'] in ('死门', '伤门', '惊门')
        or pf_rui['god'] in ('白虎', '玄武', '螣蛇')
        or pf_rui['grade'] in ('凶', '大凶')
    )
    if rui_rel == 'B克A' and not pf_rui['void']:
        severe_signals.append('天芮病星克制事主落宫，当前不适症状或精力透支感较为明显，不可硬扛')
    elif rui_rel == 'A生B':
        severe_signals.append('事主落宫反生天芮病星（“泄气滋病”之象），说明持续劳累焦虑正在不断消耗精力助长不适')
    if (pf_rui['starWang'] in ('旺', '相') and not pf_rui['void']) or (rui_has_harsh and not pf_rui['void']):
        severe_signals.append(
            f"天芮病星落{pf_rui['name']}（月令{pf_rui['starWang']}、临{pf_rui['god']}·{pf_rui['gate']}），病灶缠绵或急性负荷偏重，务须规范专科排查"
        )
    elif pf_rui['void'] or (pf_rui['starWang'] in ('休', '囚', '废') and not rui_has_harsh) or rui_rel == 'A克B':
        positive_signals.append('天芮病星处于休囚、逢空或受制状态，眼前暂未呈失控急险之势')

    if (
        pf_sg['void']
        or pf_sg['gate'] in ('死门', '惊门')
        or pf_sg['jixing']
        or pf_sg['grade'] in ('凶', '大凶')
        or (pf_sg['gate'] == '生门' and is_elder)
    ):
        severe_signals.append('代表后续走势的时干落宫见空亡、击刑或凶门凶格，病势易反复迁延，须防填实/冲实节点出现波动')

    if si_rel in ('B生A', 'B克A', '同宫') and pf_subj['palWang'] in ('休', '囚', '死'):
        severe_signals.append(f"代表阻滞的死门落{pf_si['name']}与事主产生生克牵连，提示病程缠绵、恢复周期偏慢")

    # 医药救应核验：天心（西医）或乙奇（中医）克制天芮为“药能克病”；反生天芮或双双不克则见效偏慢
    med_suppresses = (xin_to_rui == 'A克B' and not pf_xin['void']) or (yi_to_rui == 'A克B' and not pf_yi['void'])
    med_feeds_rui = (xin_to_rui == 'A生B' and yi_to_rui != 'A克B') or (yi_to_rui == 'A生B' and xin_to_rui != 'A克B')
    if med_suppresses:
        if pf_yi['god'] in ('玄武', '白虎') or pf_yi['tomb']:
            severe_signals.append('医药符号乙奇临凶神或入墓，常规吃药调理见效偏慢，需专科复评调整方案')
        else:
            positive_signals.append('代表医疗方案的天心星或乙奇能够制衡病星，规范就医对症干预效果积极')
    elif med_feeds_rui or (xin_to_subj != 'A生B' and not pf_rui['void'] and rui_has_harsh):
        severe_signals.append('天心星与乙奇对天芮病星制约力不足，常规对症用药易见效偏慢，务必尽早赴正规三甲专科系统评估')
    elif xin_to_subj == 'A生B' and not pf_xin['void']:
        positive_signals.append('天心星生助事主落宫，专科干预与科学护理能提供一定托底支持')

    if len(severe_signals) >= 2 and len(severe_signals) > len(positive_signals):
        level, label = 'caution', '负荷偏重 · 及时就医'
        headline = '盘面提示体能消耗较重、外部恢复阻力较大，务请重视专业诊疗'
        conclusion = (
            f"从奇门取象来看，当前{subj_label}的身心元气消耗较为明显，状态不容掉以轻心。"
            f"主要表现在：{'；'.join(severe_signals[:2])}。"
            f"盘中天芮病星落{pf_rui['name']}（传统部位类象多关注：{pf_rui['organ']}一带），"
            f"提示当下单纯靠硬撑或自行经验调理很难快速扭转疲劳与病势。"
            f"强烈建议优先以正规医院专科检查与执业医师方案为准，把重心放在减轻消耗、稳固基础体征与科学陪护上。"
        )
    elif len(positive_signals) >= 2 and len(severe_signals) == 0:
        level, label = 'good', '正气尚稳 · 调养可缓'
        headline = '病星受制而医药救应有源，配合规范检查与作息调养有望逐步恢复'
        conclusion = (
            f"综合盘面信号，当前{subj_label}的基础元气尚有支撑，整体状态趋于可控与逐步修复。"
            f"{'；'.join(positive_signals[:2])}。"
            f"天芮星落{pf_rui['name']}提示日常需重点呵护「{pf_rui['organ']}」相关系统的作息与负荷。"
            f"只要遵从正规医嘱、停止透支熬夜与情绪内耗，身体机能有望在接下来按节奏平稳回升。"
        )
    else:
        level, label = 'neutral', '虚实交织 · 稳妥调治'
        headline = '恢复过程易有反复拉锯，需兼顾正规诊疗与停止自身精力内耗'
        conclusion = (
            f"盘面显示当前健康与精力状态属于“底子尚在，但消耗与阻力并存”的拉锯局面。"
            f"{severe_signals[0] if severe_signals else '病星尚有一定纠缠力'}，同时{positive_signals[0] if positive_signals else '医药救应星位尚可借力'}。"
            f"这意味着短期内恢复不会一蹴而就，需要关注「{pf_rui['organ']}」及「{pf_subj['organ']}」方面的负荷信号，通过正规医学复查明确方案，并耐心做好周期性调养。"
        )

    month_env_desc = (
        '月令克宫，外部时令环境偏压抑，需格外注意保暖与静养'
        if month_press
        else f"月令{pf_subj['palWang']}态，外部环境尚有缓冲空间"
    )
    grounds = [
        {
            'title': '1. 事主元气落宫与月令环境核验自身抵抗底盘',
            'bullets': [
                f"{subj_label}落{pf_subj['name']}（五行属{pf_subj['wx']}），成「{pf_subj['pair']} · {pf_subj['geju']}」格。"
                + _describe_cs_and_harms(pf_subj, '事主自身'),
                f"当前为{month_b}月（{season}季{season_wx}旺），月令对事主落宫呈「{month_env_desc}」。",
            ],
        },
        {
            'title': '2. 病星（天芮）与死门生克揭示消耗方向与关注部位',
            'bullets': [
                f"代表疾病症结的天芮星落{pf_rui['name']}（月令{pf_rui['starWang']}，{'逢空亡则症结虚浮易散' if pf_rui['void'] else '未落空'}），"
                f"宫内临{pf_rui['god']}、{pf_rui['gate']}，传统脏腑部位多关联「{pf_rui['organ']}」。",
                rui_rel_text,
                f"代表停滞阻力的死门落{pf_si['name']}（属{pf_si['wx']}），事态结局符号（时干{pf_sg['hStem']}）落{pf_sg['name']}成「{pf_sg['pair']} · {pf_sg['geju']}」格：{pf_sg['gejuDesc']}。",
            ],
        },
        {
            'title': '3. 天心星与乙奇定位医疗干预及调养助力方向',
            'bullets': [
                f"代表西医与专科诊疗的「天心星」落{pf_xin['name']}（{pf_xin['dir']}方位，属{pf_xin['wx']}），"
                f"{'克制天芮病星，对症专科介入有力' if xin_to_rui == 'A克B' else '生助事主落宫，良医护持得力' if xin_to_subj == 'A生B' else '但同时克制事主落宫，提示猛烈治疗手段需评估身体耐受度' if xin_to_subj == 'A克B' else '可作常规专科排查参考'}。",
                f"代表中药与温和调理的「乙奇」落{pf_yi['name']}（{pf_yi['dir']}方位，属{pf_yi['wx']}，{'逢空' if pf_yi['void'] else '实在'}），"
                f"{'能制衡病星或生扶元气，温和调理有效' if yi_to_rui == 'A克B' or GENERATES[pf_yi['wx']] == pf_subj['wx'] else '单独慢养见效较缓，宜中西医结合排查'}。",
            ],
        },
    ]

    return {
        'tag': '问身心健康',
        'headline': headline,
        'tendencyLabel': label,
        'tendencyLevel': level,
        'conclusion': conclusion,
        'grounds': grounds,
        'adviceIntro': '奇门健康推演仅作传统精力负荷与调养方位参考，任何情况下均不能替代现代临床医学检查与执业医师诊断。',
        'actions': [
            f"1. 优先正规就医排查：建议结合「{pf_rui['organ']}」等相关体征前往正规医院做针对性检查，若寻求专科复诊可优先参考居住地偏「{pf_xin['dir']}（{pf_xin['name']}）」或「{pf_yi['dir']}（{pf_yi['name']}）」方向的医疗资源。",
            "2. 立即切断“泄气消耗”源头：严格压缩熬夜、情绪焦虑与高强度劳作，让身体从持续透支转入修复模式，切勿偏信民间偏方延误规范治疗。",
            f"3. 关键观察窗口：{_timing_text(pkg, d)}请以客观体检指标与医嘱复查结果作为唯一评估依据。",
        ],
        'timingSummary': _timing_text(pkg, d),
    }


def _build_general_or_domain_verdict(d, pkg, category, question, self_yl, target_yl):
    det = pkg['detect']
    scope = pkg.get('scope') or {}
    rg_stem = visible_stem(d['rgz'])
    sg_stem = visible_stem(d['hgz'])
    pf_rg = _palace_profile(d, det, det['palaces']['日干'], rg_stem)
    pf_sg = _palace_profile(d, det, det['palaces']['时干'], sg_stem)
    pf_zf = _palace_profile(d, det, d['zf_pal'])
    pf_zs = _palace_profile(d, det, d['zs'])
    pf_self_yl = _palace_profile(d, det, real_palace_tp(d, self_yl['gz']), self_yl['stem']) if self_yl else None
    pf_target_yl = _palace_profile(d, det, real_palace_tp(d, target_yl['gz']), target_yl['stem']) if target_yl else None

    main_sym = scope.get('主用神')
    loc_shen = (pkg.get('locate') or {}).get('shen') or {}
    main_pal = loc_shen.get(main_sym) if main_sym else None
    pf_main = _palace_profile(d, det, main_pal, main_sym if main_sym in GAN_LIST else None) if main_pal else pf_sg

    actor_self = pf_self_yl or pf_rg
    label_self = f"你的年命（{self_yl['label']}）" if pf_self_yl else f"求测人（日干{rg_stem}）"

    tag_map = {
        '事业官运': '问事业工作',
        '求财': '问财运投资',
        '考试': '问考试学业',
        '官司': '问诉讼博弈',
        '出行': '问出行迁徙',
        '走失': '问寻人寻物',
        '择吉': '问择吉行事',
        '天气': '问晴雨气象',
        '风水阳宅': '问阳宅环境',
        '风水阴宅': '问阴宅堪舆',
    }
    tag = tag_map.get(category, '综合时局推演')

    rg_sg_code, rg_sg_text = _wuxing_interaction(actor_self, label_self, pf_sg, f"所谋事体（时干{sg_stem}）")
    main_rel_code, main_rel_text = (
        _wuxing_interaction(actor_self, label_self, pf_main, f"核心用神（{main_sym}）")
        if main_sym and pf_main['pal'] != pf_sg['pal']
        else (rg_sg_code, rg_sg_text)
    )

    # 专项附加实战规则（吸收实战案例库：消息真伪、求财本金击刑/空亡承受力、事业太岁与三传、阳宅反吟等）
    domain_notes = []
    if category == '求财':
        sheng_pal = loc_shen.get('生门') or next((p for p, g in d['gates'].items() if g == '生门'), 8)
        wu_pal = loc_shen.get('戊') or real_palace_tp(d, '戊子') or 2
        pf_sheng = _palace_profile(d, det, sheng_pal)
        pf_wu = _palace_profile(d, det, wu_pal, '戊')
        _, sheng_rel_txt = _wuxing_interaction(actor_self, label_self, pf_sheng, '利润财星（生门）')
        domain_notes.append(
            f"利润看生门（落{pf_sheng['name']}，月令{pf_sheng['gateWang']}{'，逢空' if pf_sheng['void'] else ''}）：{sheng_rel_txt}"
        )
        wu_warn = []
        if pf_wu['jixing'] or pf_wu['pair'] in ('戊+辛', '辛+戊', '戊+己', '戊+壬'):
            wu_warn.append(f"本金甲子戊落{pf_wu['name']}见「{pf_wu['geju']}」{'且六仪击刑' if pf_wu['jixing'] else ''}，严防本金折损或中途被动追加")
        if pf_wu['god'] in ('玄武', '螣蛇') or pf_sg['god'] in ('玄武', '螣蛇'):
            wu_warn.append('资金或项目宫乘玄武/螣蛇，需高度警惕账目水分、信息不透明或口头承诺落空')
        if pf_rg['void']:
            wu_warn.append('求测人日干逢空亡，提示自身资金预算或实际承接力偏紧，忌超负荷垫资')
        if wu_warn:
            domain_notes.append('；'.join(wu_warn) + '（只宜小步短线或先签严密回款保障，不可盲目长线重投）。')
        else:
            domain_notes.append(f"本金甲子戊落{pf_wu['name']}成「{pf_wu['geju']}」格，未见严重击刑破损，资金底盘相对可控。")

    elif category == '事业官运':
        kai_pal = loc_shen.get('开门') or next((p for p, g in d['gates'].items() if g == '开门'), 6)
        pf_kai = _palace_profile(d, det, kai_pal)
        pf_yg = _palace_profile(d, det, det['palaces']['年干'], visible_stem(d['ygz']))
        yg_code, _ = _wuxing_interaction(actor_self, label_self, pf_yg, f"上级太岁（年干{pf_yg['hStem']}）")
        domain_notes.append(
            f"岗位与平台看开门（落{pf_kai['name']}，{pf_kai['gateRel']}{'，逢空亡' if pf_kai['void'] else ''}，临{pf_kai['star']}·{pf_kai['god']}）："
            f"{'开门受迫或逢空，表面机会虽有，但内部编制、权责或正式落地尚存掣肘' if pf_kai['gateRel']=='门迫' or pf_kai['void'] else '开门通道整体平稳，具备正规沟通与推进入口'}。"
        )
        domain_notes.append(
            f"高层与大环境（年干太岁落{pf_yg['name']}，值符落{pf_zf['name']}）："
            f"{'太岁宫克制于你，来自上级考核或制度层面的压力较重，宜低调补齐业绩凭据，忌贸然顶撞或裸辞' if yg_code=='B克A' else '高层气场未见明显压制，只要准备充分可积极汇报争取资源'}。"
        )

    elif category == '考试':
        jing_pal = next((p for p, g in d['gates'].items() if g == '景门'), 9)
        fu_pal = next((p for p, s in d['stars'].items() if s == '天辅'), 4)
        kai_pal = next((p for p, g in d['gates'].items() if g == '开门'), 6)
        pf_jing = _palace_profile(d, det, jing_pal)
        pf_fu = _palace_profile(d, det, fu_pal)
        pf_kai = _palace_profile(d, det, kai_pal)
        jk_code, _ = _wuxing_interaction(pf_jing, '试卷/文稿（景门）', pf_kai, '录取/出版平台（开门）')
        domain_notes.append(
            f"考院与评审看天辅星（落{pf_fu['name']}，月令{pf_fu['starWang']}），试卷与作品发挥看景门（落{pf_jing['name']}{'，逢空' if pf_jing['void'] else ''}）："
            f"{'景门受开门平台接纳（非相克），临场输出易获认可' if jk_code in ('A生B','B生A','比和','同宫') else '景门与录取平台宫存在生克摩擦，须狠抓答题规范与核心得分点'}。"
        )

    elif category == '走失':
        domain_notes.append(
            f"目标方位与远近线索：核心用神落{pf_main['name']}（对应地理方位偏「{pf_main['dir']}」，属{pf_main['io']}——"
            f"{'内盘主近处、熟人圈或常活动区域' if pf_main['io']=='内盘' else '外盘主距离较远或已离开原处'}），"
            f"{'宫位逢空或乘玄武，易被遮挡藏匿，宜趁冲实/填实节点重点排查' if pf_main['void'] or pf_main['god']=='玄武' else '未见深藏死结，顺该方位与临近节点积极查找有寻回线索'}。"
        )

    elif category == '官司':
        kai_pal = loc_shen.get('开门') or _find_gate_palace(d, '开门') or 6
        jing_pal = loc_shen.get('惊门') or _find_gate_palace(d, '惊门') or 7
        he_pal = loc_shen.get('六合') or next((p for p, g in d['gods'].items() if g == '六合'), 4)
        geng_pal = loc_shen.get('庚') or real_palace_tp(d, '庚午') or 7
        pf_kai = _palace_profile(d, det, kai_pal)
        pf_jing = _palace_profile(d, det, jing_pal)
        pf_he = _palace_profile(d, det, he_pal)
        pf_geng = _palace_profile(d, det, geng_pal, '庚')
        kai_code, kai_rel_txt = _wuxing_interaction(actor_self, label_self, pf_kai, '裁决/审理方（开门）')
        geng_code, _ = _wuxing_interaction(actor_self, label_self, pf_geng, '对方/争议阻力（庚）')
        domain_notes.append(
            f"裁决与审理风向看开门（落{pf_kai['name']}，月令{pf_kai['gateWang']}，{pf_kai['gateRel']}{'，逢空' if pf_kai['void'] else ''}）：{kai_rel_txt}"
            f"{' 裁决端未见偏向压制，证据链扎实则更有斡旋余地。' if kai_code in ('B生A','比和','同宫') else ' 审理标准偏严或我方诉求举证门槛高，切忌意气用事。' if kai_code == 'B克A' else ''}"
        )
        jing_note = (
            '（逢空亡，争端有雷声大雨点小或中途撤诉调解之象）'
            if pf_jing['void']
            else f"（临{pf_jing['god']}·{pf_jing['star']}，过程易生言辞反复）"
        )
        domain_notes.append(
            f"原被告势能与口舌争讼：值符（主动主张方）落{pf_zf['name']}，庚（争议对手/阻力）落{pf_geng['name']}（{'我方宫位克制对方或占主动' if geng_code == 'A克B' else '对方势能较强或反克于我，正面拉锯消耗大' if geng_code == 'B克A' else '双方势均力敌，易陷入胶着'}）；"
            f"主诉状与口舌的惊门落{pf_jing['name']}{jing_note}。"
        )
        domain_notes.append(
            f"调解和解窗口看六合（落{pf_he['name']}，临{pf_he['gate']}·{pf_he['star']}{'，逢空' if pf_he['void'] else ''}）："
            f"{'六合临吉门不空，具备通过调解/书面和解降低时间与金钱成本的空间' if pf_he['gate'] in ('休门','生门','开门') and not pf_he['void'] else '六合受空或见阻滞，短期难以轻松私了，需做好规范走法律程序的准备'}。"
        )

    elif category == '出行':
        kai_pal = loc_shen.get('开门') or _find_gate_palace(d, '开门') or 6
        horse_pal = d.get('horse')
        pf_kai = _palace_profile(d, det, kai_pal)
        pf_horse = _palace_profile(d, det, horse_pal) if horse_pal else None
        jt_pal = next((p for p, g in d['gods'].items() if g == '九天'), None)
        jd_pal = next((p for p, g in d['gods'].items() if g == '九地'), None)
        pf_jt = _palace_profile(d, det, jt_pal) if jt_pal else None
        pf_jd = _palace_profile(d, det, jd_pal) if jd_pal else None
        trip_risks = []
        if actor_self['god'] in ('白虎', '玄武', '螣蛇') or actor_self['gate'] in ('伤门', '惊门', '杜门'):
            trip_risks.append(f"出行人宫临{actor_self['god']}·{actor_self['gate']}，路途易遇临时延误、路线绕行或证件遗漏")
        if pf_sg['void'] or pf_kai['void']:
            trip_risks.append('时干或开门逢旬空，行程班次、预约对接存在改期或临时变动可能')
        if actor_self['jixing'] or pf_sg['jixing']:
            trip_risks.append('盘见六仪击刑，驾驶与换乘环节宜放慢节奏、严守交通规则')
        horse_note = f"（落{pf_horse['name']}·{pf_horse['dir']}，临{pf_horse['gate']}）" if pf_horse else ''
        domain_notes.append(
            f"行程通道看开门（落{pf_kai['name']}，{pf_kai['gateRel']}{'，逢空' if pf_kai['void'] else ''}）与驿马动星{horse_note}："
            + ('；'.join(trip_risks) + '。' if trip_risks else '未见明显阻滞凶格，按计划提前核对班次即可平稳启程。')
        )
        if pf_jt and pf_jd:
            domain_notes.append(
                f"远行与落脚参考：九天（远行/航空动象）落{pf_jt['name']}（{pf_jt['dir']} · {pf_jt['gate']}），"
                f"九地（安稳落脚）落{pf_jd['name']}（{pf_jd['dir']} · {pf_jd['gate']}），出行宜优先保留充裕中转缓冲时间。"
            )

    elif category == '择吉':
        is_marriage_zeji = bool(re.search(r'婚|嫁|娶|领证|订婚', question or ''))
        target_gate = '休门' if is_marriage_zeji else '开门'
        gate_pal = _find_gate_palace(d, target_gate) or 6
        sheng_pal = _find_gate_palace(d, '生门') or 8
        pf_tg = _palace_profile(d, det, gate_pal)
        pf_sm = _palace_profile(d, det, sheng_pal)
        hard_flags = []
        if det.get('wubuyu'):
            hard_flags.append('逢五不遇时（传统择日偏忌急启大事）')
        if det.get('fuyin_type'):
            hard_flags.append(f"大局见{det['fuyin_type']}（启动节奏偏慢，利静守不利求快）")
        if det.get('fanyin_type'):
            hard_flags.append(f"大局见{det['fanyin_type']}（流程易反复折腾）")
        if pf_sg['void'] or pf_zs['void']:
            hard_flags.append('所择时干或值使逢旬空（筹备细节易有遗漏或临场调整）')
        if pf_sg['jixing'] or pf_zs['gateRel'] == '门迫':
            hard_flags.append('时干击刑或值使门迫（现场衔接成本偏高）')
        domain_notes.append(
            f"所择时刻（时干{sg_stem}落{pf_sg['name']}，值符落{pf_zf['name']}）硬伤排查："
            + ('发现 ' + '；'.join(hard_flags) + '，建议另选相邻一两个时辰对照择优。' if hard_flags else '未见五不遇时、空亡或明显门迫击刑，属于相对平稳可用的启动时段。')
        )
        domain_notes.append(
            f"吉门配合校验：{target_gate}落{pf_tg['name']}（{pf_tg['dir']}，{pf_tg['gateRel']}{'，逢空' if pf_tg['void'] else ''}），"
            f"生门落{pf_sm['name']}（{pf_sm['dir']}，{pf_sm['gateRel']}），启动仪式或重要联络可优先围绕对应吉门方位与现实筹备成熟度安排。"
        )

    elif category in ('风水阳宅', '风水阴宅'):
        domain_notes.append(
            f"环境气场核验：{'大局反吟提示居住环境动线杂乱或近期周边变动频繁；' if det.get('fanyin_type') else ''}"
            f"主用神落{pf_main['name']}临{pf_main['god']}、{pf_main['star']}、{pf_main['gate']}，"
            f"{'见死门/太阴/天芮组合，留意室内采光通风、潮湿角落或储物堆积带来的压抑感，建议从现实采光收纳与工程修缮入手改善，无需轻信民俗恐吓' if pf_main['gate']=='死门' or pf_main['god']=='太阴' or pf_main['starNorm']=='天芮' else '整体格局尚算平正，结合实地坐向保持通风整洁即可'}。"
        )

    # 消息真伪补充（实战案例库案例6：景门逢空+螣蛇/玄武）
    jing_pal_any = next((p for p, g in d['gates'].items() if g == '景门'), 9)
    pf_jing_any = _palace_profile(d, det, jing_pal_any)
    if re.search(r'消息|传言|真的假|真伪|靠谱|骗|画饼|承诺', question or '') or (
        not category and pf_jing_any['void'] and pf_jing_any['god'] in ('螣蛇', '玄武')
    ):
        if pf_jing_any['void'] or pf_jing_any['god'] in ('螣蛇', '玄武'):
            domain_notes.append(
                f"消息真伪校验：主消息文书的「景门」落{pf_jing_any['name']}临{pf_jing_any['god']}"
                f"{'且逢旬空' if pf_jing_any['void'] else ''}，典型“虚信/水分偏大”之象，切勿仅凭口头风声轻率决策，务必核验书面实据。"
            )

    # 综合时局（未指定事项时）的“来意与焦点领域”点睛
    if not category:
        focus_area = {
            '开门': '工作变动、项目推进或公开事务拍板',
            '生门': '财务收支、投资经营或居所安顿',
            '休门': '人际协调、感情相处或阶段性休整',
            '景门': '合同文书、考试评审、消息沟通或计划方案',
            '伤门': '款项催收、出行车辆或竞争博弈',
            '杜门': '技术攻坚、内部保密或沟通破冰',
            '惊门': '口舌协商、法务合规或焦虑排解',
            '死门': '旧事收尾、止损决断或固定资产处理',
        }.get(pf_sg['gate'], '近期核心挂心事项')
        domain_notes.append(
            f"时局焦点映射（来意参看）：代表当下事体的时干落{pf_sg['name']}临「{pf_sg['gate']}·{pf_sg['god']}」，"
            f"显示你近期精力焦点多半围绕「{focus_area}」展开。"
        )

    # 成败倾向定级
    tendency_obj = pkg.get('tendency')
    if tendency_obj:
        raw_t = tendency_obj.get('倾向', '两可')
    else:
        score = 0
        if pf_main['grade'] in ('大吉', '吉'):
            score += 1.5
        elif pf_main['grade'] in ('大凶', '凶'):
            score -= 1.5
        if pf_main['void'] or pf_zs['void']:
            score -= 1
        if main_rel_code in ('B生A', '比和', 'A克B'):
            score += 1
        elif main_rel_code == 'B克A':
            score -= 1.5
        if det.get('wubuyu') or det.get('fanyin_type'):
            score -= 0.5
        raw_t = '成' if score >= 1.5 else ('败' if score <= -1.5 else '两可')

    zs_ok = not pf_zs['void'] and pf_zs['gateRel'] not in ('门迫', '门制')

    # 领域专属摘要与保守增量校准（保留 analyze.py 底座，仅在明确四柱信号与硬伤处微调，绝不贸然将凶局抬吉）
    domain_lead = ''
    domain_override_good = False
    if category == '求财':
        sheng_pal = loc_shen.get('生门') or _find_gate_palace(d, '生门') or 8
        wu_pal = loc_shen.get('戊') or real_palace_tp(d, '戊子') or 2
        pf_sheng = _palace_profile(d, det, sheng_pal)
        pf_wu = _palace_profile(d, det, wu_pal, '戊')
        sheng_code, _ = _wuxing_interaction(actor_self, label_self, pf_sheng, '生门')
        zf_code, _ = _wuxing_interaction(actor_self, label_self, pf_zf, '值符')
        wu_damaged = pf_wu['void'] or pf_wu['jixing'] or pf_wu['pair'] in ('戊+辛', '辛+戊', '戊+己', '戊+壬')
        hard_wealth_risk = (
            pf_sheng['void']
            or wu_damaged
            or sheng_code == 'B克A'
            or pf_sheng['gateRel'] == '门迫'
            or pf_sg['pair'] in ('乙+辛', '丁+庚', '戊+辛')
        )
        if sheng_code in ('B生A', '比和', '同宫') and not hard_wealth_risk:
            domain_lead = f"利润看生门（落{pf_sheng['name']}）生助或比和于你，且本金甲子戊未见空破，"
            if raw_t == '两可' and zs_ok and rg_sg_code != 'B克A' and pf_main['grade'] not in ('大凶', '凶'):
                raw_t = '成'
            elif raw_t == '败' and (rg_sg_code in ('B生A', '比和', '同宫', 'A克B') or zf_code in ('B生A', '同宫')):
                raw_t = '两可'
        elif hard_wealth_risk:
            domain_lead = f"利润生门（落{pf_sheng['name']}{'逢空' if pf_sheng['void'] else ''}）或本金甲子戊（落{pf_wu['name']}{'逢空/击刑' if wu_damaged else ''}）存在明显损耗与回款卡点，"
            if raw_t == '两可' and (pf_sheng['void'] or wu_damaged or sheng_code == 'B克A'):
                raw_t = '败'
        else:
            domain_lead = f"利润看生门落{pf_sheng['name']}、本金甲子戊落{pf_wu['name']}，"
            if raw_t == '败' and sheng_code == 'A克B' and not pf_sheng['void'] and rg_sg_code in ('B生A', '比和', '同宫', 'A克B') and zf_code in ('B生A', '同宫'):
                raw_t = '两可'
    elif category == '官司':
        kai_pal = loc_shen.get('开门') or _find_gate_palace(d, '开门') or 6
        jing_pal = loc_shen.get('惊门') or _find_gate_palace(d, '惊门') or 7
        geng_pal = loc_shen.get('庚') or real_palace_tp(d, '庚午') or 7
        pf_kai = _palace_profile(d, det, kai_pal)
        pf_jing = _palace_profile(d, det, jing_pal)
        pf_geng = _palace_profile(d, det, geng_pal, '庚')
        kai_code, _ = _wuxing_interaction(actor_self, label_self, pf_kai, '开门')
        geng_code, _ = _wuxing_interaction(actor_self, label_self, pf_geng, '庚')
        if pf_jing['void'] and kai_code in ('B生A', '比和', '同宫', 'A克B'):
            domain_lead = f"主口舌争讼的惊门落{pf_jing['name']}逢空亡，且裁决开门（落{pf_kai['name']}）未压制我方，有平息或调解缓和之象，"
            if raw_t == '败':
                raw_t = '两可'
        elif geng_code == 'A克B' and kai_code in ('B生A', '比和', '同宫') and not pf_kai['void']:
            domain_lead = f"裁决看开门（落{pf_kai['name']}）偏利我方，且我方宫位克制对手庚宫，具备据理力争与调解主动权，"
            if raw_t == '败':
                raw_t = '两可'
        else:
            domain_lead = f"裁决看开门落{pf_kai['name']}、口舌争端看惊门落{pf_jing['name']}，"
    elif category == '事业官运':
        kai_pal = loc_shen.get('开门') or _find_gate_palace(d, '开门') or 6
        pf_kai = _palace_profile(d, det, kai_pal)
        pf_yg = _palace_profile(d, det, det['palaces']['年干'], visible_stem(d['ygz']))
        kai_code, _ = _wuxing_interaction(actor_self, label_self, pf_kai, '开门')
        yg_code, _ = _wuxing_interaction(actor_self, label_self, pf_yg, '年干太岁')
        zf_code, _ = _wuxing_interaction(actor_self, label_self, pf_zf, '值符')
        fan_taisui = (OPPOSITE.get(actor_self['pal']) == pf_yg['pal'] or yg_code == 'B克A') and not pf_yg['void']
        has_support = (
            (zf_code in ('B生A', '同宫') and not pf_zf['void'])
            or (yg_code in ('B生A', '同宫') and not pf_yg['void'])
            or (rg_sg_code in ('B生A', '比和', '同宫') and not pf_sg['void'])
        )
        career_hard_block = (
            fan_taisui
            or pf_kai['void']
            or kai_code == 'B克A'
            or pf_sg['pair'] in ('乙+辛', '丁+庚')
            or (pf_zs['gate'] == '死门' and pf_zs['void'])
        )
        domain_lead = f"岗位平台看开门（落{pf_kai['name']}{'逢空' if pf_kai['void'] else ''}）与值符（落{pf_zf['name']}），"
        if raw_t == '败' and not career_hard_block:
            # 修正“日干克开门/时干被误扣分”或“虽有局部受制但值符/太岁/时干强力生扶”的过严判败
            if kai_code in ('B生A', '比和', '同宫') and pf_kai['gateRel'] != '门迫' and not pf_main['void']:
                raw_t = '两可'
            elif kai_code in ('A克B', 'A生B') and has_support and pf_zs['gate'] != '死门':
                raw_t = '两可'
            elif det.get('fanyin_type') and re.search(r'复职|调动|变动', question or '') and yg_code in ('B生A', '同宫'):
                raw_t = '两可'
        elif raw_t == '两可' and career_hard_block and not has_support:
            raw_t = '败'
        elif (
            raw_t == '两可'
            and not career_hard_block
            and kai_code in ('B生A', '比和', '同宫', 'A生B')
            and has_support
            and pf_kai['gateRel'] != '门迫'
            and pf_main['grade'] not in ('大凶', '凶')
            and zs_ok
        ):
            raw_t = '成'

    # 真实卡点归纳：绝不把大吉/吉格塞进“核心卡点在于”或“但另一方面”
    bottleneck_parts = []
    if pf_main['grade'] in ('大凶', '凶'):
        bottleneck_parts.append(f"{pf_main['name']}成「{pf_main['pair']} · {pf_main['geju']}」格（{pf_main['gejuDesc']}）")
    if pf_main['void'] or pf_zs['void']:
        bottleneck_parts.append('关键宫位逢空亡，条件尚未坐实')
    if pf_main['gateRel'] in ('门迫', '门制') or pf_zs['gateRel'] in ('门迫', '门制'):
        bottleneck_parts.append('门宫相迫，执行衔接别扭费力')
    if pf_main['jixing'] or pf_main['tomb']:
        bottleneck_parts.append('用神见六仪击刑或入墓，施展受限')
    if main_rel_code == 'B克A':
        bottleneck_parts.append('事体宫反克于你，外部门槛或对方态度偏强势')
    if det.get('fanyin_type'):
        bottleneck_parts.append(f"大局见{det['fanyin_type']}，过程易生反复变动")
    elif det.get('fuyin_type'):
        bottleneck_parts.append(f"大局见{det['fuyin_type']}，推进节奏偏慢")

    if bottleneck_parts:
        bottleneck_text = '，且'.join(bottleneck_parts[:2])
    else:
        bottleneck_text = f"{pf_main['name']}落宫气场偏弱或外部条件尚未齐备"

    if raw_t == '成' and (zs_ok or domain_override_good):
        level, label = 'good', '顺势可为 · 积极推进'
        headline = '核心用神得力且执行通道顺畅，具备落地成事的有利条件'
        conclusion = (
            f"综合本局盘面推演，{domain_lead}{'你所问之事整体处于顺势可成区间' if question else '当前时局气场对你较为有利，适合主动推进重点计划'}。"
            f"核心依据在于：{pf_main['name']}「{pf_main['pair']} · {pf_main['geju']}」格局向好，且负责落地的「{pf_zs['gate']}」值使门未逢空破，说明不仅方向上有机会，现实执行层面也有抓手。"
            f"{'唯需留意大局伏吟节奏偏慢，宜稳扎稳打莫催促过急。' if det.get('fuyin_type') else '唯需留意大局反吟易有细节反复，关键共识须及时落纸锁死。' if det.get('fanyin_type') else '建议趁气场顺畅备齐资料、主动对接关键节点，胜算较高。'}"
        )
    elif raw_t == '败' or (pf_main['void'] and main_rel_code == 'B克A'):
        level, label = 'caution', '阻力较重 · 宜守忌冲'
        headline = '盘面核心用神受制或逢空，眼下强推易事倍功半，宜先避险蓄力'
        conclusion = (
            f"从当前盘面信号直断，{domain_lead}{'所谋事项眼下推进阻力较大，短期内很难一次达成预期目标' if question else '当前时局外部掣肘偏多，不宜在此时贸然启动高风险决策或正面硬碰'}。"
            f"核心卡点在于：{bottleneck_text}。"
            f"建议当前以“稳守阵脚、控制损耗、核实信息”为第一原则，等待空亡填实或外部条件松动后再择机而动。"
        )
    else:
        level, label = 'neutral', '吉凶互见 · 审慎择机'
        headline = '机会与卡点并存，成败取决于能否避开四害短板、分步落地'
        side_positive = (
            f"{pf_main['name']}见「{pf_main['pair']} · {pf_main['geju']}」吉象与{pf_zf['name']}值符仍留有运作回旋空间"
            if pf_main['grade'] in ('大吉', '吉')
            else f"{pf_zf['name']}值符与局部格局仍留有运作回旋空间"
        )
        side_risk = (
            '值使门执行端存在门迫/空亡卡点，容易“谈得好、落得慢”'
            if not zs_ok
            else bottleneck_text
        )
        conclusion = (
            f"本局呈现出“有机会窗口，但过程附带明显约束条件”的拉锯态势。{domain_lead}"
            f"一方面，盘面并未完全封死通道，{side_positive}；"
            f"但另一方面，{side_risk}。"
            f"因此不宜抱有毕其功于一役的侥幸，建议先以小成本试探核实核心条款，边验证边推进最为稳妥。"
        )

    grounds = [
        {
            'title': '1. 大局基调与自身落宫定位当下处境',
            'bullets': [
                *_global_pattern_bullet(det),
                f"{label_self}落{actor_self['name']}（{actor_self['dir']} · {actor_self['io']}），格局「{actor_self['pair']} · {actor_self['geju']}」：{actor_self['gejuDesc']}。"
                + _describe_cs_and_harms(actor_self, '求测人'),
                _describe_star_gate_god(actor_self, '求测人落宫'),
            ],
        },
        {
            'title': f"2. 事体与核心用神（{main_sym or ('时干' + sg_stem)}）格局及主客生克",
            'bullets': [
                f"核心标的（{main_sym or ('时干' + sg_stem)}）落{pf_main['name']}（{pf_main['dir']} · {pf_main['io']}），"
                f"成「{pf_main['pair']} · {pf_main['geju']}」格：{pf_main['gejuDesc']}。"
                + _describe_cs_and_harms(pf_main, '所测事体'),
                main_rel_text,
                *([_wuxing_interaction(actor_self, label_self, pf_target_yl, f"对方年命（{target_yl['label']}）")[1]] if pf_target_yl else []),
            ],
        },
        {
            'title': '3. 值符贵人与值使门核验审批执行落地度',
            'bullets': [
                f"掌管大局主导权的「值符（{d['zhifu_star']}）」落{pf_zf['name']}，成「{pf_zf['pair']} · {pf_zf['geju']}」格，"
                f"{_wuxing_interaction(actor_self, label_self, pf_zf, '值符核心资源')[1]}",
                f"掌管办事落地流程的「值使（{d['zhishi_gate']}）」落{pf_zs['name']}（月令{pf_zs['gateWang']}，{pf_zs['gateRel']}，{'逢旬空' if pf_zs['void'] else '不空'}）："
                f"{'值使不空不破，只要方案谈妥，后续流程执行较为扎实' if zs_ok else '值使受阻或逢空，提示审批、签约或实际兑现环节易拖延打折，必须紧盯落地细节'}。",
            ],
        },
    ]

    if domain_notes:
        grounds.append({
            'title': f"4. {tag.replace('问', '')}专项要点与风险排查",
            'bullets': domain_notes,
        })

    # 主客动静策略（05-thinking-chain 第五层定策）
    if det.get('fuyin_type') or pf_rg['god'] == '九地':
        pace_advice = "1. 主客策略（宜静利主）：当前盘势利主不利客，忌急躁上门强求；最好以稳守姿态设好条件，引导对方主动来沟通回应（主客换位）。"
    elif det.get('fanyin_type') or pf_rg['god'] == '九天':
        pace_advice = "1. 主客策略（快进快收）：盘势变化较快，看准窗口宜果断切入，但每达成一步共识必须立刻留存书面凭证，防止夜长梦多反复折腾。"
    elif level == 'good':
        pace_advice = f"1. 顺势推进核心抓手：重点围绕「{pf_main['dir']}（{pf_main['name']}）」或「{pf_zf['dir']}（{pf_zf['name']}）」关联的资源、渠道与对接人发力，把口头意向转化为排期节点。"
    else:
        pace_advice = "1. 先做减法与验证：暂缓大额投入或不可逆承诺，先把盘面暴露的空亡（信息未实）与门迫（流程别扭）逐一核实清楚。"

    domain_action_map = {
        '求财': (
            f"2. 财务风控清单：重点防范{pf_main['name']}「{pf_main['geju']}」提示的资金卡点，涉及投资、合伙或尾款回笼务必先核实书面合同、分期履约与止损上限，切忌凭口头承诺重仓垫资（以上仅作传统文化象数参考，不构成投资建议）。"
        ),
        '事业官运': (
            f"2. 职场推进要点：对照{pf_main['name']}「{pf_main['geju']}」与上级/平台沟通节奏，用可量化业绩和书面方案对齐决策人预期；未拿到正式书面录用或批文前，稳住现有岗位并同步保留备选通道。"
        ),
        '考试': (
            f"2. 备考与临场策略：围绕「{pf_main['geju']}」暴露的薄弱环节做限时真题复盘，重审题规范与基础得分点，考前保证作息稳定、减少无效焦虑。"
        ),
        '官司': (
            f"2. 证据与法务风控：第一时间整理并固定合同、转账、沟通记录等客观书面证据，理性评估诉讼周期成本与庭外调解方案；涉及具体法律程序与权益主张，请务必咨询执业律师并依法维权。"
        ),
        '出行': (
            f"2. 行程安全预案：出发前复核证件、班次与当地实时天气交通预警，为换乘与天气变动预留充足缓冲时间，自驾与夜间赶路务必把安全放在首位。"
        ),
        '走失': (
            f"2. 现实排查路线：可先结合「{pf_main['dir']}（{pf_main['name']} · {pf_main['io']}）」方位由近及远复查常去场所、调取沿途监控并联系物业/熟人协助；若涉及人员走失或贵重失物，请第一时间报警并配合警方搜寻。"
        ),
        '择吉': (
            f"2. 择时实操建议：若当前时辰存在空亡、门迫或五不遇时，建议在同一天或相近日期多排一两个备选时段横向对比；仪式与开工排期最终仍以参与各方时间充裕、筹备充分为先。"
        ),
    }
    second_action = domain_action_map.get(
        category,
        (
            f"2. 规避盘面短板：重点防范{pf_main['name']}「{pf_main['geju']}」与「{pf_main['god']}·{pf_main['gate']}」提示的卡点——"
            f"沟通中重事实数据、少做情绪化对抗，关键节点提前准备备选方案。"
        ),
    )

    actions = [
        pace_advice,
        second_action,
        f"3. 应期与时间节奏参考：{_timing_text(pkg, d)}",
    ]

    return {
        'tag': tag,
        'headline': headline,
        'tendencyLabel': label,
        'tendencyLevel': level,
        'conclusion': conclusion,
        'grounds': grounds,
        'adviceIntro': (
            '奇门决策的核心在于“知势而改策”——顺势时借力提效，逆势时设防止损，把盘面风险提示转化为现实中的风控清单。'
        ),
        'actions': actions,
        'timingSummary': _timing_text(pkg, d),
    }


def _find_star_palace(d, star_name):
    for p in range(1, 10):
        if p == 5:
            continue
        if star_name in d['stars'].get(p, ''):
            return p
    return None


def _find_gate_palace(d, gate_name):
    for p in range(1, 10):
        if p == 5:
            continue
        if d['gates'].get(p) == gate_name:
            return p
    return None


def _build_weather_verdict(d, pkg, question):
    """天气气象专项白话直断（雨师天蓬+壬癸休门、晴象天英+景门丙丁、风伯天辅、雷公天冲）。"""
    det = pkg['detect']
    p_peng = _find_star_palace(d, '天蓬')
    p_ying = _find_star_palace(d, '天英')
    p_fu = _find_star_palace(d, '天辅')
    p_chong = _find_star_palace(d, '天冲')
    p_jing = _find_gate_palace(d, '景门')
    p_xiu = _find_gate_palace(d, '休门')
    p_ren = real_palace_tp(d, '壬')
    p_gui = real_palace_tp(d, '癸')

    pf_peng = _palace_profile(d, det, p_peng) if p_peng else None
    pf_ying = _palace_profile(d, det, p_ying) if p_ying else None
    pf_fu = _palace_profile(d, det, p_fu) if p_fu else None
    pf_chong = _palace_profile(d, det, p_chong) if p_chong else None
    pf_jing = _palace_profile(d, det, p_jing) if p_jing else None
    pf_xiu = _palace_profile(d, det, p_xiu) if p_xiu else None

    # 计算雨势分与晴象分（基于落宫五行旺衰、空亡、水火奇仪叠加）
    rain_score = 0
    if pf_peng:
        wx_p = pf_peng['wx']
        if wx_p in ('水', '金'):
            rain_score += 2
        elif wx_p == '木':
            rain_score += 1
        elif wx_p in ('土', '火'):
            rain_score -= 1
        if pf_peng['void']:
            rain_score -= 2
        if pf_peng['hStem'] in ('壬', '癸') or pf_peng['eStem'] in ('壬', '癸'):
            rain_score += 2
        if pf_peng['gate'] == '休门' or pf_peng['god'] == '玄武':
            rain_score += 1
    if pf_xiu:
        if pf_xiu['wx'] in ('水', '金') and not pf_xiu['void']:
            rain_score += 1
        if pf_xiu['hStem'] in ('壬', '癸'):
            rain_score += 1
    if p_ren in (1, 6, 7) or p_gui in (1, 6, 7):
        rain_score += 1

    sun_score = 0
    if pf_ying:
        wx_y = pf_ying['wx']
        if wx_y in ('火', '木'):
            sun_score += 2
        elif wx_y == '水':
            sun_score -= 2
        if pf_ying['void']:
            sun_score -= 2
        if pf_ying['hStem'] in ('丙', '丁') or pf_ying['eStem'] in ('丙', '丁'):
            sun_score += 2
        if pf_ying['gate'] == '景门':
            sun_score += 1
    if pf_jing:
        if pf_jing['wx'] in ('火', '木') and not pf_jing['void']:
            sun_score += 1
        elif pf_jing['void'] or pf_jing['wx'] == '水':
            sun_score -= 1

    wind_strong = bool(
        pf_fu and (pf_fu['wx'] in ('木', '水') or pf_fu['horse'] or pf_fu['gate'] in ('伤门', '杜门')) and not pf_fu['void']
    )
    convective = bool(
        pf_chong and not pf_chong['void'] and (
            pf_chong['wx'] in ('木', '火') or pf_chong['god'] in ('白虎', '螣蛇') or pf_chong['horse']
        )
    )
    fuyin = det.get('fuyin_type') != '无'
    fanyin = det.get('fanyin_type') != '无'
    diff = rain_score - sun_score

    if diff >= 2:
        tendency_level = 'caution'
        tendency_label = '水汽偏重 · 有降水可能'
        headline = '盘面水汽与雨师信号占优，天气偏阴湿、存在降雨或阵雨可能'
        if convective:
            conclusion = (
                '从奇门气象符号直断，当前局中雨师（天蓬）与水汽（壬/癸/休门）力量强于晴象（天英/景门），'
                '且雷公（天冲）逢动象，天气偏阴沉潮湿，存在降水甚至短时阵雨或雷雨的可能。'
                '如计划外出，建议随身备好雨具，并留意当地实时气象台预报与预警。'
            )
        else:
            conclusion = (
                '从奇门气象符号直断，当前局中雨师（天蓬）与水汽（壬/癸/休门）力量占上风，晴象（天英/景门）受制或偏弱，'
                '整体偏阴天带雨意，有小到中雨或绵密降水的可能。'
                '（注：奇门测晴雨属传统象数推演，不替代专业气象预报，出行请以实时天气预报为准。）'
            )
    elif diff <= -2:
        tendency_level = 'good'
        tendency_label = '偏晴朗 · 少雨见日'
        headline = '盘面晴象（天英/景门）占优、雨师偏弱，整体偏向晴好或多云见日'
        conclusion = (
            '从奇门气象符号直断，当前局中主晴朗日照的天英星与景门状态更有力，而主雨水的天蓬星受克或逢空，'
            '整体倾向晴天或少云见日，出现明显降水的信号偏弱。'
            + ('不过盘面带风象或反吟波动，早晚温差与局部云量变化仍需留意。' if (wind_strong or fanyin) else '整体较利于常规出行与户外安排。')
            + '（注：奇门气象属传统象数参考，出行仍请以实时气象预报为准。）'
        )
    else:
        tendency_level = 'neutral'
        if fanyin:
            tendency_label = '晴雨反复 · 易有变天'
            headline = '水火晴雨信号势均力敌且逢反吟，天气易多云转阴或晴雨交替'
            conclusion = (
                '从奇门气象符号直断，本局雨师（天蓬）与晴象（天英/景门）力量相近，且盘面出现反吟信号，'
                '说明天气稳定性较差——容易出现多云间阴、局地短时阵雨或晴雨交替的变化。'
                '建议出门采取“洋葱式穿衣”并随身带把折叠伞，同时出发前核对实时雷达图。'
            )
        elif fuyin:
            tendency_label = '多云偏阴 · 变化偏慢'
            headline = '盘面晴雨拉锯且逢伏吟，天气以多云/阴天滞留为主，难见骤晴骤雨'
            conclusion = (
                '从奇门气象符号直断，本局雨师（天蓬）与晴象（天英/景门）未分出绝对强弱，且全局呈伏吟停滞之象，'
                '提示天气节奏变化较慢——更偏向维持原有天气基调（多云偏阴或闷湿滞留），短时间内不易出现剧烈转折。'
                '（注：奇门气象属传统象数参考，具体温湿度与降水概率请以当地实时气象预报为准。）'
            )
        else:
            tendency_label = '多云间阴 · 局部带雨意'
            headline = '盘面晴雨信号互见，大概率为多云或阴天，局地偶有零星飘雨可能'
            conclusion = (
                '从奇门气象符号直断，当前局中水汽与日照信号并存、未见一边倒格局：'
                '天英/景门仍留有云开见光的空间，但天蓬与水汽符号亦未完全消退，'
                '整体更偏向多云到阴天，局部或特定时段可能带点零星小雨。'
                '建议出行前查看实时气象台预报，备一把轻便雨伞以防万一。'
            )

    # 1. 天气总势与变化节奏
    b1 = []
    if fuyin:
        b1.append(f"全局现「{det['fuyin_type']}」：在气象占测中，伏吟主气流停滞、云层移动慢，往往延续当前天气形态，不易立刻放晴或骤雨。")
    elif fanyin:
        b1.append(f"全局现「{det['fanyin_type']}」：在气象占测中，反吟主天气反复快变、晴雨交替或昼夜温差明显。")
    else:
        b1.append('盘面星门运行正常、无剧烈伏吟反吟，说明天气演变较为循序渐进，可按常规气象趋势判断。')
    if '雨' in (question or '') and ('停' in (question or '') or '散' in (question or '')):
        b1.append(
            '针对“雨会不会停”：雨师（天蓬）若逢空或受克则雨势渐收，若仍旺相且逢伏吟则短时间内仍易绵延偏慢。'
        )

    # 2. 雨师天蓬与水汽（壬/癸/休门）
    b2 = []
    if pf_peng:
        peng_note = []
        if pf_peng['wx'] in ('水', '金'):
            peng_note.append(f"落{pf_peng['name']}（属{pf_peng['wx']}），得宫位生旺，水汽积聚度较高")
        elif pf_peng['wx'] in ('土', '火'):
            peng_note.append(f"落{pf_peng['name']}（属{pf_peng['wx']}），受宫位克泄，降雨动能被打折")
        else:
            peng_note.append(f"落{pf_peng['name']}（属{pf_peng['wx']}），水汽中等")
        if pf_peng['void']:
            peng_note.append('且逢旬空（有云无雨或雨势虚晃难落）')
        if pf_peng['hStem'] in ('壬', '癸') or pf_peng['eStem'] in ('壬', '癸'):
            peng_note.append(f"同宫见水干「{pf_peng['hStem']}/{pf_peng['eStem']}」，增助湿润与雨意")
        b2.append(f"雨师「天蓬星」{'，'.join(peng_note)}（同宫为{pf_peng['god']} + {pf_peng['gate']}）。")
    if pf_xiu:
        b2.append(
            f"主水润云气的「休门」落{pf_xiu['name']}（属{pf_xiu['wx']}，天盘{pf_xiu['hStem']}），"
            + ('落空亡则水汽偏虚。' if pf_xiu['void'] else '未逢空亡，空气湿度与云层信号仍存。')
        )

    # 3. 晴象天英与景门日照
    b3 = []
    if pf_ying:
        ying_note = []
        if pf_ying['wx'] in ('火', '木'):
            ying_note.append(f"落{pf_ying['name']}（属{pf_ying['wx']}），火势得生助，日照与放晴底气较足")
        elif pf_ying['wx'] == '水':
            ying_note.append(f"落{pf_ying['name']}（属水），受水克制，阳光易被云层遮挡")
        else:
            ying_note.append(f"落{pf_ying['name']}（属{pf_ying['wx']}），晴朗度中等偏柔和")
        if pf_ying['void']:
            ying_note.append('但落宫逢旬空，晴象虚而不实、多云遮日')
        if pf_ying['hStem'] in ('丙', '丁') or pf_ying['eStem'] in ('丙', '丁'):
            ying_note.append('同宫带丙/丁火奇，增加见日回暖机会')
        b3.append(f"晴象「天英星」{'，'.join(ying_note)}（同宫为{pf_ying['god']} + {pf_ying['gate']}）。")
    if pf_jing and (not pf_ying or pf_jing['pal'] != pf_ying['pal']):
        b3.append(
            f"主晴明光照的「景门」落{pf_jing['name']}（属{pf_jing['wx']}），"
            + ('逢空亡则光照偏弱、偏阴。' if pf_jing['void'] else '状态尚稳，白昼能见度与透光尚可。')
        )

    # 4. 风伯天辅与雷电对流
    b4 = []
    if pf_fu:
        b4.append(
            f"风伯「天辅星」落{pf_fu['name']}（{pf_fu['dir']}），"
            + ('临驿马或得木水生助，提示风势较明显或气流切换偏快，注意防风。' if wind_strong else '整体气流较平缓，以微风或和风为主。')
        )
    if pf_chong:
        b4.append(
            f"雷公「天冲星」落{pf_chong['name']}（同宫{pf_chong['god']}），"
            + ('带白虎/螣蛇或旺相动象，若伴随降雨须防短时对流、阵风或雷声。' if convective else '未见强对流激荡，雷暴信号偏弱。')
        )

    grounds = [
        {'title': '1. 天气总势与变化节奏', 'bullets': b1},
        {'title': '2. 雨师（天蓬）与水汽落宫信号', 'bullets': b2},
        {'title': '3. 晴象（天英/景门）与日照强弱', 'bullets': b3},
        {'title': '4. 风伯（天辅）与雷势气流动态', 'bullets': b4},
    ]

    actions = [
        '1. 出行装备建议：' + (
            '盘面雨意偏重，外出务必携带雨具并预留通勤缓冲时间，注意防滑与低洼积水。'
            if diff >= 2
            else ('整体偏晴好，适合常规外出，白天注意适度防晒与补水。' if diff <= -2 else '晴雨信号互见，建议随身带轻便晴雨伞，应对多云转阴或局地阵雨。')
        ),
        '2. 风温与节奏留意：' + (
            '局中见风动或反吟信号，早晚体感温差与阵风可能较明显，建议分层穿衣。'
            if (wind_strong or fanyin)
            else '气流整体相对平缓，按季节常规着装即可。'
        ),
        '3. 理性核验提醒：奇门气象属于传统时空象数推演，无法替代卫星云图与气象台实时预报；涉及暴雨预警、航班出行或户外安全，请务必以当地官方气象预报为准。',
    ]

    return {
        'tag': '问晴雨气象',
        'headline': headline,
        'tendencyLabel': tendency_label,
        'tendencyLevel': tendency_level,
        'conclusion': conclusion,
        'grounds': grounds,
        'adviceIntro': '奇门观天象重在把握“水火消长与气流缓急”，日常出行请结合实时气象台预报做好防护。',
        'actions': actions,
        'timingSummary': _timing_text(pkg, d),
    }


def _build_lost_verdict(d, pkg, question, self_yl, target_yl):
    """失物/寻人专属直断：紧扣内外盘远近、反吟主快/伏吟未动、时干与日干生克、六合/玄武方位。"""
    det = pkg['detect']
    rg_stem = visible_stem(d['rgz'])
    sg_stem = visible_stem(d['hgz'])
    pf_rg = _palace_profile(d, det, det['palaces']['日干'], rg_stem)
    pf_sg = _palace_profile(d, det, det['palaces']['时干'], sg_stem)
    pf_self_yl = _palace_profile(d, det, real_palace_tp(d, self_yl['gz']), self_yl['stem']) if self_yl else None
    actor_self = pf_self_yl or pf_rg
    label_self = f"你的年命（{self_yl['label']}）" if pf_self_yl else f"失主/问者（日干{rg_stem}）"

    lh_pal = next((p for p, g in d['gods'].items() if g == '六合'), 4)
    xw_pal = next((p for p, g in d['gods'].items() if g == '玄武'), 1)
    pf_lh = _palace_profile(d, det, lh_pal)
    pf_xw = _palace_profile(d, det, xw_pal)

    sg_rel_code, sg_rel_text = _wuxing_interaction(actor_self, label_self, pf_sg, f"所寻标的（时干{sg_stem}）")
    fuyin = bool(det.get('fuyin_type'))
    fanyin = bool(det.get('fanyin_type'))

    find_signals = []
    hard_signals = []

    if sg_rel_code in ('B生A', '比和', '同宫'):
        find_signals.append(f"时干宫（{pf_sg['name']}）生助或同宫比和于你，呈“物来就我/归返”之象")
    elif sg_rel_code == 'A克B' and not pf_sg['void']:
        find_signals.append(f"你落宫克制时干宫（{pf_sg['name']}），失主能掌控线索，用心排查有望找回")
    elif sg_rel_code == 'B克A':
        hard_signals.append(f"时干宫（{pf_sg['name']}）反克失主落宫，寻回阻力偏大或过程易生波折")

    if pf_sg['io'] == '内盘':
        find_signals.append(f"时干落{pf_sg['name']}属内盘（{pf_sg['dir']}），主距离较近、多在熟悉场所或近处范围")
    else:
        hard_signals.append(f"时干落{pf_sg['name']}属外盘（{pf_sg['dir']}），主已离开原处或距离偏远")

    if fanyin:
        find_signals.append(
            f"大局见{det['fanyin_type']}，奇门寻物有“反吟主快”之断，{'且在内盘更易迅速得信' if pf_sg['io'] == '内盘' else '虽在外盘亦易较快有音信动态'}"
        )
    elif fuyin and (pf_sg['jixing'] or pf_sg['tomb'] or pf_sg['gate'] in ('死门', '杜门', '惊门') or pf_sg['god'] in ('玄武', '白虎') or pf_sg['grade'] in ('凶', '大凶')):
        hard_signals.append(f"大局见{det['fuyin_type']}且时干见击刑/入墓或凶门凶神，易有破财散失、滞留难寻之象")
    elif fuyin and not pf_sg['void']:
        find_signals.append(f"大局见{det['fuyin_type']}且未见击刑空亡，标的未远移，重点回溯原处或最后放置位置可寻")

    if pf_sg['void']:
        hard_signals.append(f"时干落{pf_sg['name']}逢旬空，目前线索尚虚或被遮挡，需待冲实/填实节点核查")
    if pf_sg['tomb'] or pf_sg['jixing']:
        hard_signals.append(f"时干见{'入墓' if pf_sg['tomb'] else ''}{'且' if pf_sg['tomb'] and pf_sg['jixing'] else ''}{'六仪击刑' if pf_sg['jixing'] else ''}，标的易藏于暗处角落或已受阻损")
    if pf_sg['god'] in ('玄武', '白虎') or pf_sg['gate'] in ('死门', '杜门'):
        hard_signals.append(f"时干临{pf_sg['god']}·{pf_sg['gate']}，须防隐匿难见、被他人误拿或已发生转移")

    if len(find_signals) >= 2 and len(hard_signals) == 0:
        level, label = 'good', '线索尚明 · 宜速排查'
        headline = f"盘面倾向有寻回线索，优先沿「{pf_sg['dir']}（{pf_sg['name']} · {pf_sg['io']}）」排查"
        conclusion = (
            f"从奇门寻人寻物取象直断，本局存在较明显的找回线索。核心依据在于：{'；'.join(find_signals[:2])}。"
            f"标的（时干{sg_stem}）落{pf_sg['name']}对应地理方位偏「{pf_sg['dir']}」（{pf_sg['io']}），"
            f"{'大局反吟提示消息来得较快，建议抓紧第一时间按方位回溯联系。' if fanyin else '建议从最后确认使用的地点与近处角落逐一复查。'}"
        )
    elif (pf_sg['jixing'] and fuyin) or (len(hard_signals) >= 3 and len(hard_signals) > len(find_signals) + 1):
        level, label = 'caution', '线索受阻 · 抓紧核查'
        headline = f"标的逢空墓或外盘远移，寻回难度偏高，建议同步报警并沿「{pf_sg['dir']}」排查"
        conclusion = (
            f"从当前盘面信号来看，此次失物/寻人线索偏隐蔽，仅靠零散摸排短期内较难轻松找回。"
            f"主要阻力在于：{'；'.join(hard_signals[:2])}。"
            f"可优先结合时干所落「{pf_sg['dir']}（{pf_sg['name']} · {pf_sg['io']}）」及六合方位「{pf_lh['dir']}（{pf_lh['name']}）」调取监控与沿途线索；"
            f"若涉及人员走失或贵重财物，切勿单靠盘面等待，请立即报警并发动现实渠道协查。"
        )
    else:
        level, label = 'neutral', '明暗交织 · 循迹核查'
        headline = f"找回与隐匿信号并存，重点围绕「{pf_sg['dir']}（{pf_sg['name']}）」核实线索"
        find_hint = find_signals[0] if find_signals else f"时干落{pf_sg['name']}留有方位线索"
        hard_hint = hard_signals[0] if hard_signals else '移位或遮挡干扰尚存'
        conclusion = (
            f"本局寻人寻物信号明暗交织：一方面，{find_hint}；"
            f"另一方面，{hard_hint}。"
            f"建议优先围绕「{pf_sg['dir']}（{pf_sg['name']} · {pf_sg['io']}）」由近及远倒查行程、询问相关人员并核对监控，避免盲目猜测或主观指认他人。"
        )

    grounds = [
        {
            'title': '1. 大局动静（反吟/伏吟）与失主落宫定位',
            'bullets': [
                *_global_pattern_bullet(det),
                f"{label_self}落{actor_self['name']}（{actor_self['dir']} · {actor_self['io']}），成「{actor_self['pair']} · {actor_self['geju']}」格。"
                + _describe_cs_and_harms(actor_self, '失主'),
            ],
        },
        {
            'title': f"2. 目标方位与远近线索：标的（时干{sg_stem}）内外盘及主客生克",
            'bullets': [
                f"所寻标的（时干{sg_stem}）落{pf_sg['name']}（{pf_sg['dir']} · {pf_sg['io']}），临{pf_sg['god']}、{pf_sg['star']}、{pf_sg['gate']}，"
                f"成「{pf_sg['pair']} · {pf_sg['geju']}」格。" + _describe_cs_and_harms(pf_sg, '标的'),
                sg_rel_text,
            ],
        },
        {
            'title': '3. 六合（踪迹/协查）与玄武（隐匿方位）参看',
            'bullets': [
                f"六合（线索与走失人去向参看）落{pf_lh['name']}（{pf_lh['dir']} · {pf_lh['io']}），临{pf_lh['star']}·{pf_lh['gate']}{'（逢空）' if pf_lh['void'] else ''}。",
                f"玄武（隐匿或遗失环节参看）落{pf_xw['name']}（{pf_xw['dir']} · {pf_xw['io']}），临{pf_xw['star']}·{pf_xw['gate']}——仅作排查盲区提示，切勿凭盘面指认任何具体个人。",
            ],
        },
    ]

    return {
        'tag': '问寻人寻物',
        'headline': headline,
        'tendencyLabel': label,
        'tendencyLevel': level,
        'conclusion': conclusion,
        'grounds': grounds,
        'adviceIntro': '奇门寻人寻物仅作方位与动静节奏参考；涉及人员走失或贵重失物，第一时间报警与调取监控永远是最高优先级。',
        'actions': [
            f"1. 现实排查路线：优先沿「{pf_sg['dir']}（{pf_sg['name']} · {pf_sg['io']}）」及最后确认使用的场所由近及远复查，留意夹缝、柜内或中途停靠点。",
            "2. 调取客观证据：尽快联系物业、车站/商户失物招领及沿途监控；人员走失或涉盗窃时立即向公安机关报案，切忌凭主观或盘面怀疑他人。",
            f"3. 消息窗口参考：{_timing_text(pkg, d)}",
        ],
        'timingSummary': _timing_text(pkg, d),
    }


def _build_fengshui_verdict(d, pkg, category, question, self_yl, target_yl):
    """风水阳宅/阴宅专属直断：紧扣生门（阳宅房屋）、死门（地基/阴宅）、时干（外环境）与日干（居住者）生克。"""
    det = pkg['detect']
    rg_stem = visible_stem(d['rgz'])
    sg_stem = visible_stem(d['hgz'])
    pf_rg = _palace_profile(d, det, det['palaces']['日干'], rg_stem)
    pf_sg = _palace_profile(d, det, det['palaces']['时干'], sg_stem)
    pf_self_yl = _palace_profile(d, det, real_palace_tp(d, self_yl['gz']), self_yl['stem']) if self_yl else None
    actor_self = pf_self_yl or pf_rg
    label_self = f"居住者年命（{self_yl['label']}）" if pf_self_yl else f"居住者/问者（日干{rg_stem}）"

    sheng_pal = _find_gate_palace(d, '生门') or 8
    si_pal = _find_gate_palace(d, '死门') or 2
    rui_pal = _find_star_palace(d, '天芮') or 2
    pf_sheng = _palace_profile(d, det, sheng_pal)
    pf_si = _palace_profile(d, det, si_pal)
    pf_rui = _palace_profile(d, det, rui_pal)

    is_yin = (category == '风水阴宅') or bool(re.search(r'阴宅|坟|墓|祖坟|迁坟', question or ''))
    core_pf = pf_si if is_yin else pf_sheng
    core_label = '阴宅/地基（死门）' if is_yin else '阳宅房屋（生门）'

    core_rel_code, core_rel_text = _wuxing_interaction(actor_self, label_self, core_pf, core_label)
    sg_rel_code, sg_rel_text = _wuxing_interaction(actor_self, label_self, pf_sg, f"周边外环境（时干{sg_stem}）")
    si_rel_code, si_rel_text = _wuxing_interaction(actor_self, label_self, pf_si, '地基/地段（死门）')
    rui_rel_code, _ = _wuxing_interaction(actor_self, label_self, pf_rui, '隐患/病神（天芮）')

    good_flags = []
    risk_flags = []

    if core_rel_code in ('B生A', '比和', '同宫'):
        good_flags.append(f"{core_label}落{core_pf['name']}生助或比和居住者，主体居住气场契合度较好")
    elif core_rel_code == 'B克A':
        risk_flags.append(f"{core_label}落{core_pf['name']}反克居住者，长期居住易感压抑或精力消耗偏大")

    if sg_rel_code in ('B生A', '比和', '同宫'):
        good_flags.append(f"外部环境（时干落{pf_sg['name']}）生助居住者，周边配套与外部气场相对友善")
    elif sg_rel_code == 'B克A':
        risk_flags.append(f"外部环境（时干落{pf_sg['name']}）克制居住者，需留意周边噪音、道路直冲或外部环境干扰")

    if not is_yin and si_rel_code in ('B生A', '比和', '同宫') and not pf_si['jixing'] and pf_si['grade'] not in ('凶', '大凶'):
        good_flags.append(f"地段地基（死门落{pf_si['name']}）平稳生助，基础格局扎实")

    for tag_name, pf_x in [(core_label, core_pf), ('周边环境（时干）', pf_sg), ('阳宅（生门）' if is_yin else '地基（死门）', pf_sheng if is_yin else pf_si)]:
        has_harsh_symbol = (
            pf_x['jixing']
            or pf_x['tomb']
            or pf_x['void']
            or pf_x['grade'] in ('大凶', '凶')
            or pf_x['pair'] in ('庚+庚', '辛+乙', '癸+辛', '己+辛', '庚+戊')
            or (pf_x['god'] in ('白虎', '玄武', '螣蛇') and pf_x['starNorm'] == '天芮')
            or (is_yin and pf_x['pal'] == pf_si['pal'] and pf_x['god'] in ('白虎', '玄武', '螣蛇'))
        )
        if has_harsh_symbol:
            issues = []
            if pf_x['grade'] in ('大凶', '凶') or pf_x['pair'] in ('庚+庚', '辛+乙', '癸+辛', '己+辛', '庚+戊'):
                issues.append(f"「{pf_x['pair']} · {pf_x['geju']}」")
            if pf_x['jixing']:
                issues.append('六仪击刑')
            if pf_x['tomb']:
                issues.append('入墓')
            if pf_x['void']:
                issues.append('逢空')
            if pf_x['god'] in ('白虎', '玄武', '螣蛇'):
                issues.append(f"临{pf_x['god']}")
            risk_flags.append(f"{tag_name}落{pf_x['name']}（{pf_x['dir']}）见{'、'.join(issues)}，局部动线、采光通风或周边环境存在短板")

    if rui_rel_code == 'B克A' and not pf_rui['void']:
        risk_flags.append(f"天芮落{pf_rui['name']}（{pf_rui['dir']}）克制居住者，需重点排查该方位潮湿、杂物堆积或空气流通问题")

    if len(good_flags) >= 2 and len(risk_flags) == 0:
        level, label = 'good', ('地气平顺 · 格局清宁' if is_yin else '气场相生 · 宜居平稳')
        headline = f"{core_label}与周边气场生助，整体环境格局相对平顺"
        conclusion = (
            f"从奇门{'阴宅' if is_yin else '阳宅'}/环境取象来看，本局整体偏向平顺。核心亮点在于：{'；'.join(good_flags[:2])}。"
            f"主体、地段与人居气场未见严重冲克，保持日常整洁维护即可。"
        )
    elif len(risk_flags) >= 2 and len(risk_flags) > len(good_flags):
        level, label = 'caution', '局部见煞 · 宜先修缮'
        headline = f"{core_label}或周边环境存在明显短板，建议结合实地采光动线针对性改善"
        conclusion = (
            f"从奇门环境取象来看，当前阳宅/地基存在较明显的气场短板与压抑隐患，整体呈弊多利少之象。"
            f"主要问题集中在：{'；'.join(risk_flags[:2])}。"
            f"建议重点核查「{core_pf['dir']}（{core_pf['name']}）」与「{pf_sg['dir']}（{pf_sg['name']}）」对应的房间采光、通风、潮湿渗水、噪音或动线阻隔问题，通过务实的工程修缮与空间整理逐步改善。"
        )
    else:
        level, label = 'neutral', '利弊兼有 · 局部待调'
        headline = f"{core_label}与外环境有优有缺，抓好重点方位收纳通风即可趋吉避害"
        good_hint = good_flags[0] if good_flags else f"{core_label}落{core_pf['name']}尚有平稳基础"
        risk_hint = risk_flags[0] if risk_flags else f"周边环境（{pf_sg['dir']}）易有细节干扰"
        conclusion = (
            f"本局阳宅/环境呈现“利弊兼有、局部待调”的状态。"
            f"有利之处在于：{good_hint}；"
            f"需改善之处在于：{risk_hint}。"
            f"整体不必过度焦虑，结合实地户型做好采光、通风与动线优化即可明显提升居住舒适度。"
        )

    grounds = [
        {
            'title': '1. 居住者（日干）与主体房屋（生门）/地基（死门）生克',
            'bullets': [
                *_global_pattern_bullet(det),
                f"{label_self}落{actor_self['name']}（{actor_self['dir']}），成「{actor_self['pair']} · {actor_self['geju']}」格。" + _describe_cs_and_harms(actor_self, '居住者'),
                f"阳宅房屋（生门）落{pf_sheng['name']}（{pf_sheng['dir']}），临{pf_sheng['god']}·{pf_sheng['star']}，成「{pf_sheng['pair']} · {pf_sheng['geju']}」格。" + core_rel_text,
                f"地基/阴宅（死门）落{pf_si['name']}（{pf_si['dir']}），临{pf_si['god']}·{pf_si['star']}，成「{pf_si['pair']} · {pf_si['geju']}」格。" + si_rel_text,
            ],
        },
        {
            'title': '2. 外部周边环境（时干）与卫生健康盲区（天芮）排查',
            'bullets': [
                f"周边外环境（时干{sg_stem}）落{pf_sg['name']}（{pf_sg['dir']}），临{pf_sg['god']}·{pf_sg['star']}·{pf_sg['gate']}，成「{pf_sg['pair']} · {pf_sg['geju']}」格。" + sg_rel_text,
                f"天芮星落{pf_rui['name']}（{pf_rui['dir']}），可对应排查家中该方位是否存在潮湿、堆杂、采光不足或设备异响等现实隐患。",
            ],
        },
    ]

    return {
        'tag': '问阴宅堪舆' if is_yin else '问阳宅环境',
        'headline': headline,
        'tendencyLabel': label,
        'tendencyLevel': level,
        'conclusion': conclusion,
        'grounds': grounds,
        'adviceIntro': '现代视角下的奇门环境分析重在排查采光、通风、噪音、动线与居住舒适度，请以现实建筑工程与宜居标准为先，切勿轻信恐吓性民俗说法。',
        'actions': [
            f"1. 重点方位实地排查：优先检查房屋「{core_pf['dir']}（{core_pf['name']}）」与「{pf_sg['dir']}（{pf_sg['name']}）」区域的光线、通风、墙体渗水、电器管线及周边噪音源。",
            f"2. 务实空间改善：针对「{pf_rui['dir']}（{pf_rui['name']}）」方位保持干燥整洁、减少杂物淤积，通过合理照明与动线整理提升整体居住体验。",
            f"3. 关键节点参考：{_timing_text(pkg, d)}涉及购房选址或装修改造，务必结合建筑安全、产权与周边规划综合评估。",
        ],
        'timingSummary': _timing_text(pkg, d),
    }


def build_verdict(chart, *, category=None, question='', pkg=None, year_life_raw=None, target_year_life_raw=None, gender=None):
    """生成前端直接展示的白话预测结果字典。无论是否有具体问项，均输出完整结论、依据与建议。"""
    self_yl = parse_year_life(year_life_raw) if year_life_raw else None
    target_yl = parse_year_life(target_year_life_raw) if target_year_life_raw else None

    if pkg is None:
        pkg = analyze(
            chart,
            category=category,
            gender=gender,
            year_life=self_yl['gz'] if self_yl else None,
        )

    if category == '婚姻':
        out = _build_marriage_verdict(chart, pkg, question, self_yl, target_yl, gender)
    elif category == '健康':
        out = _build_health_verdict(chart, pkg, question, self_yl, target_yl)
    elif category == '天气':
        out = _build_weather_verdict(chart, pkg, question)
    elif category == '走失':
        out = _build_lost_verdict(chart, pkg, question, self_yl, target_yl)
    elif category in ('风水阳宅', '风水阴宅'):
        out = _build_fengshui_verdict(chart, pkg, category, question, self_yl, target_yl)
    else:
        out = _build_general_or_domain_verdict(chart, pkg, category, question, self_yl, target_yl)

    yl_meta = {}
    if self_yl:
        p_self = real_palace_tp(chart, self_yl['gz'])
        yl_meta['self'] = {**self_yl, 'palace': PALACE_FULL.get(p_self, '')}
    if target_yl:
        p_target = real_palace_tp(chart, target_yl['gz'])
        yl_meta['target'] = {**target_yl, 'palace': PALACE_FULL.get(p_target, '')}

    out['yearLifeInfo'] = yl_meta
    out['disclaimer'] = (
        '以上内容属于传统文化与时空决策模型的分析参考，不构成绝对预测；'
        '涉及健康医疗、法律合同、财务投资和重大人生决定时，请结合现实客观信息与专业机构意见。'
    )
    return out


def build_lifetime_verdict(chart, pkg, *, stages=None, year_life='', gender=None):
    """生成终身局白话总断：覆盖本命底盘、事业财运、感情健康与大运节奏。"""
    det = pkg['detect']
    rg_stem = visible_stem(chart['rgz'])
    yg_stem = visible_stem(chart['ygz'])
    pf_rg = _palace_profile(chart, det, det['palaces']['日干'], rg_stem)
    pf_yg = _palace_profile(chart, det, det['palaces']['年干'], yg_stem)
    pf_zf = _palace_profile(chart, det, chart['zf_pal'])
    pf_zs = _palace_profile(chart, det, chart['zs'])

    kai_pal = _find_gate_palace(chart, '开门') or 6
    sheng_pal = _find_gate_palace(chart, '生门') or 8
    he_pal = next((p for p, g in chart['gods'].items() if g == '六合'), 4)
    rui_pal = _find_star_palace(chart, '天芮') or 2

    pf_kai = _palace_profile(chart, det, kai_pal)
    pf_sheng = _palace_profile(chart, det, sheng_pal)
    pf_he = _palace_profile(chart, det, he_pal)
    pf_rui = _palace_profile(chart, det, rui_pal)

    kai_code, kai_rel = _wuxing_interaction(pf_rg, f'本命日干（{rg_stem}）', pf_kai, '事业平台（开门）')
    sheng_code, sheng_rel = _wuxing_interaction(pf_rg, f'本命日干（{rg_stem}）', pf_sheng, '财富根基（生门）')
    he_code, he_rel = _wuxing_interaction(pf_rg, f'本命日干（{rg_stem}）', pf_he, '人际婚姻（六合）')
    rui_code, _ = _wuxing_interaction(pf_rg, f'本命日干（{rg_stem}）', pf_rui, '健康盲区（天芮）')

    strengths = []
    notes = []
    if pf_rg['grade'] in ('大吉', '吉') or pf_rg['gate'] in ('开门', '休门', '生门'):
        strengths.append(f"本命日干（{rg_stem}）落{pf_rg['name']}临{pf_rg['gate']}·{pf_rg['star']}，先天格局底色较正")
    if kai_code in ('B生A', '比和', '同宫') and not pf_kai['void']:
        strengths.append(f"事业开门（{pf_kai['name']}）生助或比和本命，具备借平台稳步立身的基础")
    if sheng_code in ('B生A', '比和', '同宫') and not pf_sheng['void']:
        strengths.append(f"财星生门（{pf_sheng['name']}）与本命相生比和，财富积累路径相对清晰")
    if pf_rg['pal'] == pf_zf['pal'] or _wuxing_interaction(pf_rg, '本命', pf_zf, '值符')[0] == 'B生A':
        strengths.append(f"得值符（{pf_zf['name']}）护持生助，关键节点易遇贵人或长辈提携")

    if det.get('fuyin_type'):
        notes.append(f"大局带{det['fuyin_type']}，属于厚积薄发、大器晚成型节奏，宜深耕长期赛道忌频繁折腾")
    elif det.get('fanyin_type'):
        notes.append(f"大局带{det['fanyin_type']}，人生阶段切换与跨地域变动较多，须学会在变化中保留现金与底线")
    if pf_rg['void'] or pf_rg['jixing'] or pf_rg['tomb']:
        notes.append(f"本命落{pf_rg['name']}带{'空亡' if pf_rg['void'] else ''}{'击刑' if pf_rg['jixing'] else ''}{'入墓' if pf_rg['tomb'] else ''}，早年易有自我设限或怀才未展之感，须靠后天实干破局")
    if rui_code == 'B克A' or pf_rui['pal'] == pf_rg['pal']:
        notes.append(f"天芮星落{pf_rui['name']}与本命关联紧密，中长期需重点呵护「{pf_rui['organ']}」并坚持规律体检")

    if len(strengths) >= 2 and len(notes) <= 1:
        level, label = 'good', '底盘稳健 · 顺势成长'
        headline = '先天用神呼应较顺，聚焦核心赛道易走出长期复利'
    elif len(notes) >= 2 and len(strengths) == 0:
        level, label = 'caution', '磨砺见长 · 稳扎稳打'
        headline = '盘面起伏与历练偏多，重在避险蓄力与长期深耕'
    else:
        level, label = 'neutral', '刚柔并济 · 分段发力'
        headline = '优势赛道与阶段短板并存，顺应大运节奏更易事半功倍'

    stage_hints = []
    for st in (stages or [])[:4]:
        a1, a2 = st['年龄段']
        stage_hints.append(f"{a1}–{a2}岁行{st['宫']}")

    conclusion = (
        f"本命年柱为「{year_life or chart['ygz']}」"
        f"{f'（{gender}）' if gender else ''}，日干{rg_stem}落{pf_rg['name']}（{pf_rg['dir']}），"
        f"成「{pf_rg['pair']} · {pf_rg['geju']}」格。"
        f"{'；'.join(strengths[:2]) + '。' if strengths else '盘面重在后天环境选择与专业积累。'}"
        f"{'需要长期留意的功课在于：' + '；'.join(notes[:2]) + '。' if notes else '整体行运节奏相对平顺，贵在持之以恒。'}"
        f"{'前四步大运依次为：' + ' → '.join(stage_hints) + '。' if stage_hints else ''}"
    )

    grounds = [
        {
            'title': '1. 本命日干与性格底色',
            'bullets': [
                *_global_pattern_bullet(det),
                f"本命日干（{rg_stem}）落{pf_rg['name']}，临{pf_rg['god']}·{pf_rg['star']}·{pf_rg['gate']}，成「{pf_rg['pair']} · {pf_rg['geju']}」格：{pf_rg['gejuDesc']}。"
                + _describe_cs_and_harms(pf_rg, '本命'),
                f"出生年干（{yg_stem}）落{pf_yg['name']}，值符（{chart['zhifu_star']}）落{pf_zf['name']}，值使（{chart['zhishi_gate']}）落{pf_zs['name']}。",
            ],
        },
        {
            'title': '2. 事业（开门）与财富（生门）发展脉络',
            'bullets': [
                f"事业平台看开门（落{pf_kai['name']} · {pf_kai['dir']}，临{pf_kai['star']}·{pf_kai['god']}）：{kai_rel}",
                f"财富积累看生门（落{pf_sheng['name']} · {pf_sheng['dir']}，临{pf_sheng['star']}·{pf_sheng['god']}）：{sheng_rel}",
            ],
        },
        {
            'title': '3. 人际婚姻（六合）与健康养护（天芮）',
            'bullets': [
                f"人际合作与感情纽带看六合（落{pf_he['name']}，临{pf_he['gate']}·{pf_he['star']}{'，逢空' if pf_he['void'] else ''}）：{he_rel}",
                f"日常健康养护参考天芮星落{pf_rui['name']}（传统类象多关注「{pf_rui['organ']}」），建议保持规律作息与年度体检。",
            ],
        },
    ]

    return {
        'tag': '终身命局总览',
        'headline': headline,
        'tendencyLabel': label,
        'tendencyLevel': level,
        'conclusion': conclusion,
        'grounds': grounds,
        'adviceIntro': '奇门终身局以传统符号模型梳理性格禀赋与阶段节奏，并非宿命定论；现实中的教育投入、环境选择与长期行动始终起决定作用。',
        'actions': [
            f"1. 赛道与方位参考：事业发展可重点结合「{pf_kai['dir']}（{pf_kai['name']}）」与「{pf_sheng['dir']}（{pf_sheng['name']}）」关联的行业属性与合作资源。",
            f"2. 节奏与风控意识：{'大局伏吟宜深耕一技之长，忌频繁跨行消耗' if det.get('fuyin_type') else '大局反吟宜在变动中留足安全垫，重大签约务必留痕' if det.get('fanyin_type') else '顺势阶段大胆深耕主业，遇空亡或转换期先守底盘再求进'}。",
            f"3. 长期健康养护：留意「{pf_rui['organ']}」相关负荷信号，一切健康管理以现代医学体检与专业医师建议为准。",
        ],
        'timingSummary': f"大运按每 15 岁一宫推进（{' → '.join(stage_hints) if stage_hints else '共八步大运'}）；映射到具体公历年份前需结合虚岁/周岁与个人现实阶段综合核验。",
        'disclaimer': (
            '以上内容属于传统文化与时空决策模型的分析参考，不构成宿命或绝对预测；'
            '人生发展取决于现实选择、长期学习与专业决策。'
        ),
    }

