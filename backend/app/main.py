from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, JSONResponse
from pydantic import BaseModel, Field
from pathlib import Path
from datetime import datetime, timezone
from typing import Optional
import hashlib, mimetypes, os, re, uuid, json, html

from dotenv import load_dotenv
load_dotenv(Path(__file__).resolve().parents[1] / ".env")

from .store import store

BASE_DIR = Path(__file__).resolve().parents[1]
EVIDENCE_DIR = BASE_DIR / "storage" / "evidence"
EVIDENCE_DIR.mkdir(parents=True, exist_ok=True)
MAX_UPLOAD = int(os.getenv("MAX_UPLOAD_MB", "25")) * 1024 * 1024

app = FastAPI(title="PHANTOMTRACE API", version="1.0.0", description="Local-first digital forensics case and evidence management API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True, allow_methods=["*"], allow_headers=["*"]
)

def now():
    return datetime.now(timezone.utc).isoformat()

def uid():
    return str(uuid.uuid4())

def record_event(kind: str, title: str, description: str, case_id: Optional[str] = None, severity: str = "info"):
    store.insert("events", {"id": uid(), "kind": kind, "title": title, "description": description,
                            "case_id": case_id, "severity": severity, "timestamp": now()})

class InvestigationIn(BaseModel):
    title: str = Field(min_length=2, max_length=120)
    case_number: str = Field(min_length=2, max_length=40)
    investigator: str = Field(default="Analyst", max_length=100)
    priority: str = "Medium"
    status: str = "Open"
    summary: str = ""

class CustodyIn(BaseModel):
    evidence_id: str
    action: str
    handler: str
    notes: str = ""

class LogIn(BaseModel):
    case_id: Optional[str] = None
    source_name: str = "Pasted log"
    content: str = Field(min_length=1, max_length=500000)

@app.get("/")
def root():
    return {"name": "PHANTOMTRACE API", "status": "operational", "docs": "/docs"}

@app.get("/api/health")
def health():
    return {"status": "ok", "storage": "mongodb" if store.mongo is not None else "local-json", "timestamp": now()}

@app.get("/api/dashboard")
def dashboard():
    cases = store.all("investigations")
    evidence = store.all("evidence")
    events = sorted(store.all("events"), key=lambda x: x.get("timestamp", ""), reverse=True)
    logs = store.all("logs")
    return {
        "stats": {
            "active_cases": sum(1 for c in cases if c.get("status") not in ("Closed", "Archived")),
            "total_evidence": len(evidence),
            "timeline_events": len(events),
            "log_sources": len(logs),
        },
        "cases": sorted(cases, key=lambda x: x.get("created_at", ""), reverse=True)[:6],
        "recent_events": events[:8],
        "evidence_by_type": _count_by(evidence, "mime_type"),
        "cases_by_status": _count_by(cases, "status"),
    }

def _count_by(rows, key):
    counts = {}
    for row in rows:
        value = row.get(key) or "Unknown"
        if key == "mime_type":
            value = value.split("/")[0].title() if "/" in value else "Other"
        counts[value] = counts.get(value, 0) + 1
    return [{"name": k, "value": v} for k, v in counts.items()]

@app.get("/api/investigations")
def list_investigations():
    return sorted(store.all("investigations"), key=lambda x: x.get("created_at", ""), reverse=True)

@app.post("/api/investigations")
def create_investigation(payload: InvestigationIn):
    if any(c.get("case_number", "").lower() == payload.case_number.lower() for c in store.all("investigations")):
        raise HTTPException(409, "Case number already exists")
    item = {"id": uid(), **payload.model_dump(), "created_at": now(), "updated_at": now()}
    store.insert("investigations", item)
    record_event("case", "Investigation created", f'{item["case_number"]} — {item["title"]}', item["id"])
    return item

@app.get("/api/investigations/{case_id}")
def get_investigation(case_id: str):
    item = store.get("investigations", case_id)
    if not item: raise HTTPException(404, "Investigation not found")
    return item

@app.patch("/api/investigations/{case_id}")
def update_investigation(case_id: str, payload: dict):
    item = store.get("investigations", case_id)
    if not item: raise HTTPException(404, "Investigation not found")
    allowed = {"title", "investigator", "priority", "status", "summary"}
    for key, value in payload.items():
        if key in allowed: item[key] = value
    item["updated_at"] = now()
    store.replace("investigations", case_id, item)
    record_event("case", "Investigation updated", f'{item["case_number"]} status: {item["status"]}', case_id)
    return item

@app.delete("/api/investigations/{case_id}")
def delete_investigation(case_id: str):
    if not store.delete("investigations", case_id): raise HTTPException(404, "Investigation not found")
    record_event("case", "Investigation deleted", f"Investigation {case_id} deleted", case_id, "warning")
    return {"deleted": True}

@app.get("/api/evidence")
def list_evidence(case_id: Optional[str] = None):
    rows = store.all("evidence")
    if case_id: rows = [r for r in rows if r.get("case_id") == case_id]
    return sorted(rows, key=lambda x: x.get("uploaded_at", ""), reverse=True)

@app.post("/api/evidence")
async def upload_evidence(file: UploadFile = File(...), case_id: Optional[str] = None, description: str = ""):
    safe_name = Path(file.filename or "evidence.bin").name
    safe_name = re.sub(r"[^A-Za-z0-9._ -]", "_", safe_name)[:160] or "evidence.bin"
    content = await file.read(MAX_UPLOAD + 1)
    if len(content) > MAX_UPLOAD: raise HTTPException(413, f"File exceeds {MAX_UPLOAD // (1024*1024)} MB limit")
    if case_id and not store.get("investigations", case_id): raise HTTPException(404, "Investigation not found")
    digest = hashlib.sha256(content).hexdigest()
    evidence_id = uid()
    stored_name = f"{evidence_id}_{safe_name}"
    (EVIDENCE_DIR / stored_name).write_bytes(content)
    mime = file.content_type or mimetypes.guess_type(safe_name)[0] or "application/octet-stream"
    item = {
        "id": evidence_id, "original_name": safe_name, "stored_name": stored_name,
        "size": len(content), "mime_type": mime, "sha256": digest,
        "md5": hashlib.md5(content).hexdigest(), "case_id": case_id,
        "description": description, "uploaded_at": now(), "status": "Preserved"
    }
    store.insert("evidence", item)
    store.insert("custody", {"id": uid(), "evidence_id": evidence_id, "action": "Uploaded / acquired",
                             "handler": "Current analyst", "notes": "System recorded initial SHA-256 at upload.",
                             "timestamp": now(), "hash_at_action": digest})
    record_event("evidence", "Evidence acquired", f"{safe_name} · SHA-256 {digest[:16]}…", case_id)
    return item

@app.get("/api/evidence/{evidence_id}/download")
def download_evidence(evidence_id: str):
    from fastapi.responses import FileResponse
    item = store.get("evidence", evidence_id)
    if not item: raise HTTPException(404, "Evidence not found")
    path = EVIDENCE_DIR / item["stored_name"]
    if not path.exists(): raise HTTPException(404, "Stored evidence file is missing")
    return FileResponse(path, filename=item["original_name"], media_type="application/octet-stream")

@app.post("/api/analyze")
async def analyze_file(file: UploadFile = File(...)):
    content = await file.read(MAX_UPLOAD + 1)
    if len(content) > MAX_UPLOAD: raise HTTPException(413, f"File exceeds {MAX_UPLOAD // (1024*1024)} MB limit")
    name = Path(file.filename or "uploaded-file").name
    sha256 = hashlib.sha256(content).hexdigest()
    md5 = hashlib.md5(content).hexdigest()
    sha1 = hashlib.sha1(content).hexdigest()
    return {
        "filename": name, "size_bytes": len(content), "size_human": _human_size(len(content)),
        "mime_type": file.content_type or mimetypes.guess_type(name)[0] or "application/octet-stream",
        "extension": Path(name).suffix.lower() or "(none)",
        "sha256": sha256, "sha1": sha1, "md5": md5,
        "analysis_note": "Hashes are calculated over the uploaded byte stream. Metadata shown here is limited to filename, size, MIME hint and extension."
    }

def _human_size(size):
    for unit in ["B", "KB", "MB", "GB"]:
        if size < 1024 or unit == "GB": return f"{size:.1f} {unit}" if unit != "B" else f"{size} B"
        size /= 1024

@app.get("/api/timeline")
def timeline(case_id: Optional[str] = None, kind: Optional[str] = None):
    rows = store.all("events")
    if case_id: rows = [r for r in rows if r.get("case_id") == case_id]
    if kind: rows = [r for r in rows if r.get("kind") == kind]
    return sorted(rows, key=lambda x: x.get("timestamp", ""), reverse=True)

@app.get("/api/custody")
def custody(evidence_id: Optional[str] = None):
    rows = store.all("custody")
    if evidence_id: rows = [r for r in rows if r.get("evidence_id") == evidence_id]
    return sorted(rows, key=lambda x: x.get("timestamp", ""), reverse=True)

@app.post("/api/custody")
def add_custody(payload: CustodyIn):
    evidence = store.get("evidence", payload.evidence_id)
    if not evidence: raise HTTPException(404, "Evidence not found")
    item = {"id": uid(), **payload.model_dump(), "timestamp": now(), "hash_at_action": evidence["sha256"]}
    store.insert("custody", item)
    record_event("custody", "Chain-of-custody entry added", f'{payload.action} — {evidence["original_name"]}', evidence.get("case_id"))
    return item

@app.post("/api/logs/ingest")
def ingest_logs(payload: LogIn):
    lines = [line.strip() for line in payload.content.splitlines() if line.strip()]
    if not lines: raise HTTPException(400, "No non-empty log lines found")
    parsed = []
    for index, line in enumerate(lines[:5000], start=1):
        low = line.lower()
        level = "error" if any(x in low for x in ["error", "failed", "denied", "critical"]) else ("warning" if any(x in low for x in ["warn", "timeout", "retry"]) else "info")
        parsed.append({"line": index, "level": level, "message": line[:2000]})
    item = {"id": uid(), "case_id": payload.case_id, "source_name": payload.source_name,
            "line_count": len(parsed), "error_count": sum(x["level"] == "error" for x in parsed),
            "warning_count": sum(x["level"] == "warning" for x in parsed), "parsed": parsed, "ingested_at": now()}
    store.insert("logs", item)
    for row in parsed:
        if row["level"] != "info":
            store.insert("events", {"id": uid(), "kind": "log", "title": f'Log {row["level"]}',
                                    "description": row["message"][:240], "case_id": payload.case_id,
                                    "severity": row["level"], "timestamp": now()})
    record_event("log", "Log source ingested", f'{payload.source_name} · {len(parsed)} lines', payload.case_id)
    return item

@app.get("/api/logs")
def list_logs():
    return sorted(store.all("logs"), key=lambda x: x.get("ingested_at", ""), reverse=True)

@app.get("/api/reports/{case_id}.json")
def report_json(case_id: str):
    case = store.get("investigations", case_id)
    if not case: raise HTTPException(404, "Investigation not found")
    report = {"generated_at": now(), "investigation": case,
              "evidence": [x for x in store.all("evidence") if x.get("case_id") == case_id],
              "timeline": [x for x in store.all("events") if x.get("case_id") == case_id],
              "chain_of_custody": [x for x in store.all("custody") if any(e.get("id") == x.get("evidence_id") and e.get("case_id") == case_id for e in store.all("evidence"))],
              "log_sources": [x for x in store.all("logs") if x.get("case_id") == case_id]}
    return JSONResponse(report, headers={"Content-Disposition": f'attachment; filename="PHANTOMTRACE-{case["case_number"]}.json"'})

@app.get("/api/reports/{case_id}.html", response_class=HTMLResponse)
def report_html(case_id: str):
    case = store.get("investigations", case_id)
    if not case: raise HTTPException(404, "Investigation not found")
    evidence = [x for x in store.all("evidence") if x.get("case_id") == case_id]
    events = [x for x in store.all("events") if x.get("case_id") == case_id]
    esc = lambda v: html.escape(str(v or ""))
    rows = "".join(f"<tr><td>{esc(e['original_name'])}</td><td>{e['size']} bytes</td><td><code>{esc(e['sha256'])}</code></td><td>{esc(e['uploaded_at'])}</td></tr>" for e in evidence)
    event_rows = "".join(f"<tr><td>{esc(e['timestamp'])}</td><td>{esc(e['title'])}</td><td>{esc(e['description'])}</td></tr>" for e in events)
    page = f"""<!doctype html><html><head><meta charset="utf-8"><title>PHANTOMTRACE {esc(case['case_number'])}</title>
    <style>body{{font:14px Arial;color:#172033;margin:40px}}h1{{color:#0b7e78}}table{{width:100%;border-collapse:collapse;margin:16px 0 30px}}td,th{{border:1px solid #ccd4df;padding:9px;text-align:left;vertical-align:top}}th{{background:#edf2f7}}code{{word-break:break-all}}.muted{{color:#64748b}}</style></head><body>
    <h1>PHANTOMTRACE / Investigation Report</h1><p class="muted">Generated {esc(now())}</p><h2>{esc(case['title'])}</h2>
    <p><b>Case:</b> {esc(case['case_number'])} &nbsp; <b>Status:</b> {esc(case['status'])} &nbsp; <b>Priority:</b> {esc(case['priority'])}</p>
    <p><b>Investigator:</b> {esc(case['investigator'])}</p><p>{esc(case.get('summary'))}</p>
    <h3>Evidence register ({len(evidence)})</h3><table><tr><th>Filename</th><th>Size</th><th>SHA-256</th><th>Uploaded</th></tr>{rows or '<tr><td colspan="4">No evidence recorded.</td></tr>'}</table>
    <h3>Timeline ({len(events)})</h3><table><tr><th>Timestamp</th><th>Event</th><th>Description</th></tr>{event_rows or '<tr><td colspan="3">No events recorded.</td></tr>'}</table>
    <p class="muted">This report summarizes records entered into PHANTOMTRACE. It is not a legal conclusion or independent verification of evidence authenticity.</p></body></html>"""
    return HTMLResponse(page, headers={"Content-Disposition": f'attachment; filename="PHANTOMTRACE-{case["case_number"]}.html"'})
