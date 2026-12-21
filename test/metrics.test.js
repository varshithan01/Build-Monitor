const test = require("node:test");
const assert = require("node:assert/strict");
const { calculateStats, createApp, normalizeRun } = require("../server/app");

test("normalizes workflow run details and calculates completed duration", () => {
  const run = normalizeRun({
    id: 12,
    run_number: 4,
    name: "CI",
    status: "completed",
    conclusion: "success",
    created_at: "2026-01-01T10:00:00Z",
    run_started_at: "2026-01-01T10:00:05Z",
    updated_at: "2026-01-01T10:01:35Z",
    html_url: "https://github.com/acme/app/actions/runs/12",
  });

  assert.equal(run.id, 12);
  assert.equal(run.durationSeconds, 90);
  assert.equal(run.htmlUrl, "https://github.com/acme/app/actions/runs/12");
});

test("calculates pass rate from completed runs and ignores unknown durations", () => {
  const stats = calculateStats([
    { status: "completed", conclusion: "success", durationSeconds: 30 },
    { status: "completed", conclusion: "failure", durationSeconds: 90 },
    { status: "in_progress", conclusion: null, durationSeconds: null },
    { status: "completed", conclusion: "cancelled", durationSeconds: null },
  ]);

  assert.deepEqual(stats, {
    totalRuns: 4,
    completedRuns: 3,
    successfulRuns: 1,
    passRate: 33,
    averageDurationSeconds: 60,
  });
});

test("metrics endpoint returns recent runs, stats, and completed failures", async (t) => {
  const fetchCalls = [];
  const app = createApp({
    owner: "acme",
    repo: "app",
    token: "test-token",
    fetchImpl: async (url, options) => {
      fetchCalls.push({ url, options });
      return {
        ok: true,
        json: async () => ({
          workflow_runs: [
            {
              id: 1,
              run_number: 1,
              name: "CI",
              status: "completed",
              conclusion: "failure",
              created_at: "2026-01-01T10:00:00Z",
              run_started_at: "2026-01-01T10:00:00Z",
              updated_at: "2026-01-01T10:00:40Z",
              html_url: "https://github.com/acme/app/actions/runs/1",
            },
            {
              id: 2,
              run_number: 2,
              name: "CI",
              status: "in_progress",
              conclusion: null,
              created_at: "2026-01-01T11:00:00Z",
              run_started_at: "2026-01-01T11:00:00Z",
              updated_at: "2026-01-01T11:00:00Z",
              html_url: "https://github.com/acme/app/actions/runs/2",
            },
          ],
        }),
      };
    },
  });
  const server = app.listen(0);
  t.after(() => server.close());
  const { port } = server.address();

  const response = await fetch(`http://127.0.0.1:${port}/api/metrics`);
  const payload = await response.json();

  assert.equal(response.status, 200);
  assert.equal(payload.repository, "acme/app");
  assert.equal(payload.runs.length, 2);
  assert.equal(payload.stats.passRate, 0);
  assert.equal(payload.failures.length, 1);
  assert.match(fetchCalls[0].url, /per_page=100$/);
  assert.equal(fetchCalls[0].options.headers.Authorization, "Bearer test-token");
});

test("metrics endpoint reports missing repository configuration", async (t) => {
  const server = createApp({ fetchImpl: () => assert.fail("GitHub should not be called") }).listen(0);
  t.after(() => server.close());
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/metrics`);
  const payload = await response.json();

  assert.equal(response.status, 500);
  assert.match(payload.error, /GITHUB_OWNER and GITHUB_REPO/);
});
