import fs from "node:fs";
import ExcelJS from "exceljs";
const r = JSON.parse(
  fs.readFileSync(process.argv[2] || "results.json", "utf8"),
);
const w = new ExcelJS.Workbook();
w.creator = "AtowIN automation";
const tests = r.tests || [];
const summary = w.addWorksheet("Summary");
summary.addRows([
  ["Build", r.buildNumber || ""],
  ["Date", r.date || ""],
  ["Deployable status", r.deployableStatus || "NOT READY"],
  ["Total tests", tests.length],
  ["Passed", tests.filter((x) => x.status === "passed").length],
  ["Failed", tests.filter((x) => x.status === "failed").length],
]);
for (const [name, pred] of [
  ["Web Selenium", (x) => x.platform === "web"],
  ["Android Appium", (x) => x.platform === "android"],
  ["Unit Tests", (x) => x.category === "unit"],
  ["Validation & UI/UX", (x) => ["validation", "ui/ux"].includes(x.category)],
]) {
  const s = w.addWorksheet(name);
  s.addRow([
    "ID",
    "Title",
    "Category",
    "Screen",
    "Status",
    "Duration ms",
    "Error",
  ]);
  for (const t of tests.filter(pred))
    s.addRow([
      t.id,
      t.title,
      t.category,
      t.screen,
      t.status,
      t.durationMs,
      t.error,
    ]);
  s.getRow(1).font = { bold: true };
  s.views = [{ state: "frozen", ySplit: 1 }];
}
for (const n of [
  "Load Test",
  "Security Summary",
  "Failures",
  "Screen Coverage",
  "Charts",
])
  w.addWorksheet(n);
const load = w.getWorksheet("Load Test");
load.addRows([
  ["VUs", r.load?.vus],
  ["Duration", r.load?.duration],
  ["RPS", r.load?.rps],
  ["Min ms", r.load?.minMs],
  ["Avg ms", r.load?.avgMs],
  ["Max ms", r.load?.maxMs],
  ["p95 ms", r.load?.p95Ms],
  ["p99 ms", r.load?.p99Ms],
  ["Error rate", r.load?.errorRate],
]);
const sec = w.getWorksheet("Security Summary");
sec.addRows([
  ["Critical", r.security?.critical],
  ["High", r.security?.high],
  ["Medium", r.security?.medium],
  ["Low", r.security?.low],
  ["Score", r.security?.score],
]);
await w.xlsx.writeFile(process.argv[3] || "Automation_Test_Report.xlsx");
