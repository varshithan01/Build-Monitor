<div align="center">

# 🚦 Build Monitor

**Build health, at a glance.**

[![CI](https://github.com/varshithan01/Build-Monitor/actions/workflows/ci.yml/badge.svg)](https://github.com/varshithan01/Build-Monitor/actions/workflows/ci.yml)
![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)
![Express](https://img.shields.io/badge/Express-000000?logo=express&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)

### [🔗 Live Demo](https://build-monitor-eij6.onrender.com)

![Build Skyline](skyline.png)

<img src="dashboard_01.png" alt="Dashboard" width="900">

</div>

## ✨ Features

| Feature | What you get |
|---|---|
| 📈 Pass rate | Success percentage of completed runs |
| ⏱️ Average duration | How long your builds take |
| 📊 Run activity | One bar per run, click to open it on GitHub |
| 🚨 Recent failures | Runs that need attention |
| 🔄 Auto refresh | Updates every 60 seconds |
| 📱 Responsive | Works on desktop and mobile |

## 🏗️ How it works

```mermaid
flowchart LR
    A[React dashboard] -->|every 60s| B[Express API]
    B -->|token stays on server| C[GitHub Actions API]
    D[git push] --> E[CI workflow] --> C
```

## 📸 More views

<div align="center">
<img src="runs_02.png" alt="Run history" width="900">
<br><br>
<img src="mobile_03.png" alt="Mobile view" width="300">
</div>

## 🚀 Quick start

Requires Node.js 22 or newer.

```bash
git clone https://github.com/varshithan01/Build-Monitor.git
cd Build-Monitor
cp .env.example .env   # set GITHUB_OWNER and GITHUB_REPO
npm install
npm run dev            # http://localhost:5173
```

**Docker:** `docker compose up --build`, then open http://localhost:4000

**Tests:** `npm test`

`GITHUB_TOKEN` is optional for public repositories. For private ones, use a fine-grained token with read-only Actions access.

## 🗺️ Roadmap

- Failure diagnosis: show the broken step and a suggested fix
