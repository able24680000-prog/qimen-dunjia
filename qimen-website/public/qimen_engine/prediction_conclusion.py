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

# Curated applications of the book entries. A broad category hit alone is
# not a comparable case; never transfer a historical result or timing.
_CASE_METHODS = {
    '晴雨判断': (('25', '先分晴雨，再用水象和雨师核强弱；无本盘时辰制化，不套书例雨停时刻。'),),
    '雨停转晴': (('25', '先辨原有雨势，再另核时辰是否制水，才判断是否有转折。'),),
    '风雨判断': (('25', '借书例区分雨势与转折；它没有独立校准风力。'),),
    '旧款回收': (('15', '伤门看索款，天乙核对方，另看流程和速度；天乙未定位就不照搬原断。'),),
    '新项目盈利': (('13', '先把盈利与项目推进分开看，再合参生门与当事人，不把启动当盈利。'),),
    '代子女问学': (('11', '问者不是所测子女；以时干定所测对象，合参考试和文书信号。'),),
    '物品遗失': (('18', '先按物件性质取用。问证件或票据时兼看文书，不照抄原例地点。'),
                 ('19', '以时干合参物件线索，先分原处未动还是已经移位。')),
}
_CASE_LABELS = {
    '25':'袁炜文测天气','15':'杜新会测讨债','13':'测引进外资建商城','11':'父测子升大学',
    '18':'王建国测找发票','19':'王建国测身份证下落','12':'尚领吉测选举名次','14':'测合资办厂','27':'选最佳建筑方案',
}
_CASE_SAFE_CATEGORIES = {'求财','事业官运','婚姻','考试','走失','出行','择吉','天气','风水阳宅'}

def _case_method(package, scope, category, question):
    """Return a reviewed analogy only if the retrieval actually found it."""
    topic = scope.get('问项')
    targets = _CASE_METHODS.get(topic, ())
    if category == '天气' and _RAIN_STOP.search(question):
        targets = _CASE_METHODS['雨停转晴']
    if category == '事业官运' and re.search(r'选举名次|竞选名次|选举排名', question):
        targets = (('12', '原例是已知方位的多方比较，必须先有各自方位，不能按普通求职取象。'),)
    if category == '求财' and re.search(r'合资.{0,8}(成不成|能否|能不能)|合伙.{0,8}办厂', question):
        targets = (('14', '先看合作能否落实，再核契约文书是否有兑现条件，不能把口头共识当成立。'),)
    if category == '风水阳宅' and re.search(r'建筑方案|选址方案|布局方案', question):
        targets = (('27', '只比较已明确的方案和方位，不用书中选项代替现场测量。'),)
    if topic == '物品遗失':
        if any(token in question for token in ('身份证','证件')):
            targets = tuple(reversed(targets))
        elif not any(token in question for token in ('发票','票据')):
            targets = ()
    pack = package.get('书例参照') or {}
    rows = {str(row['编号']):row for row in pack.get('书例', []) if '编号' in row}
    if pack.get('检索状态') == '检索失败':
        return {'status':'unavailable','method':'案例库暂不可用，本盘只按技能规则判断。'}
    for identifier, method in targets:
        if identifier in rows:
            return {'status':'matched','id':identifier,'title':_CASE_LABELS[identifier],'method':method}
    return {'status':'unmatched','method':'未找到贴合本问的书例，本盘只按技能规则判断。'}

def _brief_evidence(analysis, scope, category, question, comparable):
    """Two decisive facts at most, not the complete chain or internal score."""
    loc = (analysis.get('locate') or {}).get('shen') or {}
    rev = analysis.get('review') or {}
    main = scope.get('主用神')
    pal = loc.get(main)
    row = rev.get(pal, {})
    if not main or not pal or not row:
        return ''
    name = row.get('宫','')
    if not name:
        return ''
    facts = []
    if row.get('落空'):
        facts.append(f'{main}落{name}逢空')
    if row.get('门宫关系') in ('门迫','门制'):
        facts.append(f'{main}落{name}，所在宫有{row["门宫关系"]}' if not facts else f'又见{row["门宫关系"]}')
    if not facts:
        star = main if main in row.get('星月令',{}) else next(iter(row.get('星月令',{})),None)
        grade = row.get('星月令',{}).get(star)
        facts.append(f'{main}落{name}' + (f'，同宫{star}在月令为{grade}' if grade and star and star != main else f'，月令为{grade}' if grade else ''))
    if category == '求财' and scope.get('问项') == '旧款回收':
        if loc.get('天乙') is None:
            facts = facts[:1] + ['天乙未定位，不能照书例断对方会付款']
    if category == '走失' and scope.get('问项') == '物品遗失' and loc.get('景门') and comparable and comparable.get('status') == 'matched':
        place = rev.get(loc['景门'], {}).get('宫')
        if place:
            facts = facts[:1] + [f'景门文书落{place}，作为同盘辅证，不据此指认地点或人物']
    if len(facts) == 1:
        rel = scope.get('主用神与日干') or ''
        if ('生' in rel or '克' in rel) and '宫' in rel:
            facts.append(rel)
    return '；'.join(facts[:2])+'。'

_WEATHER_RISK = re.compile(r'预警|极端天气|台风|暴雨|雷暴|洪水|洪涝|山洪|冰雹|航班能|开船|航行安全')
_RAIN_STOP = re.compile(r'雨.{0,6}(?:停|转晴)|放晴|雨止')
_WIND = re.compile(r'刮风|大风|风力|起风')

def weather_conclusion(analysis, scope, question, boundary, manual, comparable):
    """晴雨多象比看。结果是术数取象，绝非当地天气实况。"""
    action = '实际出行或户外安排，以所在地气象部门的预报为准。'
    window = (scope.get('观察期限') or '').strip()
    window_text = f'盘面按「{window}」理解，不推具体几点。' if window and window != '未提供' else '不推具体时点。'
    if boundary or manual:
        return {'title':'晴雨先待核','conclusion':'起局条件还需核对，先不把这一盘定成晴或雨。',
                'action':action,'window':'先核盘，不定时点。','certainty':'起局条件待核'}
    shen = (analysis.get('locate') or {}).get('shen') or {}
    review = analysis.get('review') or {}
    def strength(star):
        palace = review.get(shen.get(star), {})
        grade = palace.get('星月令', {}).get(star)
        if grade not in ('旺','相','休','囚','废','死'):
            return None
        weight = 2 if grade == '旺' else 1 if grade == '相' else 0
        return max(0, weight - 1) if palace.get('落空') else weight
    sun, rain, cloud = map(strength, ('天英','天蓬','天柱'))
    stop = scope.get('问项') == '雨停转晴' or bool(_RAIN_STOP.search(question))
    wind = scope.get('问项') == '风雨判断' or bool(_WIND.search(question))
    if stop:
        if sun is not None and rain is not None and sun >= 1 and rain == 0:
            title, conclusion = '偏向转晴', '盘面更偏雨势减弱，有转晴倾向，但不定停雨时刻。'
        elif rain is not None and rain >= 1 and sun == 0:
            title, conclusion = '雨势未见明显转弱', '盘面有雨意，暂不判断很快停雨。'
        else:
            title, conclusion = '停雨时点不明', '这一盘没给出足够一致的转晴线索。'
    elif wind:
        strength_wind = strength('天辅')
        title, conclusion = ('盘面风象较明显', '取象上偏有风，但不据此判断风速、风级或持续时长。') if strength_wind and strength_wind > 0 else ('风势未能判清', '盘面未给出足够一致的风象，不能据此定风力。')
    elif sun is None or rain is None:
        title, conclusion = '晴雨暂不明', '能相互核对的晴雨线索不足，这一盘不硬断。'
    elif sun >= 1 and sun > rain and (cloud or 0) < 2:
        title, conclusion = '盘面偏晴', '晴象强于雨象，按这盘偏向晴或有放晴间隙，不断全天无雨。'
    elif rain >= 1 and rain > sun:
        water_row = review.get(shen.get('壬'), {})
        rain_teacher = review.get(shen.get('天柱'), {})
        limited = water_row.get('落空') or strength('天柱') == 0 or rain_teacher.get('门宫关系') in ('门迫','门制')
        title = '盘面偏阴，带雨意'
        conclusion = ('阴云的取象比晴象明显，有雨意，但不按大雨或持续下雨断。' if limited else
                      '雨象比晴象明显，按盘偏向阴天或有雨，不断雨量和具体时刻。')
    elif sun == rain == 0 and cloud and cloud > 0:
        title, conclusion = '偏阴，雨意不明', '阴象较明显，但降雨线索不足，不能据此定有雨。'
    else:
        title, conclusion = '晴雨暂不明', '晴雨信号没有拉开，暂不判一边。'
    if wind:
        focus = ('天辅','天英')
    elif stop:
        focus = ('天蓬','天柱','天英')
    else:
        focus = ('天英','天蓬','天柱')
    placements = []
    for name in focus:
        house = review.get(shen.get(name), {})
        if house.get('宫') and house.get('星月令', {}).get(name):
            placements.append(f'{name}落{house["宫"]}，月令{house["星月令"][name]}')
    water = review.get(shen.get('壬'), {})
    if not wind and water.get('落空') and water.get('宫'):
        placements.append(f'壬落{water["宫"]}逢空')
    analysis_line = ('；'.join(placements[:4])+'。') if placements else ''
    return {'title':title,'conclusion':conclusion,'action':action,'window':window_text,'certainty':'奇门天气取象，非气象预报',
            'analysisBrief':analysis_line,'caseReference':comparable}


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
    weather_risk = category == '天气' and bool(_WEATHER_RISK.search(question))
    restricted = category in ('健康','官司','风水阴宅') or weather_risk or topic == '人员走失' or bool(_UNSAFE.search(question))
    comparable = _case_method(package, scope, category, question) if category in _CASE_SAFE_CATEGORIES and not restricted else None
    if category == '天气' and not restricted:
        return weather_conclusion(analysis, scope, question, boundary, manual, comparable)
    if restricted:
        title = '暴雨等极端天气请看官方预警' if weather_risk else '这类问题不做结果保证'
        conclusion, action = ({
            '健康': ('不根据盘面判断病情、诊断或康复。','以就医检查和专业医嘱为准。'),
            '官司': ('不根据盘面判断胜败或司法结果。','以案件材料、法定期限和专业法律意见为准。'),
            '天气': ('预警、极端天气和出行安全不能用盘面判断。','请查看所在地气象台的最新预警与官方出行信息。'),
        }.get(category) or ('不能用盘面替代现实证据或专业判断。','涉及财务、人身安全或重大决定，请以可靠事实和专业意见为准。'))
        certainty, window_text = '不作专业判断', ''
    elif boundary or manual:
        title, certainty = '先核对起局时间，再下判断', '取盘条件待核'
        conclusion = '当前时间靠近换界。先比对临界两侧的盘，再谈成败或应期。' if boundary else '手工四柱与局式请先向原始盘面核对。核对前不给明确成败。'
        window_text = '先核盘，不定应期。'
    elif not main or not symbols or len(support) < 3 or proxy:
        title, certainty = '现在还不能定', '信息不足'
        conclusion = '这是代问，先确认谁在问、事情落在谁身上，再判断。' if proxy else '目前可确认的线索不足，先按现实进展观察，不硬断成败。'
        window_text = '此时不定应期。'
    else:
        peer_unverified = topic == '旧款回收' and comparable and comparable.get('status') == 'matched' and shen.get('天乙') is None
        positive = trend == '成' and not (constrained or clash or peer_unverified)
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
    out = {'title':title,'conclusion':conclusion,'action':action,'window':window_text,'certainty':certainty}
    if not restricted and not boundary and not manual:
        out['caseReference'] = comparable
        out['analysisBrief'] = _brief_evidence(analysis, scope, category, question, comparable)
    return out
