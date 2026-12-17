import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { NavLink, Routes, Route, useLocation } from 'react-router-dom'
import {
  Activity, Archive, ArrowDownToLine, ArrowUpRight, BarChart3, Bell, BookOpen,
  ChevronDown, ClipboardList, Clock3, Command, Database, File, FileSearch,
  FileText, Fingerprint, FolderSearch, Gauge, HardDrive, LayoutDashboard,
  ListFilter, LockKeyhole, Menu, Plus, Search, Shield, ShieldCheck, Siren,
  Upload, X, CheckCircle2, AlertTriangle, Hash, Network, ScrollText, Eye
} from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, BarChart, Bar } from 'recharts'
import { api } from './api'

type Any = Record<string, any>
const nav = [
  { label:'Overview', path:'/', icon:LayoutDashboard },
  { label:'Investigations', path:'/investigations', icon:FolderSearch },
  { label:'Evidence vault', path:'/evidence', icon:Archive },
  { label:'File analysis', path:'/analysis', icon:FileSearch },
  { label:'Timeline', path:'/timeline', icon:Clock3 },
  { label:'Log investigation', path:'/logs', icon:ScrollText },
  { label:'Chain of custody', path:'/custody', icon:Fingerprint },
  { label:'Reports', path:'/reports', icon:FileText },
]
const fmt = (v?:string) => v ? new Date(v).toLocaleString() : '—'
const bytes = (n:number) => n < 1024 ? `${n} B` : n < 1048576 ? `${(n/1024).toFixed(1)} KB` : `${(n/1048576).toFixed(2)} MB`
function Shell({children}:{children:ReactNode}) {
  const [mobile,setMobile] = useState(false)
  const [health,setHealth] = useState('checking')
  const location = useLocation()
  useEffect(()=>{api.health().then(()=>setHealth('online')).catch(()=>setHealth('offline'))},[location.pathname])
  return <div className="app-shell">
    <aside className={`sidebar ${mobile?'open':''}`}>
      <div className="brand"><div className="brand-mark"><Fingerprint size={22}/></div><div><b>PHANTOMTRACE</b><small>FORENSIC INTELLIGENCE</small></div><button className="mobile-close" onClick={()=>setMobile(false)}><X size={17}/></button></div>
      <div className="workspace-label">WORKSPACE <span>LOCAL LAB</span></div>
      <nav>{nav.map(n=><NavLink key={n.path} to={n.path} end={n.path==='/'} onClick={()=>setMobile(false)} className={({isActive})=>`nav-item ${isActive?'active':''}`}><n.icon size={17}/><span>{n.label}</span>{n.path==='/evidence'&&<i className="nav-dot"/>}</NavLink>)}</nav>
      <div className="sidebar-bottom"><div className="secure-card"><div className="secure-icon"><ShieldCheck size={16}/></div><div><b>Local environment</b><small>Evidence stays on this machine</small></div><span className="green-dot"/></div><div className="analyst"><div className="avatar">FA</div><div><b>Forensic Analyst</b><small>Investigation workspace</small></div><ChevronDown size={15}/></div></div>
    </aside>
    {mobile&&<div className="scrim" onClick={()=>setMobile(false)}/>}
    <main className="main-area">
      <header className="topbar"><button className="mobile-menu" onClick={()=>setMobile(true)}><Menu/></button><div className="breadcrumb"><span>Workspace</span><b>/</b><strong>{nav.find(n=>n.path===location.pathname)?.label || 'Overview'}</strong></div><div className="top-actions"><div className={`api-status ${health}`}><i/>{health==='online'?'API CONNECTED':health==='offline'?'API OFFLINE':'CONNECTING'}</div><button className="icon-button" title="Notifications"><Bell size={17}/></button><div className="top-avatar">FA</div></div></header>
      <div className="page-wrap">{children}</div>
      <footer className="footer"><span>PHANTOMTRACE <b>v1.0.0</b></span><span><LockKeyhole size={12}/> LOCAL-FIRST FORENSIC WORKSPACE</span><span>HANDLE EVIDENCE WITH CARE</span></footer>
    </main>
  </div>
}
function PageTitle({eyebrow,title,sub,action}:{eyebrow:string,title:string,sub:string,action?:ReactNode}) { return <div className="page-title"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{sub}</p></div>{action}</div> }
function Card({children,className=''}:{children:ReactNode,className?:string}) { return <section className={`card ${className}`}>{children}</section> }
function Empty({title,sub}:{title:string,sub:string}) { return <div className="empty"><div className="empty-icon"><Database size={22}/></div><b>{title}</b><span>{sub}</span></div> }
function Toast({message,onClose}:{message:string,onClose:()=>void}) { useEffect(()=>{const t=setTimeout(onClose,4200);return()=>clearTimeout(t)},[message]); return <div className="toast"><CheckCircle2 size={17}/>{message}<button onClick={onClose}><X size={14}/></button></div> }
function useToast(){const [toast,setToast]=useState('');return {toast,show:setToast,clear:()=>setToast('')}}

function Dashboard(){
 const [data,setData]=useState<Any|null>(null),[err,setErr]=useState('')
 const load=()=>api.dashboard().then(setData).catch(e=>setErr(e.message))
 useEffect(()=>{load()},[])
 const stats=data?.stats||{active_cases:0,total_evidence:0,timeline_events:0,log_sources:0}
 const chartData=useMemo(()=>Array.from({length:7},(_,i)=>({day:['MON','TUE','WED','THU','FRI','SAT','SUN'][i],events:Math.max(0,(data?.recent_events||[]).filter((e:Any)=>new Date(e.timestamp).getDay()===(i+1)%7).length)})),[data])
 return <><PageTitle eyebrow="FORENSIC OPERATIONS / OVERVIEW" title="Investigation overview" sub="A consolidated view of cases, evidence integrity and investigative activity." action={<button className="btn btn-secondary" onClick={load}><Activity size={15}/> Refresh data</button>}/>
 {err&&<div className="notice error"><AlertTriangle size={16}/> API unavailable: {err}. Start the FastAPI backend to load workspace data.</div>}
 <div className="stat-grid">
  <Stat icon={<FolderSearch/>} label="ACTIVE INVESTIGATIONS" value={stats.active_cases} note="Open and in-progress cases" tone="teal"/>
  <Stat icon={<Archive/>} label="EVIDENCE ITEMS" value={stats.total_evidence} note="Registered evidence records" tone="blue"/>
  <Stat icon={<Activity/>} label="TIMELINE EVENTS" value={stats.timeline_events} note="Recorded activity entries" tone="violet"/>
  <Stat icon={<ScrollText/>} label="LOG SOURCES" value={stats.log_sources} note="Ingested log collections" tone="amber"/>
 </div>
 <div className="dashboard-grid">
  <Card><div className="card-head"><div><div className="eyebrow">ACTIVITY MONITOR</div><h3>Investigative activity</h3></div><span className="live-tag"><i/> RECORDED EVENTS</span></div><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData}><defs><linearGradient id="activityFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#32d6c0" stopOpacity={0.28}/><stop offset="100%" stopColor="#32d6c0" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#202b38" vertical={false}/><XAxis dataKey="day" stroke="#697888" tickLine={false} axisLine={false}/><YAxis stroke="#697888" tickLine={false} axisLine={false} allowDecimals={false}/><Tooltip contentStyle={{background:'#101923',border:'1px solid #2a3948',borderRadius:8,color:'#e9f0f5'}}/><Area type="monotone" dataKey="events" stroke="#32d6c0" strokeWidth={2} fill="url(#activityFill)"/></AreaChart></ResponsiveContainer></div><div className="chart-foot"><span>EVENT COUNT BY WEEKDAY</span><span>Based on recorded event timestamps</span></div></Card>
  <Card><div className="card-head"><div><div className="eyebrow">CASE DISTRIBUTION</div><h3>Investigations</h3></div><span className="subtle-count">{(data?.cases||[]).length} recent</span></div><div className="case-mini-list">{(data?.cases||[]).map((c:Any)=><div className="case-mini" key={c.id}><div className="case-icon"><FolderSearch size={16}/></div><div className="case-mini-info"><b>{c.title}</b><small>{c.case_number} · {c.investigator}</small></div><Status value={c.status}/></div>)}{!data?.cases?.length&&<Empty title="No investigations yet" sub="Create a case to begin documenting an examination."/>}</div><a className="text-link" href="/investigations">Open investigation register <ArrowUpRight size={14}/></a></Card>
 </div>
 <Card className="activity-card"><div className="card-head"><div><div className="eyebrow">AUDIT TRAIL</div><h3>Recent activity</h3></div><a className="text-link" href="/timeline">View full timeline <ArrowUpRight size={14}/></a></div><EventList events={data?.recent_events||[]}/></Card>
 <div className="disclaimer"><Shield size={15}/><span><b>Evidence integrity notice</b> — PHANTOMTRACE records hashes and handling events. A matching hash supports byte-for-byte consistency; it does not independently prove origin, authenticity or legal admissibility.</span></div>
 </>}

function Stat({icon,label,value,note,tone}:{icon:ReactNode,label:string,value:any,note:string,tone:string}){return <Card className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-note">{note}</div></Card>}
function Status({value}:{value:string}){return <span className={`status status-${(value||'open').toLowerCase().replace(/ /g,'-')}`}>{value}</span>}
function EventList({events}:{events:Any[]}){return <div className="event-list">{events.map(e=><div className="event-row" key={e.id}><div className={`event-marker ${e.severity||'info'}`}/><div className="event-copy"><b>{e.title}</b><span>{e.description}</span></div><div className="event-kind">{e.kind}</div><time>{fmt(e.timestamp)}</time></div>)}{!events.length&&<Empty title="No activity recorded" sub="New investigations, evidence and log events will appear here."/>}</div>}

function Investigations() {
  const [items, setItems] = useState<Any[]>([]);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const { toast, show: notify, clear } = useToast();

  const load = () => {
    api.investigations()
      .then(setItems)
      .catch((e) => notify(e.message));
  };

  useEffect(() => {
    load();
  }, []);

  async function create(e: any) {
    e.preventDefault();
    setBusy(true);

    const f = new FormData(e.currentTarget);

    try {
      await api.createInvestigation(Object.fromEntries(f));
      setShow(false);
      notify("Investigation created");
      load();
    } catch (x: any) {
      notify(x.message);
    } finally {
      setBusy(false);
    }
  }

  async function change(c: Any, status: string) {
    try {
      await api.updateInvestigation(c.id, { status });
      notify(`Case ${c.case_number} updated`);
      load();
    } catch (e: any) {
      notify(e.message);
    }
  }

  return (
    <>
      <PageTitle
        eyebrow="CASE MANAGEMENT"
        title="Investigations"
        sub="Create, track and maintain structured forensic case records."
        action={
          <button
            className="btn btn-primary"
            onClick={() => setShow(true)}
          >
            <Plus size={16} /> New investigation
          </button>
        }
      />

      <Card>
        <div className="table-tools">
          <div>
            <b>Case register</b>
            <span>{items.length} records</span>
          </div>

          <button className="btn btn-ghost" onClick={load}>
            <Activity size={14} /> Refresh
          </button>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>CASE / TITLE</th>
                <th>INVESTIGATOR</th>
                <th>PRIORITY</th>
                <th>STATUS</th>
                <th>CREATED</th>
                <th>ACTION</th>
              </tr>
            </thead>

            <tbody>
              {items.map((c) => (
                <tr key={c.id}>
                  <td>
                    <b>{c.title}</b>
                    <small className="cell-sub">{c.case_number}</small>
                  </td>
                  <td>{c.investigator}</td>
                  <td>
                    <span className={`priority priority-${c.priority.toLowerCase()}`}>
                      {c.priority}
                    </span>
                  </td>
                  <td><Status value={c.status} /></td>
                  <td>{fmt(c.created_at)}</td>
                  <td>
                    <select
                      className="mini-select"
                      value={c.status}
                      onChange={(e) => change(c, e.target.value)}
                    >
                      <option>Open</option>
                      <option>In Progress</option>
                      <option>On Hold</option>
                      <option>Closed</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {!items.length && (
            <Empty
              title="No cases in the register"
              sub="Create your first investigation to start an evidence trail."
            />
          )}
        </div>
      </Card>

      {show && (
        <Modal
          title="Create investigation"
          onClose={() => setShow(false)}
        >
          <form onSubmit={create} className="form-grid">
            <Field label="Investigation title">
              <input
                name="title"
                required
                minLength={2}
                placeholder="e.g. Endpoint incident review"
              />
            </Field>

            <Field label="Case number">
              <input
                name="case_number"
                required
                placeholder="PT-2026-001"
              />
            </Field>

            <Field label="Assigned investigator">
              <input name="investigator" defaultValue="Forensic Analyst" />
            </Field>

            <Field label="Priority">
              <select name="priority" defaultValue="Medium">
                <option>Low</option>
                <option>Medium</option>
                <option>High</option>
                <option>Critical</option>
              </select>
            </Field>

            <Field label="Summary" wide>
              <textarea
                name="summary"
                rows={3}
                placeholder="Scope, referral details and examination objectives..."
              />
            </Field>

            <div className="form-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShow(false)}
              >
                Cancel
              </button>

              <button className="btn btn-primary" disabled={busy}>
                {busy ? "Creating..." : "Create case"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {toast && <Toast message={toast} onClose={clear} />}
    </>
  );
}
function Field({label,children,wide=false}:{label:string,children:ReactNode,wide?:boolean}){return <label className={`field ${wide?'wide':''}`}><span>{label}</span>{children}</label>}
function Modal({title,children,onClose}:{title:string,children:ReactNode,onClose:()=>void}){return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><div className="modal"><div className="modal-head"><h3>{title}</h3><button className="icon-button" onClick={onClose}><X size={17}/></button></div>{children}</div></div>}

function Evidence(){
 const [items,setItems]=useState<Any[]>([]),[cases,setCases]=useState<Any[]>([]),[caseId,setCaseId]=useState(''),[description,setDescription]=useState(''),[file,setFile]=useState<File|null>(null),[busy,setBusy]=useState(false),{toast,show,clear}=useToast()
 const load=()=>Promise.all([api.evidence(),api.investigations()]).then(([e,c])=>{setItems(e);setCases(c)}).catch(e=>show(e.message));useEffect(()=>{load()},[])
 async function upload(e:any){e.preventDefault();if(!file)return;setBusy(true);try{await api.uploadEvidence(file,caseId,description);show('Evidence uploaded and SHA-256 recorded');setFile(null);setDescription('');(document.getElementById('evidence-file') as HTMLInputElement).value='';load()}catch(e:any){show(e.message)}finally{setBusy(false)}}
 return <><PageTitle eyebrow="EVIDENCE MANAGEMENT" title="Evidence vault" sub="Register digital exhibits, preserve source bytes and track integrity identifiers."/>
 <div className="two-col"><Card><div className="card-head"><div><div className="eyebrow">ACQUISITION INTAKE</div><h3>Add evidence item</h3></div><div className="round-icon"><Upload size={17}/></div></div><form onSubmit={upload} className="stack-form"><Field label="Select file"><input id="evidence-file" type="file" required onChange={e=>setFile(e.target.files?.[0]||null)}/></Field><Field label="Associate with case"><select value={caseId} onChange={e=>setCaseId(e.target.value)}><option value="">Unassigned / general evidence</option>{cases.map(c=><option value={c.id} key={c.id}>{c.case_number} — {c.title}</option>)}</select></Field><Field label="Description"><textarea value={description} onChange={e=>setDescription(e.target.value)} rows={3} placeholder="Source, acquisition notes, device context..."/></Field><div className="notice"><ShieldCheck size={15}/> Maximum file size: 25 MB. SHA-256 and MD5 are calculated on upload.</div><button className="btn btn-primary full" disabled={!file||busy}>{busy?'Processing evidence...':<><Upload size={15}/> Upload and register</>}</button></form></Card>
 <Card><div className="eyebrow">HANDLING GUIDANCE</div><h3>Preserve the evidence trail</h3><div className="guidance-list"><Guide n="01" title="Work from a verified copy" text="Preserve the original media. Record acquisition details before analysis."/><Guide n="02" title="Record integrity hashes" text="Compare cryptographic hashes at acquisition and after transfer or examination."/><Guide n="03" title="Document every transfer" text="Use Chain of Custody to record handler, action, time and notes."/><Guide n="04" title="Keep context with the exhibit" text="Associate evidence with a case and describe its source and relevance."/></div></Card></div>
 <Card><div className="card-head"><div><div className="eyebrow">REGISTERED EXHIBITS</div><h3>Evidence register</h3></div><span className="subtle-count">{items.length} items</span></div><div className="table-scroll"><table><thead><tr><th>EXHIBIT</th><th>CASE</th><th>TYPE</th><th>SIZE</th><th>SHA-256</th><th>ADDED</th><th></th></tr></thead><tbody>{items.map(e=><tr key={e.id}><td><div className="file-cell"><div className="file-icon"><File size={16}/></div><div><b>{e.original_name}</b><small>{e.description||'No description'}</small></div></div></td><td>{cases.find(c=>c.id===e.case_id)?.case_number||'—'}</td><td>{e.mime_type}</td><td>{bytes(e.size)}</td><td><code className="hash-short">{e.sha256.slice(0,18)}…</code></td><td>{fmt(e.uploaded_at)}</td><td><a className="icon-button" title="Download stored exhibit" href={api.downloadUrl(e.id)}><ArrowDownToLine size={15}/></a></td></tr>)}</tbody></table>{!items.length&&<Empty title="Evidence vault is empty" sub="Upload an exhibit to create the first evidence record."/ >}</div></Card>
 {toast&&<Toast message={toast} onClose={clear}/>}</>
}
function Guide({n,title,text}:{n:string,title:string,text:string}){return <div className="guide"><span>{n}</span><div><b>{title}</b><p>{text}</p></div></div>}

function Analysis(){
 const [file,setFile]=useState<File|null>(null),[result,setResult]=useState<Any|null>(null),[busy,setBusy]=useState(false),{toast,show,clear}=useToast()
 async function analyze(e:any){e.preventDefault();if(!file)return;setBusy(true);setResult(null);try{setResult(await api.analyze(file))}catch(e:any){show(e.message)}finally{setBusy(false)}}
 return <><PageTitle eyebrow="FORENSIC UTILITIES" title="File analysis" sub="Inspect basic file attributes and calculate cryptographic digests from uploaded bytes."/>
 <div className="analysis-layout"><Card className="analysis-upload"><div className="eyebrow">STATIC FILE EXAMINATION</div><h3>Analyze a file</h3><p className="muted">Select a file to calculate MD5, SHA-1 and SHA-256 hashes and inspect basic metadata.</p><form onSubmit={analyze}><label className="drop-zone"><input type="file" onChange={e=>{setFile(e.target.files?.[0]||null);setResult(null)}}/><div className="drop-icon"><HardDrive size={24}/></div><b>{file?file.name:'Choose a file to examine'}</b><span>{file?bytes(file.size):'Click to browse · Max 25 MB'}</span></label><button className="btn btn-primary full" disabled={!file||busy}>{busy?'Calculating digests...':<><FileSearch size={15}/> Analyze file</>}</button></form><div className="notice"><AlertTriangle size={15}/> Hashing does not execute or scan the file. Do not open suspicious files on a production system.</div></Card>
 <div className="analysis-results">{result?<><div className="result-heading"><div><div className="eyebrow">ANALYSIS COMPLETE</div><h3>Examination results</h3></div><span className="status status-closed"><CheckCircle2 size={12}/> COMPLETE</span></div><Card><div className="metadata-grid"><Meta label="FILE NAME" value={result.filename}/><Meta label="FILE SIZE" value={result.size_human}/><Meta label="MIME TYPE" value={result.mime_type}/><Meta label="EXTENSION" value={result.extension}/></div></Card><Card><div className="card-head"><div><div className="eyebrow">CRYPTOGRAPHIC DIGESTS</div><h3>Hash values</h3></div><Hash size={18} className="muted"/></div><HashRow label="SHA-256" value={result.sha256}/><HashRow label="SHA-1" value={result.sha1}/><HashRow label="MD5" value={result.md5}/><div className="notice">{result.analysis_note}</div></Card></>:<Card className="results-placeholder"><div className="placeholder-graphic"><Fingerprint size={48}/><span/></div><h3>Awaiting file examination</h3><p>Analysis metadata and cryptographic digests will appear here after you select a file.</p><div className="placeholder-tags"><span>SHA-256</span><span>SHA-1</span><span>MD5</span><span>MIME</span></div></Card>}</div></div>
 {toast&&<Toast message={toast} onClose={clear}/>}</>
}
function Meta({label,value}:{label:string,value:string}){return <div className="meta-item"><span>{label}</span><b>{value}</b></div>}
function HashRow({label,value}:{label:string,value:string}){const [copied,setCopied]=useState(false);return <div className="hash-row"><div><span>{label}</span><code>{value}</code></div><button className="btn btn-ghost btn-small" onClick={()=>{navigator.clipboard.writeText(value);setCopied(true);setTimeout(()=>setCopied(false),1400)}}>{copied?'COPIED':'COPY'}</button></div>}

function Timeline(){
 const [events,setEvents]=useState<Any[]>([]),[filter,setFilter]=useState('all')
 useEffect(()=>{api.timeline().then(setEvents).catch(()=>{})},[])
 const visible=events.filter(e=>filter==='all'||e.kind===filter)
 return <><PageTitle eyebrow="EVENT CORRELATION" title="Digital timeline" sub="Chronological view of case activity, evidence intake and recorded log anomalies." action={<button className="btn btn-secondary" onClick={()=>api.timeline().then(setEvents)}><Activity size={15}/> Refresh timeline</button>}/>
 <Card><div className="filter-bar"><div><b>Event stream</b><span>{visible.length} of {events.length} events</span></div><div className="filter-control"><ListFilter size={15}/><select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All event types</option><option value="case">Case</option><option value="evidence">Evidence</option><option value="log">Log</option><option value="custody">Custody</option></select></div></div><div className="timeline">{visible.map(e=><div className="timeline-item" key={e.id}><div className="timeline-track"><span className={`timeline-dot ${e.severity}`}/></div><div className="timeline-body"><div className="timeline-meta"><span>{e.kind}</span><time>{fmt(e.timestamp)}</time></div><b>{e.title}</b><p>{e.description}</p>{e.case_id&&<small>CASE REF: {e.case_id.slice(0,8).toUpperCase()}</small>}</div></div>)}{!visible.length&&<Empty title="No matching events" sub="Activity will appear here as you create cases, register evidence and ingest logs."/ >}</div></Card></>
}
function Logs(){
 const [logs,setLogs]=useState<Any[]>([]),[content,setContent]=useState(''),[source,setSource]=useState('endpoint-system.log'),[caseId,setCaseId]=useState(''),[cases,setCases]=useState<Any[]>([]),[selected,setSelected]=useState<Any|null>(null),{toast,show,clear}=useToast()
 const load=()=>Promise.all([api.logs(),api.investigations()]).then(([l,c])=>{setLogs(l);setCases(c)}).catch(e=>show(e.message));useEffect(()=>{load()},[])
 async function ingest(e:any){e.preventDefault();try{const x=await api.ingestLogs({source_name:source,content,case_id:caseId||null});setSelected(x);setContent('');show(`Ingested ${x.line_count} log lines`);load()}catch(e:any){show(e.message)}}
 return <><PageTitle eyebrow="LOG EXAMINATION" title="Log investigation" sub="Ingest text logs, classify basic severity indicators and correlate notable lines into the timeline."/>
 <div className="two-col logs-grid"><Card><div className="eyebrow">LOG SOURCE INGESTION</div><h3>Import log text</h3><form className="stack-form" onSubmit={ingest}><Field label="Source label"><input value={source} onChange={e=>setSource(e.target.value)} required/></Field><Field label="Associate with case"><select value={caseId} onChange={e=>setCaseId(e.target.value)}><option value="">No case association</option>{cases.map(c=><option value={c.id} key={c.id}>{c.case_number} — {c.title}</option>)}</select></Field><Field label="Log content"><textarea rows={10} value={content} onChange={e=>setContent(e.target.value)} placeholder={'2026-12-17T10:42:01Z INFO User session started\n2026-12-17T10:43:10Z WARNING Authentication retry\n2026-12-17T10:43:22Z ERROR Access denied for account'} required/></Field><button className="btn btn-primary full" disabled={!content.trim()}><Upload size={15}/> Ingest and classify</button></form><div className="notice">Simple line-based classification only. No source-specific parser, threat verdict or automated attribution is performed.</div></Card>
 <Card><div className="card-head"><div><div className="eyebrow">INGESTION HISTORY</div><h3>Log collections</h3></div><span className="subtle-count">{logs.length} sources</span></div><div className="log-source-list">{logs.map(l=><button className={`log-source ${selected?.id===l.id?'selected':''}`} key={l.id} onClick={()=>setSelected(l)}><div className="log-source-icon"><ScrollText size={17}/></div><div><b>{l.source_name}</b><small>{l.line_count} lines · {fmt(l.ingested_at)}</small></div><div className="log-counts"><span className="error-text">{l.error_count} ERR</span><span className="warn-text">{l.warning_count} WARN</span></div></button>)}{!logs.length&&<Empty title="No log sources" sub="Paste or import text logs to begin examination."/ >}</div></Card></div>
 {selected&&<Card className="log-output"><div className="card-head"><div><div className="eyebrow">PARSED OUTPUT</div><h3>{selected.source_name}</h3></div><button className="btn btn-ghost" onClick={()=>setSelected(null)}><X size={14}/> Close</button></div><div className="log-lines">{selected.parsed.map((l:Any)=><div className="log-line" key={l.line}><span>{String(l.line).padStart(3,'0')}</span><b className={`level-${l.level}`}>{l.level.toUpperCase()}</b><code>{l.message}</code></div>)}</div></Card>}
 {toast&&<Toast message={toast} onClose={clear}/>}</>
}
function Custody(){
 const [rows,setRows]=useState<Any[]>([]),[evidence,setEvidence]=useState<Any[]>([]),[eid,setEid]=useState(''),[action,setAction]=useState('Transferred to analyst'),[handler,setHandler]=useState('Forensic Analyst'),[notes,setNotes]=useState(''),{toast,show,clear}=useToast()
 const load=()=>Promise.all([api.custody(),api.evidence()]).then(([r,e])=>{setRows(r);setEvidence(e)}).catch(e=>show(e.message));useEffect(()=>{load()},[])
 async function submit(e:any){e.preventDefault();try{await api.addCustody({evidence_id:eid,action,handler,notes});show('Chain-of-custody entry recorded');setNotes('');load()}catch(e:any){show(e.message)}}
 return <><PageTitle eyebrow="EVIDENCE ACCOUNTABILITY" title="Chain of custody" sub="Record and review evidence handling actions with timestamps and associated SHA-256 values."/>
 <div className="two-col"><Card><div className="eyebrow">NEW HANDLING RECORD</div><h3>Document an evidence action</h3><form className="stack-form" onSubmit={submit}><Field label="Evidence item"><select required value={eid} onChange={e=>setEid(e.target.value)}><option value="">Select evidence exhibit</option>{evidence.map(e=><option value={e.id} key={e.id}>{e.original_name}</option>)}</select></Field><Field label="Action"><select value={action} onChange={e=>setAction(e.target.value)}><option>Transferred to analyst</option><option>Received from custodian</option><option>Accessed for examination</option><option>Returned to secure storage</option><option>Transferred to external examiner</option><option>Integrity re-check performed</option></select></Field><Field label="Handler / custodian"><input value={handler} onChange={e=>setHandler(e.target.value)} required/></Field><Field label="Notes"><textarea rows={3} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Purpose, location, seal reference, transfer details..."/></Field><button className="btn btn-primary full" disabled={!eid}><ClipboardList size={15}/> Record custody event</button></form></Card><Card><div className="eyebrow">CHAIN-OF-CUSTODY PRINCIPLES</div><h3>Accountability record</h3><div className="guidance-list"><Guide n="01" title="Who" text="Identify the person or role handling the exhibit."/><Guide n="02" title="What" text="Describe the action performed on the evidence item."/><Guide n="03" title="When" text="The system records the event timestamp in UTC."/><Guide n="04" title="Integrity reference" text="The evidence SHA-256 is copied into each handling record."/></div></Card></div>
 <Card><div className="card-head"><div><div className="eyebrow">AUDITABLE HANDLING HISTORY</div><h3>Custody ledger</h3></div><span className="subtle-count">{rows.length} entries</span></div><div className="table-scroll"><table><thead><tr><th>TIMESTAMP</th><th>EVIDENCE</th><th>ACTION</th><th>HANDLER</th><th>HASH REFERENCE</th><th>NOTES</th></tr></thead><tbody>{rows.map(r=><tr key={r.id}><td>{fmt(r.timestamp)}</td><td>{evidence.find(e=>e.id===r.evidence_id)?.original_name||r.evidence_id.slice(0,8)}</td><td><b>{r.action}</b></td><td>{r.handler}</td><td><code className="hash-short">{(r.hash_at_action||'—').slice(0,16)}…</code></td><td>{r.notes||'—'}</td></tr>)}</tbody></table>{!rows.length&&<Empty title="No custody entries" sub="Initial upload records and subsequent transfers will be listed here."/ >}</div></Card>
 {toast&&<Toast message={toast} onClose={clear}/>}</>
}
function Reports(){
 const [cases,setCases]=useState<Any[]>([])
 useEffect(()=>{api.investigations().then(setCases).catch(()=>{})},[])
 return <><PageTitle eyebrow="DOCUMENTATION & EXPORT" title="Investigation reports" sub="Generate portable case summaries with evidence registers and recorded event history."/>
 <div className="report-banner"><div className="report-banner-icon"><FileText size={25}/></div><div><div className="eyebrow">REPORT GENERATOR</div><h2>Turn case records into an examination summary.</h2><p>Choose an investigation to export a structured JSON record or a printable HTML report.</p></div></div>
 <div className="report-grid">{cases.map(c=><Card className="report-card" key={c.id}><div className="report-card-top"><div className="case-icon"><FolderSearch size={17}/></div><Status value={c.status}/></div><div className="eyebrow">{c.case_number}</div><h3>{c.title}</h3><p>{c.summary||'No investigation summary provided.'}</p><div className="report-meta"><span>Investigator</span><b>{c.investigator}</b><span>Created</span><b>{fmt(c.created_at)}</b></div><div className="report-actions"><a className="btn btn-secondary" href={api.reportUrl(c.id,'json')}><ArrowDownToLine size={14}/> JSON</a><a className="btn btn-primary" href={api.reportUrl(c.id,'html')} target="_blank" rel="noreferrer"><FileText size={14}/> HTML report</a></div></Card>)}</div>
 {!cases.length&&<Card><Empty title="No reportable investigations" sub="Create an investigation and associate evidence or timeline activity to generate a report."/></Card>}
 <div className="disclaimer"><Shield size={15}/><span>Reports summarize application records. Validate the underlying evidence, timestamps, acquisition method and chain of custody independently before relying on a report in a formal process.</span></div>
 </>}
function NotFound(){return <Card><Empty title="Page not found" sub="The requested workspace page does not exist."/></Card>}
export default function App(){return <Shell><Routes><Route path="/" element={<Dashboard/>}/><Route path="/investigations" element={<Investigations/>}/><Route path="/evidence" element={<Evidence/>}/><Route path="/analysis" element={<Analysis/>}/><Route path="/timeline" element={<Timeline/>}/><Route path="/logs" element={<Logs/>}/><Route path="/custody" element={<Custody/>}/><Route path="/reports" element={<Reports/>}/><Route path="*" element={<NotFound/>}/></Routes></Shell>}
