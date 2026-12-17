# PHANTOMTRACE — Digital Forensics Investigation Platform

A full-stack, local-first digital forensics workspace built with **React + Vite + TypeScript**, **Python + FastAPI**, and **MongoDB** (optional; JSON-backed local persistence is used when MongoDB is not configured).

## Features
- Investigation dashboard and investigation CRUD
- Evidence upload and evidence register
- SHA-256 / SHA-1 / MD5 hashing and file metadata analysis
- Timeline events with filtering
- Log ingestion and basic event parsing
- Chain-of-custody records
- Downloadable investigation reports (JSON and HTML)
- Local evidence storage, upload size limits, and safe filenames

> This is an educational/defensive forensic workflow tool. It records metadata and hashes; it does not bypass access controls, recover deleted files, or establish that a file is authentic. Preserve original evidence and work from verified copies. The app computes hashes after upload; for formal evidence handling, hash the original at acquisition and document the acquisition procedure separately.

## Project layout
```text
phantomtrace/
  frontend/       React + Vite + TypeScript
  backend/        FastAPI API and evidence storage
```

## Requirements
- Node.js 20+ (Node 22 LTS recommended)
- Python 3.11+
- Optional: MongoDB Community Server or MongoDB Atlas

## 1. Start the backend (PowerShell)
```powershell
cd backend
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
python -m uvicorn app.main:app --reload
```
If PowerShell blocks activation, use:
```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```
API: http://127.0.0.1:8000  
Swagger docs: http://127.0.0.1:8000/docs

## 2. Start the frontend (new terminal)
```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```
Open the URL Vite prints (usually http://localhost:5173).

## MongoDB
By default, PHANTOMTRACE stores application records in `backend/data/phantomtrace.json` so it runs immediately without a database server. To use MongoDB, set `MONGODB_URI` in `backend/.env`, for example:
```env
MONGODB_URI=mongodb://127.0.0.1:27017
MONGODB_DATABASE=phantomtrace
```
The API will use MongoDB collections when configured and reachable; otherwise it uses the local JSON store. Evidence files remain in `backend/storage/evidence/`.

## Security and operational notes
- Keep this application bound to localhost unless you have configured authentication, TLS, authorization, backups, and a secure deployment.
- Do not upload private, regulated, or third-party evidence without permission.
- Never edit original evidence. Use verified forensic copies.
- Uploads are limited to 25 MB by default (`MAX_UPLOAD_MB`).
- The demo log parser is a simple line-oriented parser, not a SIEM or malware detector.
- Reports are generated from records stored by this application and are not legal conclusions.

## Production build
```powershell
cd frontend
npm.cmd run build
```
