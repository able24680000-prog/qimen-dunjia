import { useEffect, useState } from 'react'
import CalendarBoundaryNotice from './CalendarBoundaryNotice'
import { calendarBoundaryNotes } from '../lib/calendarBoundary'
import { runQimen } from '../lib/browserEngine'
import { CASEBOOK_CHANGED, CASEBOOK_KEY, readCasebook, writeCasebook, clearCasebook, appendCasebookRecord } from '../lib/casebookStorage'

const card = 'rounded-xl border border-[var(--qm-border)] bg-[var(--qm-surface)] p-5'
const input = 'w-full rounded border border-[var(--qm-border)] bg-[var(--qm-bg)] px-3 py-2 text-[var(--qm-ink)]'
const button = 'rounded border border-[var(--qm-border)] px-3 py-2 text-sm text-[var(--qm-ink)]'
const names = { 1:'坎1',2:'坤2',3:'震3',4:'巽4',5:'中5',6:'乾6',7:'兑7',8:'艮8',9:'离9' }
const categoryList = ['事业官运','求财','婚姻','健康','官司','考试','出行','走失','择吉','天气','风水阳宅','风水阴宅']
const disclaimer = '以上内容属于传统文化与时空决策模型的分析参考，不构成绝对预测；涉及健康、法律、投资和重大人生决定时，请结合现实信息与专业意见。'
function PlaceOptions({ form, update }) { return <details className="border-t border-[var(--qm-border-soft)] pt-3"><summary className="cursor-pointer text-sm">真太阳时、定局法、子时与手工局式</summary><div className="mt-3 grid gap-3"><label className="flex gap-2 text-sm"><input type="checkbox" name="trueSolar" checked={form.trueSolar} onChange={update} />使用真太阳时</label>{form.trueSolar && <label className="text-sm">所在地经度（东经为正）<input required type="number" step="any" min="-180" max="180" name="longitude" className={input} value={form.longitude} onChange={update} /></label>}<label className="text-sm">定局方法<select name="juMethod" className={input} value={form.juMethod} onChange={update}><option value="chaibu">拆补法（默认 · 交节换局）</option><option value="zhirun">置闰法（超神≥9天于芒种/大雪置闰）</option></select></label><label className="text-sm">子时换日<select name="ziMode" className={input} value={form.ziMode} onChange={update}><option value="change">23点换日</option><option value="keep">0点换日</option></select></label><label className="text-sm">手工局式（可选，如阴遁二局）<input className={input} name="manualJu" value={form.manualJu} onChange={update} /></label></div></details> }
function TranscriptEditor({ data, setData }) {
  const updateHeader = (key,value) => setData((previous) => ({ ...previous, 盘头:{ ...previous.盘头, [key]:value } }))
  const updateCell = (palace,key,value) => setData((previous) => ({ ...previous, 九宫:{ ...previous.九宫, [palace]:{ ...previous.九宫[palace], [key]:value } } }))
  return <div className="grid gap-3"><p className="text-xs leading-6 text-[var(--qm-muted)]">请先人工核对图片并填写可辨内容；留空表示未知，字段有差异或未填全时不自动作为已核实盘面。</p><label className="text-sm">四柱（以空格分隔）<input className={input} value={data.盘头.四柱 || ''} onChange={e => updateHeader('四柱',e.target.value)} placeholder="丙午 甲午 丁卯 丙午" /></label>{[['局式','阴遁九局'],['旬首','甲寅'],['旬空地支','子丑'],['值符','天禽 坤2'],['值使','死门 震3']].map(([key,hint])=><label key={key} className="text-sm">{key}<input className={input} value={data.盘头[key] || ''} onChange={e => updateHeader(key,e.target.value)} placeholder={hint} /></label>)}<div className="grid gap-2 sm:grid-cols-2">{Object.entries(names).map(([,name])=><details key={name} className="rounded border border-[var(--qm-border-soft)] p-3"><summary className="cursor-pointer font-semibold">{name}</summary><div className="mt-2 grid gap-2">{['天盘','地盘','星','门','神'].map(key=><label key={key} className="text-xs">{key}<input className={input} value={data.九宫[name]?.[key] || ''} onChange={e=>updateCell(name,key,e.target.value)} placeholder="留空为未知；∅表示明确为空" /></label>)}{['空','马'].map(key=><label key={key} className="text-xs">{key}<select className={input} value={data.九宫[name]?.[key] || ''} onChange={e=>updateCell(name,key,e.target.value)}><option value="">未知</option><option value="yes">是</option><option value="no">否</option></select></label>)}</div></details>)}</div></div>
}
function encodeTranscript(data) {
  const headers={}; const listHeaders=['四柱','值符','值使']
  for (const [key,value] of Object.entries(data.盘头)) if(value.trim()) headers[key] = key === '旬空地支' ? [...value.trim().replace(/[,，\s]/g,'')] : listHeaders.includes(key) ? value.trim().split(/[\s,，、]+/) : value.trim()
  const cells={}
  for (const [name,fields] of Object.entries(data.九宫)) { const row={}; for(const [key,value] of Object.entries(fields)) { if (!value.trim()) continue; row[key] = value.trim() === '∅' ? (['天盘','地盘'].includes(key) ? [] : '') : ['空','马'].includes(key) ? value === 'yes' : ['天盘','地盘'].includes(key) ? value.trim().split(/[\s,，、]+/) : value.trim() } if(Object.keys(row).length) cells[name]=row }
  return {'盘头':headers,'九宫':cells}
}
function readRecords(){ try {return readCasebook()} catch {return []} }
function Casebook(){
  const [records,setRecords]=useState(readRecords); const [form,setForm]=useState({kind:'事前判断',source:'',chart:'',question:'',prediction:'',observation:'',window:'',invalid:'',note:'',date:'',status:'结果未知'})
  useEffect(()=>{
    const refresh=()=>setRecords(readRecords())
    const onStorage=e=>{if (e.key===CASEBOOK_KEY || e.key===null) refresh()}
    window.addEventListener(CASEBOOK_CHANGED,refresh)
    window.addEventListener('storage',onStorage)
    return ()=>{window.removeEventListener(CASEBOOK_CHANGED,refresh);window.removeEventListener('storage',onStorage)}
  },[])
  const change=e=>setForm(p=>({...p,[e.target.name]:e.target.value}))
  const save=e=>{e.preventDefault();if(!form.source.trim() || !form.chart.trim() || (form.kind === '事前判断' && (!form.question.trim() || !form.prediction.trim() || !form.observation.trim() || !form.window.trim() || !form.invalid.trim()))) return;try {appendCasebookRecord({id:crypto.randomUUID(),...form,createdAt:new Date().toISOString()})}catch{alert('保存失败，请检查浏览器存储空间。')}}
  const feedback=(id,record)=>{if(!form.note.trim() || !form.date) {alert('请先填写反馈事实和观察日期。');return};try {const next=readCasebook().map(item=>item.id===id?{...item,feedback:[...(item.feedback || []),{date:form.date,note:form.note,status:record.kind === '事前判断' ? form.status : '无从评价'}]}:item);writeCasebook(next)}catch{alert('写入反馈失败。')}}
  const removeOne=(id)=>{if(!window.confirm('确定删除这条复盘记录吗？')) return;try{writeCasebook(readCasebook().filter(item=>item.id!==id))}catch{alert('删除失败，请检查存储权限。')}}
  const clear=()=>{if(!window.confirm('确定清空新版复盘？不会影响旧版记录。建议先导出备份。')) return;try{clearCasebook()}catch{alert('清空失败，请检查存储权限。')}}
  const exportRecords=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(records,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='shijia-casebook.json';a.click();URL.revokeObjectURL(url)}
  return <div className={card}><div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="font-semibold">本地案例复盘</h2><p className="mt-1 text-xs leading-6 text-[var(--qm-muted)]">记录仅保存在当前浏览器，不上传、不跨设备同步；事前判断保留原断结论、观察窗口和事后反馈。</p></div><div className="flex flex-wrap gap-2"><button type="button" onClick={exportRecords} disabled={!records.length} className={`${button} disabled:opacity-50`}>导出全部记录</button><button type="button" onClick={clear} disabled={!records.length} className={`${button} disabled:opacity-50`}>清空新版复盘</button></div></div>
    <div className="mt-4 space-y-3">
      {!records.length && <p className="rounded border border-[var(--qm-border-soft)] bg-[var(--qm-surface-2)] p-4 text-xs text-[var(--qm-muted)]">暂无已保存记录。你可以在「在线排盘」页点击「存入本地复盘册」，或在下方手工录入复盘记录。</p>}
      {records.map(record=><div key={record.id} className="rounded border border-[var(--qm-border-soft)] bg-[var(--qm-bg)]/60 p-4 text-sm">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <b className="text-[var(--qm-primary)]">{record.kind} · {record.question || record.source}</b>
            <p className="mt-0.5 text-xs text-[var(--qm-muted)]">{record.chart}{record.createdAt ? ` ｜ 记录于 ${record.createdAt.slice(0, 16).replace('T', ' ')}` : ''}</p>
          </div>
          <button type="button" onClick={()=>removeOne(record.id)} className="rounded border border-[var(--qm-border-soft)] px-2.5 py-1 text-xs text-[var(--qm-muted)] hover:border-[var(--qm-primary)] hover:text-[var(--qm-primary)]">删除</button>
        </div>
        {record.prediction && <details open className="mt-2.5 rounded border border-[var(--qm-border-soft)] bg-[var(--qm-surface)] px-3 py-2 text-xs leading-6"><summary className="cursor-pointer font-semibold text-[var(--qm-primary)]">原断结论与建议</summary><pre className="mt-1.5 whitespace-pre-wrap break-words font-sans text-[var(--qm-ink)]">{record.prediction}</pre></details>}
        {(record.window || record.observation) && <p className="mt-2 text-xs text-[var(--qm-ink-soft)]">{record.window ? `观察窗口：${record.window}` : ''}{record.window && record.observation ? ' ｜ ' : ''}{record.observation ? `核验标准：${record.observation}` : ''}</p>}
        <CalendarBoundaryNotice notes={Array.isArray(record.boundaryNotes) ? record.boundaryNotes : []}/>
        {record.feedback?.map((f,i)=><p key={i} className="mt-1.5 text-xs text-[var(--qm-secondary)]">复盘反馈：{f.date} · {f.status} · {f.note}</p>)}
        <button type="button" onClick={()=>feedback(record.id,record)} className={`${button} mt-2.5 text-xs`}>追加事后反馈</button>
      </div>)}
    </div>
    <div className="mt-5 border-t border-[var(--qm-border-soft)] pt-4">
      <p className="text-sm font-medium">事后反馈填写区（先填写下方日期与事实，再点上方对应记录的「追加事后反馈」）</p>
      <div className="mt-2 grid gap-2 sm:grid-cols-3">
        <input className={input} type="date" name="date" value={form.date} onChange={change}/>
        <input className={input} name="note" value={form.note} onChange={change} placeholder="观察到的现实事实"/>
        <select className={input} name="status" value={form.status} onChange={change}>{['结果未知','命中','部分符合','未命中','无从评价'].map(x=><option key={x}>{x}</option>)}</select>
      </div>
    </div>
    <details className="mt-5 border-t border-[var(--qm-border-soft)] pt-4">
      <summary className="cursor-pointer text-sm font-medium text-[var(--qm-primary)]">手工录入一条新复盘记录</summary>
      <form className="mt-3 grid gap-2" onSubmit={save}><label className="text-sm">记录类别<select className={input} name="kind" value={form.kind} onChange={change}><option>事前判断</option><option>核盘样本</option><option>事后转录</option></select></label>{[['source','来源'],['chart','盘面摘要'],...(form.kind==='事前判断'?[['question','问题'],['prediction','事前原断'],['observation','可观察结果'],['window','观察窗口'],['invalid','失效条件']]:[])].map(([name,label])=><label className="text-sm" key={name}>{label}<input required className={input} name={name} value={form[name]} onChange={change} /></label>)}<button className={button}>保存新记录</button></form>
    </details>
  </div>
}
function LifetimeVerdictCard({ verdict, titlePrefix = '' }) {
  if (!verdict) return null
  const toneCls =
    verdict.tendencyLevel === 'good'
      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
      : verdict.tendencyLevel === 'caution'
        ? 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300'
        : 'border-[var(--qm-border)] bg-[var(--qm-surface-2)] text-[var(--qm-ink-soft)]'
  return (
    <div className="mt-4 rounded-lg border border-[var(--qm-border)] bg-[var(--qm-bg)]/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-semibold text-[var(--qm-primary)]">
          {titlePrefix}{verdict.tag || '终身命局总览'}
        </div>
        {verdict.tendencyLabel && (
          <span className={`rounded border px-2 py-0.5 text-xs font-medium ${toneCls}`}>
            {verdict.tendencyLabel}
          </span>
        )}
      </div>
      {verdict.headline && <p className="mt-1.5 font-medium text-[var(--qm-ink)]">{verdict.headline}</p>}
      {verdict.conclusion && <p className="mt-2 text-xs leading-6 text-[var(--qm-ink-soft)]">{verdict.conclusion}</p>}
      {Array.isArray(verdict.grounds) && verdict.grounds.length > 0 && (
        <div className="mt-3 space-y-2 border-t border-[var(--qm-border-soft)] pt-3">
          {verdict.grounds.map((g, idx) => (
            <div key={idx} className="text-xs leading-6">
              <div className="font-semibold text-[var(--qm-ink)]">{g.title}</div>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[var(--qm-ink-soft)]">
                {(g.bullets || []).map((b, bi) => (
                  <li key={bi}>{b}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
      {Array.isArray(verdict.actions) && verdict.actions.length > 0 && (
        <div className="mt-3 rounded border border-[var(--qm-border-soft)] bg-[var(--qm-surface)] p-3 text-xs leading-6">
          <div className="font-semibold text-[var(--qm-primary)]">参考建议</div>
          <div className="mt-1 space-y-1 text-[var(--qm-ink-soft)]">
            {verdict.actions.map((a, ai) => (
              <p key={ai}>{a}</p>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default function AdvancedShijia({mode,initialTime}) {
  const [form,setForm]=useState({time:initialTime,birth:'',category:'求财',technique:'',symbols:'',focus:'',order:'九宫数序',compareOrder:false,gender:'',trueSolar:false,longitude:'',ziMode:'change',juMethod:'chaibu',manualJu:'',sourcePalace:'4',targetPalaces:['1','6']})
  const [transcript,setTranscript]=useState({'盘头':{},'九宫':{}}); const [result,setResult]=useState(null);const [error,setError]=useState('');const [loading,setLoading]=useState(false)
  if (mode === 'casebook') return <Casebook />
  const update=e=>setForm(p=>({...p,[e.target.name]:e.target.type==='checkbox'?e.target.checked:e.target.value}))
  const submit=async e=>{e.preventDefault();setError('');setResult(null);setLoading(true);try{const body={...form,mode,time:form.time.replace('T',' '),birth:form.birth.replace('T',' '),longitude:form.trueSolar && form.longitude!==''?Number(form.longitude):null,symbols:form.symbols.split(/[\s,，、]+/).filter(Boolean),sourcePalace:Number(form.sourcePalace),targetPalaces:form.targetPalaces.map(Number),transcription:encodeTranscript(transcript)};const d=await runQimen(body);setResult(d)}catch(err){setError(err.message || '无法连接分析服务。')}finally{setLoading(false)}}
  const chartSummary=c=>`${c.god || '—'} · ${c.star==='芮禽'?'天芮、天禽':c.star || '—'} · ${c.gate || '—'} · 天盘${c.heaven.join('、') || '—'} / 地盘${c.earth.join('、') || '—'}`
  return <div className="grid items-start gap-5 lg:grid-cols-2"><form className={`${card} grid gap-3`} onSubmit={submit}>
    {mode==='lifetime' && <><h2 className="font-semibold">终身局与阶段</h2><p className="text-xs leading-6 text-[var(--qm-muted)]">输入北京时间；仅知日期时可不填时辰，系统会暂停时柱和分期。大运仅采用所选宫序，年龄段并非自动对应公历年份；候选盘与完整判断仍需人工复核。</p><label className="text-sm">出生时间<input className={input} type="datetime-local" name="birth" value={form.birth} onChange={update} /></label><label className="text-sm">仅知出生日期<input className={input} type="date" value={form.birth.length===10?form.birth:''} onChange={e=>setForm(p=>({...p,birth:e.target.value}))} /></label><label className="text-sm">宫序<select className={input} name="order" value={form.order} onChange={update}><option>九宫数序</option><option>地理顺时针</option></select></label><label className="flex gap-2 text-sm"><input type="checkbox" name="compareOrder" checked={form.compareOrder} onChange={update}/>比较另一宫序</label><label className="text-sm">专项分析（可选）<select className={input} name="focus" value={form.focus} onChange={update}><option value="">不选择</option>{['事业官运','求财','婚姻','健康'].map(x=><option key={x}>{x}</option>)}</select></label><label className="text-sm">性别（可选）<select className={input} name="gender" value={form.gender} onChange={update}><option value="">未提供</option><option>男</option><option>女</option></select></label></>}
    {mode==='review' && <><h2 className="font-semibold">截图转录核盘</h2><p className="text-xs leading-6">请人工转录看得清的字段。核对结果只比较填过的项目，不等同于截图鉴定。</p><label className="text-sm">起局时间（北京时间）<input required className={input} type="datetime-local" name="time" value={form.time} onChange={update}/></label><TranscriptEditor data={transcript} setData={setTranscript}/></>}
    {mode==='cases' && <><h2 className="font-semibold">原著案例检索</h2><p className="text-xs leading-6 text-[var(--qm-muted)]">检索结果为书例摘要，仅参考取用神与断法；不把历史结局套用于当前问题。</p><label className="text-sm">事项类别<select className={input} name="category" value={form.category} onChange={update}>{categoryList.map(x=><option key={x}>{x}</option>)}</select></label><label className="text-sm">断法标签（可选，如空亡）<input className={input} name="technique" value={form.technique} onChange={update}/></label><label className="text-sm">用神或手法（空格分隔）<input className={input} name="symbols" value={form.symbols} onChange={update}/></label></>}
    {mode==='compare' && <><h2 className="font-semibold">转宫条件比较</h2><p className="text-xs leading-6 text-[var(--qm-muted)]">先确定用神原宫，并将时间、方位、人物或事项性质对应到目标宫。系统并列星门神干，取象、生克和结论由分析者复核。</p><label className="text-sm">起局时间（北京时间）<input required className={input} type="datetime-local" name="time" value={form.time} onChange={update}/></label><label className="text-sm">用神原宫<select className={input} name="sourcePalace" value={form.sourcePalace} onChange={update}>{Object.entries(names).filter(([x])=>x!=='5').map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label><fieldset><legend className="text-sm">目标宫（可多选）</legend><div className="mt-2 flex flex-wrap gap-3">{Object.entries(names).filter(([x])=>x!=='5').map(([id,name])=><label key={id} className="text-sm"><input type="checkbox" checked={form.targetPalaces.includes(id)} onChange={e=>setForm(p=>({...p,targetPalaces:e.target.checked?[...p.targetPalaces,id]:p.targetPalaces.filter(x=>x!==id)}))}/> {name}</label>)}</div></fieldset></>}
    {mode!=='cases' && <PlaceOptions form={form} update={update}/>}<button className="rounded bg-[var(--qm-primary)] px-4 py-3 font-semibold text-[var(--qm-surface)]" disabled={loading}>{loading?'处理中…':mode==='cases'?'检索案例':mode==='review'?'核对盘面':mode==='compare'?'并列比较':'生成候选命局'}</button>{error && <p role="alert" className="text-sm text-red-500">{error}</p>}
  </form><div className={`${card} text-sm leading-7`}>{!result && <p>填写信息后查看结果。资料在当前浏览器内计算，不会提交给分析服务器。请仅填写必要资料。</p>}
    <CalendarBoundaryNotice notes={calendarBoundaryNotes(result?.header)}/>
    {result?.mode==='review' && <><h2 className="font-semibold">核对状态：{result.review.状态}</h2><p>一致 {result.review.一致.length} 项；待核 {result.review.未读或未提供.length} 项；差异 {result.review.差异.length} 项。</p>{result.review.差异.map((row,i)=><p key={i}>{row.位置}/{row.字段}：转录 {JSON.stringify(row.截图)}；引擎 {JSON.stringify(row.引擎)}</p>)}<details><summary>查看待核字段</summary><p>{result.review.未读或未提供.join('、')}</p></details></>}
    {result?.mode==='cases' && <><h2 className="font-semibold">{result.status}</h2><p>{result.basis}</p>{result.items.map(item=><div key={item.id} className="mt-3 border-t border-[var(--qm-border-soft)] pt-3"><b>{item.id} · {item.title}</b><p>{item.point}</p><p className="text-xs">{item.basis} {item.note}</p></div>)}</>}
    {result?.mode==='compare' && <><h2 className="font-semibold">{result.header.ganzhi} · {result.header.ju_name}</h2><p>用神原宫 {names[result.source.palace]}：{chartSummary(result.source)}</p>{result.targets.map(cell=><div key={cell.palace} className="mt-3 border-t border-[var(--qm-border-soft)] pt-3"><b>目标 {names[cell.palace]}</b><p>{chartSummary(cell)}</p></div>)}<p className="mt-3">{result.note}</p></>}
    {result?.mode==='lifetime' && typeof result.status==='object' && <><h2 className="font-semibold">{result.status.状态}</h2><p>{result.status.待核.join('；')}</p></>}
    {result?.mode==='lifetime' && typeof result.status==='string' && <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold text-[var(--qm-primary)]">{result.status} · 年命 {result.yearLife}</h2>
        <span className="rounded border border-[var(--qm-border-soft)] bg-[var(--qm-surface-2)] px-2 py-0.5 text-xs text-[var(--qm-muted)]">{result.header.体系 || '时家阳盘转盘拆补'}</span>
      </div>
      <p className="mt-1 text-xs text-[var(--qm-ink-soft)]">{result.header.ganzhi} · {result.header.ju_name} ｜ {result.timeConvention}</p>
      <p className="text-xs text-[var(--qm-muted)]">{result.order} · {result.ageNote}</p>
      <LifetimeVerdictCard verdict={result.verdict} />
      {result.focusVerdict && <LifetimeVerdictCard verdict={result.focusVerdict} titlePrefix={`专项 · ${result.focus}｜`} />}
      <div className="mt-4">
        <div className="mb-1.5 text-xs font-semibold text-[var(--qm-primary)]">八步大运阶段（{result.order}）</div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {result.stages.map((item, idx)=><div key={item.年龄段[0]} className={`rounded border p-2 text-xs ${idx===0?'border-[var(--qm-primary)] bg-[var(--qm-accent-bg)] font-medium':'border-[var(--qm-border-soft)] bg-[var(--qm-bg)]/50'}`}>
            <div className="text-[var(--qm-muted)]">{item.年龄段.join('—')}岁</div>
            <div className="mt-0.5 font-semibold text-[var(--qm-ink)]">{item.宫}{idx===0?'（起运）':''}</div>
          </div>)}
        </div>
      </div>
      <div className="mt-4">
        <div className="mb-1.5 text-xs font-semibold text-[var(--qm-primary)]">终身九宫命盘</div>
        <div className="grid grid-cols-3 gap-1">{result.cells.map(cell=><div key={cell.palace} className="min-h-24 rounded border border-[var(--qm-border-soft)] bg-[var(--qm-bg)]/40 p-2 text-xs leading-5"><b>{names[cell.palace]} {cell.void ? "空" : ""}{cell.horse ? " 马" : ""}</b><div>{cell.god || "—"}</div><div>{cell.star === "芮禽" ? "天芮、天禽" : cell.star || "—"}</div><div>{cell.gate || "—"} {cell.heaven.join("、")}</div><div className="text-[var(--qm-muted)]">地盘 {cell.earth.join("、") || "—"}</div></div>)}</div>
      </div>
      {result.orderComparison && <details className="mt-3"><summary className="cursor-pointer text-xs font-medium text-[var(--qm-primary)]">查看宫序比较（{result.orderComparison.差异阶段.length} 处差异）</summary><div className="mt-1 space-y-1 text-xs">{result.orderComparison.差异阶段.map((x,i)=><p key={i}>{x.年龄段.join('—')}岁：{x.默认宫} / {x.备选宫}</p>)}</div></details>}
      <details className="mt-3"><summary className="cursor-pointer text-xs font-medium text-[var(--qm-muted)]">展开 v2.6 原始命局分析数据包</summary><pre className="mt-1 whitespace-pre-wrap break-words font-sans text-xs">{result.report}</pre></details>
      {result.focusReport && <details className="mt-2"><summary className="cursor-pointer text-xs font-medium text-[var(--qm-muted)]">展开 {result.focus} 原始专项数据包</summary><pre className="mt-1 whitespace-pre-wrap break-words font-sans text-xs">{result.focusReport}</pre></details>}
      <p className="mt-4 text-xs text-[var(--qm-muted)]">{disclaimer}</p>
    </>}
  </div></div>
}
