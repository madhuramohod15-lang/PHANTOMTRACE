const BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, options)
  if (!res.ok) {
    let message = `${res.status} ${res.statusText}`
    try { const data = await res.json(); message = data.detail || message } catch {}
    throw new Error(message)
  }
  return res.json()
}
export const api = {
  health: () => request<any>('/api/health'),
  dashboard: () => request<any>('/api/dashboard'),
  investigations: () => request<any[]>('/api/investigations'),
  createInvestigation: (body: any) => request<any>('/api/investigations', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body) }),
  updateInvestigation: (id: string, body: any) => request<any>(`/api/investigations/${id}`, { method:'PATCH', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body) }),
  evidence: () => request<any[]>('/api/evidence'),
  uploadEvidence: (file: File, caseId: string, description: string) => { const f = new FormData(); f.append('file',file); if(caseId) f.append('case_id',caseId); f.append('description',description); return request<any>('/api/evidence',{method:'POST',body:f}) },
  analyze: (file: File) => { const f = new FormData(); f.append('file',file); return request<any>('/api/analyze',{method:'POST',body:f}) },
  timeline: () => request<any[]>('/api/timeline'),
  custody: () => request<any[]>('/api/custody'),
  addCustody: (body:any) => request<any>('/api/custody',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),
  logs: () => request<any[]>('/api/logs'),
  ingestLogs: (body:any) => request<any>('/api/logs/ingest',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),
  reportUrl: (id:string, format:'json'|'html') => `${BASE}/api/reports/${id}.${format}`,
  downloadUrl: (id:string) => `${BASE}/api/evidence/${id}/download`
}
