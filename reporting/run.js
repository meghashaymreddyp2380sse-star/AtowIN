import { root, prepare } from "./evidence.js";
import fs from "node:fs";
import path from "node:path";
import ExcelJS from "exceljs";
const [platform, stage] = process.argv.slice(2);
if (!["web", "android"].includes(platform))
  throw Error("Choose web or android");
const file = (...p) => path.join(root, ...p);
const log = file("Logs", "tests.jsonl");
prepare();
if (stage === "init") {
  fs.writeFileSync(log, "");
  for (const name of fs.readdirSync(file("Screenshots")))
    if (name.endsWith(".png")) fs.unlinkSync(file("Screenshots", name));
  process.exit(0);
}
const web = platform === "web";
const rows = fs.existsSync(log)
  ? fs
      .readFileSync(log, "utf8")
      .trim()
      .split("\n")
      .filter(Boolean)
      .map((x) => JSON.parse(x))
  : [];
const title = web
  ? "Live GitHub Pages E2E Test Summary"
  : "Android Appium Test Summary";
const build = process.env.GITHUB_RUN_NUMBER || "local";
const url = process.env.BASE_URL || "";
const report = url + "reports/latest/execution-report.html";
const failed = rows.filter((r) => r.status === "failed");
const passed = rows.filter((r) => r.status === "passed").length;
const incomplete =
  rows.length < (web ? 100 : 3) ||
  rows.some((r) => !r.image) ||
  new Set(rows.map((r) => r.title)).size !== rows.length;
const problem = incomplete
  ? "Incomplete evidence or suite. Check runner logs."
  : stage === "failure"
    ? "Runner failed. Check execution logs."
    : "";
const stats = [
  ["Build Number", build],
  ["Execution Date", new Date().toISOString()],
  [web ? "Deployment URL" : "Report URL", web ? url : report],
  ["Total Tests", rows.length],
  ["Passed", passed],
  ["Failed", failed.length],
  ["Skipped", rows.length - failed.length - passed],
  [
    web ? "Pass Percentage" : "Pass Rate",
    rows.length ? ((passed * 100) / rows.length).toFixed(2) + "%" : "N/A",
  ],
];
const esc = (x) =>
  String(x ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const summary = [
  "# " + title,
  ...stats.map(([k, v]) => k + ": " + v),
  problem,
  "## Failed Tests",
  ...failed.map((r) => "- " + esc(r.title) + " — " + esc(r.reason)),
  failed.length ? "" : "None recorded",
].join("\n\n");
fs.writeFileSync(file("Summary", "summary.md"), summary);
if (process.env.GITHUB_STEP_SUMMARY)
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + "\n");
const wb = new ExcelJS.Workbook();
const overview = wb.addWorksheet("Summary");
overview.addRows([...stats, ["Runner", problem || "Completed"]]);
const sheet = wb.addWorksheet("Tests");
sheet.addRow(["Test", "Result", "Failure reason", "Screenshot"]);
for (const r of rows) sheet.addRow([r.title, r.status, r.reason, r.image]);
for (const s of wb.worksheets) {
  s.getRow(1).font = { bold: true };
  s.views = [{ state: "frozen", ySplit: 1 }];
  s.columns.forEach((c, i) => {
    c.width = i === 1 && s === sheet ? 15 : 60;
    c.alignment = { wrapText: true };
  });
}
await wb.xlsx.writeFile(file("Excel", "Automation_Test_Report.xlsx"));
const html =
  '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>' +
  title +
  "</title><style>body{font:16px system-ui;color:#132536;margin:4%}table{border-collapse:collapse;width:100%}td,th{padding:10px;border-bottom:1px solid #ccd;text-align:left}th{background:#132536;color:white}.failed{color:#a21515}.passed{color:#086443}pre{white-space:pre-wrap}</style><h1>" +
  title +
  "</h1><pre>" +
  esc(summary.split("## Failed Tests")[0].slice(title.length + 2)) +
  "</pre><table><tr><th>Test<th>Result<th>Failure reason<th>Evidence</tr>" +
  rows
    .map(
      (r) =>
        "<tr><td>" +
        esc(r.title) +
        '<td class="' +
        r.status +
        '">' +
        esc(r.status) +
        "<td>" +
        esc(r.reason) +
        "<td>" +
        (r.image
          ? '<a href="../Screenshots/' + r.image + '">Screenshot</a>'
          : "Unavailable") +
        "</tr>",
    )
    .join("") +
  "</table>";
fs.writeFileSync(file("HTML", "execution-report.html"), html);
if (problem || passed !== rows.length) process.exitCode = 1;
