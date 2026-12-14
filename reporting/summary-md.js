import fs from "node:fs";
const r = JSON.parse(
  fs.readFileSync(process.argv[2] || "results.json", "utf8"),
);
const status = JSON.parse(
  fs.readFileSync(process.argv[3] || "deployable-status.json", "utf8"),
);
const tests = r.tests || [],
  passed = tests.filter((x) => x.status === "passed").length,
  failed = tests.filter((x) => x.status === "failed").length,
  skipped = tests.filter((x) => x.status === "skipped").length;
const total = tests.length,
  rate = total ? ((passed / total) * 100).toFixed(1) : "0.0";
const text = `# Live E2E Test Summary\n\nDeployment URL: ${r.deploymentUrl || "not deployed"}\nBuild: ${r.buildNumber || "local"} · Date: ${r.date || new Date().toISOString()}\n\n| Total | Passed | Failed | Skipped | Pass Rate |\n|---:|---:|---:|---:|---:|\n| ${total} | ${passed} | ${failed} | ${skipped} | ${rate}% |\n\n## Load Test\nRPS: ${r.load?.rps ?? "n/a"} · Avg: ${r.load?.avgMs ?? "n/a"} ms · Min: ${r.load?.minMs ?? "n/a"} ms · Max: ${r.load?.maxMs ?? "n/a"} ms · p95: ${r.load?.p95Ms ?? "n/a"} ms · p99: ${r.load?.p99Ms ?? "n/a"} ms · Errors: ${r.load?.errorRate ?? "n/a"}\n\n## Security\nCritical: ${r.security?.critical ?? "n/a"} · High: ${r.security?.high ?? "n/a"} · Medium: ${r.security?.medium ?? "n/a"} · Low: ${r.security?.low ?? "n/a"}\n\n## Deployable status: ${status.status}\n${status.reasons.map((x) => "- " + x).join("\n") || "All configured checks met."}\n`;
fs.writeFileSync(process.argv[4] || "summary.md", text);
if (process.env.GITHUB_STEP_SUMMARY)
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, text);
