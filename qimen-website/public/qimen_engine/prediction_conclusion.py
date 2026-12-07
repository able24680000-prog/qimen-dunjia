"""Public plain-language conclusion; no scores, source traces or inferred facts."""
import re

_WINDOW = re.compile(r'本月底前|本月内|本月|这个月|月底前|本周内|本周|这周|下周|今天|明天|后天|(?:未来)?[0-9一二三四五六七八九十两]+(?:天|周)内|\d{1,2}月\d{1,2}[日号](?:前|之前)?')
_UNSAFE = re.compile(r'买入|卖出|股票|证券|基金|期货|杠杆|押注|赌博|配资|止损|网贷|手术|用药|停药|自杀|自残|急救|报警|失踪人员|人员失踪|孩子失踪|人质|伤害|袭击|杀人|人身安全|性侵|怀孕|流产')

def question_window(question):
    hits = list(dict.fromkeys(_WINDOW.findall(question or '')))
    return hits[0] if len(hits) == 1 else ''

# Each finding names something the person can actually check, rather than dressing
# a symbol up as a real-world fact. Result labels are ordered positive/negative/mixed.
_TOPICS = {
    '旧款回收': ('回款有推进机会，但不等于已经安排付款。', '回款推进偏慢，不宜把这笔钱当成届时一定到账。', '可以继续追款，但现在看不出能否如期到账。',
                   '先确认款项卡在验收、审批还是付款排期，请对方给一个明确的到账节点。以实际到账为准。'),
    '求职签约': ('求职有推进机会，先看能否进入下一轮。', '录用或签约推进偏慢，先别把口头反馈当成定案。', '有机会继续谈，但暂时不能判断会不会录用。',
                 '问清下一轮安排和决定时间；以书面录用通知或签约为准。'),
    '职位晋升': ('晋升有推进机会，但还不能视为确定。', '近期不宜把晋升当成已定。', '晋升仍有变数，眼下不能下定论。',
                 '核对岗位是否有名额、谁能拍板，以及正式决定的日期。'),
    '感情复合': ('关系有机会重新沟通，但不等于一定复合。', '短期重新建立联系的条件偏弱。', '暂不能判断会不会复合，要看双方是否都愿意沟通。',
                 '以对方自愿、明确的回应为准；如果对方没有回应或明确拒绝，就尊重边界。'),
    '物品遗失': ('这件事还有继续核查的空间，不能据此判断具体位置。', '暂不能指望很快找回，也不能据此判断物品位置。', '目前不能断定找得回，先沿可核实的线索查。',
                 '从最后一次确认使用的地点倒查行程，联系现场失物招领；不用盘面去指认别人。'),
}
_CATEGORY_ACTION = {
    '事业官运': '先确认谁能拍板、下一步是什么，以明确回复或书面进展为准。',
    '求财': '先核对已确认的款项、条件和节点，以实际到账或可核对的记录为准。',
    '婚姻': '看双方有没有自愿、明确的回应；不要把推测当成对方的想法。',
    '考试': '以实际成绩和正式通知为准，先确认报名、考试或出分节点。',
    '出行': '先查实时交通和天气通知，留一个备用方案。',
    '走失': '先核最后一次确认的位置和时间，联系能核实的相关人员。',
    '择吉': '先比较现实安排和约束，别用盘面替代施工、交通或安全条件。',
}

def render_conclusion(package, category, question, *, manual=False):
    analysis = package.get('分析') or {}
    scope = analysis.get('scope') or package.get('问项资料') or {}
    result = analysis.get('tendency') or {}
    head = package.get('盘头') or {}
    main = scope.get('主用神')
    shen = (analysis.get('locate') or {}).get('shen') or {}
    pal = shen.get(main)
    primary = (analysis.get('review') or {}).get(pal, {})
    symbols = (analysis.get('symbols') or {}).get(main, {})
    evidence = result.get('证据') or []
    signs = {m.group(1) for row in evidence for m in re.finditer(r'[（(]([+-])\d+(?:\.\d+)?[）)]', row)}
    same_direction = len(signs) == 1
    support = [name for name in scope.get('用神', ()) if shen.get(name) is not None]
    boundary = any(isinstance(n, str) and n.startswith(('接近','距时辰边界')) for n in head.get('input_notes', ()))
    roles = scope.get('角色资料') or {}
    proxy = bool(roles.get('问者') and roles.get('所测人') and roles['问者'] != roles['所测人'])
    active_rows = [row for row in primary.get('逐干', ()) if row.get('位置') == '本干']
    constrained = bool(primary.get('落空')) or primary.get('门宫关系') in ('门迫','门制') or any(
        row.get('击刑') or row.get('墓库层次') == '入墓候选' for row in active_rows)
    clash = scope.get('主用神与日干', '').find('克') >= 0
    trend = result.get('倾向')
    topic = scope.get('问项')
    result_text = _TOPICS.get(topic)
    action = (result_text[3] if result_text else _CATEGORY_ACTION.get(category) or
              '先确定一件可核实的下一步，以实际回复、记录或现场事实为准。')
    supplied_window = (scope.get('观察期限') or '').strip()
    window = supplied_window if supplied_window != '未提供' else ''
    window_text = f'以「{window}」为观察范围，不把它当成应验日期。' if window else '时点待核，不给具体日期。'
    certainty = '当前信号有分歧'
    restricted = category in ('健康','官司','天气','风水阴宅') or topic == '人员走失' or bool(_UNSAFE.search(question))
    if restricted:
        title = '这类问题不做结果保证'
        conclusion, action = ({
            '健康': ('不根据盘面判断病情、诊断或康复。','以就医检查和专业医嘱为准。'),
            '官司': ('不根据盘面判断胜败或司法结果。','以案件材料、法定期限和专业法律意见为准。'),
            '天气': ('不根据盘面判断实况或预警。','出行或户外安排请看气象部门的最新预报。'),
        }.get(category) or ('不能用盘面替代现实证据或专业判断。','涉及财务、人身安全或重大决定，请以可靠事实和专业意见为准。'))
        certainty, window_text = '仅供传统文化学习', ''
    elif boundary or manual:
        title, certainty = '先核对起局时间，再下判断', '取盘条件待核'
        conclusion = '当前时间靠近换界。先比对临界两侧的盘，再谈成败或应期。' if boundary else '手工四柱与局式请先向原始盘面核对。核对前不给明确成败。'
        window_text = '先核盘，不定应期。'
    elif not main or not symbols or len(support) < 3 or proxy:
        title, certainty = '现在还不能定', '信息不足'
        conclusion = '这是代问，先确认谁在问、事情落在谁身上，再判断。' if proxy else '目前可确认的线索不足，先按现实进展观察，不硬断成败。'
        window_text = '此时不定应期。'
    else:
        positive = trend == '成' and not (constrained or clash)
        negative = trend == '败'
        idx = 0 if positive else 1 if negative else 2
        title = ('偏向有进展' if positive else '偏向有阻力' if negative else '有机会，但暂不能定')
        if result_text:
            conclusion = result_text[idx]
        else:
            conclusion = ('这件事有推进机会，但要看现实条件是否到位。' if positive else
                          '目前阻力偏多，不宜把结果当成已定。' if negative else
                          '目前正反线索都在，不能据此断定成败。')
        if same_direction and result.get('信心') == '高' and (positive or negative):
            certainty = '盘面信号较一致，不代表确定结果'
        elif positive or negative:
            certainty = '倾向可参考，结果仍待核'
        if analysis.get('yingqi', {}).get('应期线索') and not window:
            window_text = '有节奏线索，但未锁定观察范围，不落具体日期。'
    return {'title':title,'conclusion':conclusion,'action':action,'window':window_text,'certainty':certainty}
