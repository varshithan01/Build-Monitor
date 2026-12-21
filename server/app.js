const path = require("node:path");
const express = require("express");

const GITHUB_API_URL = "https://api.github.com";

function normalizeRun(run) {
  const start = run.run_started_at ? Date.parse(run.run_started_at) : NaN;
  const end = run.updated_at ? Date.parse(run.updated_at) : NaN;
  const durationSeconds =
    run.status === "completed" && Number.isFinite(start) && Number.isFinite(end) && end >= start
      ? Math.round((end - start) / 1000)
      : null;

  return {
    id: run.id,
    runNumber: run.run_number,
    name: run.name,
    status: run.status,
    conclusion: run.conclusion,
    createdAt: run.created_at,
    htmlUrl: run.html_url,
    durationSeconds,
  };
}

function calculateStats(runs) {
  const completedRuns = runs.filter((run) => run.status === "completed");
  const successfulRuns = completedRuns.filter((run) => run.conclusion === "success").length;
  const durations = completedRuns
    .map((run) => run.durationSeconds)
    .filter((duration) => Number.isFinite(duration));

  return {
    totalRuns: runs.length,
    completedRuns: completedRuns.length,
    successfulRuns,
    passRate: completedRuns.length ? Math.round((successfulRuns / completedRuns.length) * 100) : 0,
    averageDurationSeconds: durations.length
      ? Math.round(durations.reduce((total, duration) => total + duration, 0) / durations.length)
      : null,
  };
}

function createApp({ owner, repo, token, fetchImpl = globalThis.fetch, clientDist = path.resolve(__dirname, "../client/dist") }) {
  const app = express();

  app.get("/api/metrics", async (_request, response) => {
    if (!owner || !repo) {
      return response.status(500).json({
        error: "GitHub repository is not configured. Set GITHUB_OWNER and GITHUB_REPO in your .env file.",
      });
    }

    try {
      const headers = {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "build-monitor",
      };
      if (token) headers.Authorization = `Bearer ${token}`;

      const apiResponse = await fetchImpl(
        `${GITHUB_API_URL}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/actions/runs?per_page=100`,
        { headers },
      );

      if (!apiResponse.ok) {
        const statusMessage =
          apiResponse.status === 401 || apiResponse.status === 403
            ? "GitHub rejected the request. Check your token and repository access."
            : apiResponse.status === 404
              ? "Repository not found. Check GITHUB_OWNER and GITHUB_REPO."
              : `GitHub API request failed with status ${apiResponse.status}.`;
        return response.status(apiResponse.status === 404 ? 404 : 502).json({ error: statusMessage });
      }

      const payload = await apiResponse.json();
      const runs = (payload.workflow_runs || []).map(normalizeRun);
      const failures = runs
        .filter((run) => run.status === "completed" && run.conclusion && run.conclusion !== "success")
        .slice(0, 8);

      return response.json({
        repository: `${owner}/${repo}`,
        fetchedAt: new Date().toISOString(),
        runs: runs.slice(0, 30).reverse(),
        failures,
        stats: calculateStats(runs),
      });
    } catch (error) {
      console.error("Failed to fetch GitHub Actions runs:", error.message);
      return response.status(502).json({ error: "Could not reach the GitHub API. Check the server connection and try again." });
    }
  });

  app.use(express.static(clientDist));
  app.get("*", (_request, response) => {
    response.sendFile(path.join(clientDist, "index.html"), (error) => {
      if (error) response.status(404).send("Dashboard build not found. Run `npm run build` first.");
    });
  });

  return app;
}

module.exports = { calculateStats, createApp, normalizeRun };
