# Build Monitor

A lightweight dashboard for GitHub Actions. It displays the recent workflow run history, pass rate, average duration, and recent failures. Data refreshes automatically every 60 seconds.

## Live Demo

[Open Build Monitor](https://build-monitor-eij6.onrender.com)

<div align="center">

## Screenshots

### Dashboard
<img src="dashboard_01.png" alt="Dashboard" width="900">

### Run history
<img src="runs_02.png" alt="Run history" width="900">

### Mobile view
<img src="mobile_03.png" alt="Mobile view" width="300">

</div>


## Requirements

- Node.js 22 or newer and npm
- Docker Desktop (optional, for the container setup)
- A GitHub repository with Actions enabled

## Configure

Copy `.env.example` to `.env` and set the repository to monitor:

```env
GITHUB_OWNER=your-github-username
GITHUB_REPO=your-repository
GITHUB_TOKEN=
PORT=4000
```

`GITHUB_TOKEN` is optional for public repositories. Use a fine-grained personal access token with read access to repository metadata and Actions for private repositories.

## Run locally

```powershell
Copy-Item .env.example .env
# Edit .env and set GITHUB_OWNER and GITHUB_REPO.
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The Vite development server proxies API requests to Express on port 4000.

To run the production build locally:

```powershell
npm run build
npm start
```

Then open [http://localhost:4000](http://localhost:4000).

## Run with Docker Compose

Create and edit `.env` as above, then:

```powershell
docker compose up --build
```

Open [http://localhost:4000](http://localhost:4000). Stop it with `Ctrl+C`, or run `docker compose down` in another terminal.

## Tests

```powershell
npm test
```

## Push to GitHub

Create an empty repository at `https://github.com/varshithan01/build-monitor` (do not initialize it with a README, license, or `.gitignore`), then run these commands from `D:\CICD`:

```powershell
git init
git add .
git commit -m "Build GitHub Actions monitor dashboard"
git branch -M main
git remote add origin https://github.com/varshithan01/build-monitor.git
git push -u origin main
```

If this folder already has a Git remote, inspect it with `git remote -v` and update it with `git remote set-url origin https://github.com/varshithan01/build-monitor.git` instead of adding a second `origin`. GitHub authentication is handled by your configured Git credential manager or `gh` CLI.
