import fs from "node:fs";
import path from "node:path";

const jobs = JSON.parse(process.env.JOBS);
const root = "bundle";
fs.mkdirSync(root, { recursive: true });
const missing = [];
function read(file, required) {
  const target = path.join(root, file);
  if (fs.existsSync(target)) return fs.readFileSync(target, "utf8");
  if (required) missing.push(file);
  return "";
}
const success = (id) => jobs[id].result === "success";
const lines = [
  "# AtowIN · Automated testing and reports",
  "[Live site](" +
    process.env.BASE_URL +
    ") · [Run details](" +
    process.env.GITHUB_SERVER_URL +
    "/" +
    process.env.GITHUB_REPOSITORY +
    "/actions/runs/" +
    process.env.GITHUB_RUN_ID +
    ")",
  "Commit `" + process.env.GITHUB_SHA + "`",
  "## Jobs",
  [
    "| Job | Status |",
    "| --- | --- |",
    ...Object.entries({
      build: "Build, types and unit tests",
      deploy: "GitHub Pages",
      selenium: "Live Selenium",
      load: "Isolated API load",
      scans: "Security review",
      android: "Appium",
      publish: "Android report hosting",
    }).map(
      ([id, label]) =>
        "| " +
        label +
        " | " +
        (id === "selenium" && success(id) && jobs[id].outputs?.live !== "true"
          ? "skipped (no deployment)"
          : jobs[id].result) +
        " |",
    ),
  ].join("\n"),
  "## Test evidence",
];
for (const suite of ["shared", "web"]) {
  const raw = read("unit-results/" + suite + ".json", success("build"));
  if (raw) {
    const stats = JSON.parse(raw);
    lines.push(
      suite +
        " unit tests — " +
        stats.numPassedTests +
        "/" +
        stats.numTotalTests +
        " passed",
    );
  }
}
for (const [id, dir, label] of [
  ["selenium", "web-test-results", "Selenium"],
  ["android", "android-results", "Appium"],
]) {
  const required =
    success(id) && (id !== "selenium" || jobs[id].outputs?.live === "true");
  const log = read(dir + "/Logs/tests.jsonl", required);
  if (log.trim()) {
    const tests = log
      .trim()
      .split("\n")
      .map((row) => JSON.parse(row));
    lines.push(
      label +
        " — " +
        tests.filter((t) => t.status === "passed").length +
        "/" +
        tests.length +
        " passed. See `" +
        dir +
        "/HTML/execution-report.html` and `" +
        dir +
        "/Excel/Automation_Test_Report.xlsx`.",
    );
    for (const t of tests)
      if (
        t.image &&
        !fs.existsSync(path.join(root, dir, "Screenshots", t.image))
      )
        missing.push(dir + "/Screenshots/" + t.image);
  }
  if (required)
    for (const file of [
      "Excel/Automation_Test_Report.xlsx",
      "HTML/execution-report.html",
      "Summary/summary.md",
    ])
      if (!fs.existsSync(path.join(root, dir, file)))
        missing.push(dir + "/" + file);
}
const metrics = read("load-results/metrics.json", success("load"));
if (metrics) {
  const {
    http_reqs: req,
    http_req_duration: ms,
    http_req_failed: fail,
  } = JSON.parse(metrics).metrics;
  lines.push(
    "### Pricing reads · 100 users for 60 seconds",
    req.count +
      " requests · " +
      req.rate.toFixed(2) +
      " requests/s · " +
      (fail.value * 100).toFixed(2) +
      "% HTTP failures",
    "Latency in milliseconds — min " +
      ms.min.toFixed(2) +
      ", average " +
      ms.avg.toFixed(2) +
      ", max " +
      ms.max.toFixed(2) +
      ", p95 " +
      ms["p(95)"].toFixed(2),
  );
}
if (success("scans")) {
  read("security-review/trivy-results.txt", true);
  lines.push(
    "Security scan output is in `security-review/trivy-results.txt`. Review the findings even if the job succeeded.",
  );
}
if (missing.length) {
  lines.push("Missing evidence: " + missing.join(", "));
  process.exitCode = 1;
}
const report = lines.join("\n\n") + "\n\n";
fs.writeFileSync("bundle/README.md", report);
fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
