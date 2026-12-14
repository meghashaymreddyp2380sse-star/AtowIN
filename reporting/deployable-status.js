import fs from "node:fs";
const input = JSON.parse(
  fs.readFileSync(process.argv[2] || "results.json", "utf8"),
);
const t = JSON.parse(
  fs.readFileSync(new URL("./thresholds.json", import.meta.url), "utf8"),
);
let status = "READY",
  reasons = [];
if (input.deploymentHttpOk === false) {
  status = "NOT READY";
  reasons.push("Deployment HTTP check failed");
}
if ((input.security?.critical || 0) > 0) {
  status = "NOT READY";
  reasons.push("Critical security findings exist");
}
if ((input.web?.passRate ?? 0) < t.webPassRateMin) {
  status = "NOT READY";
  reasons.push("Web pass rate below configured minimum");
}
if ((input.android?.passRate ?? 0) < t.androidPassRateMin) {
  status = "NOT READY";
  reasons.push("Android pass rate below configured minimum");
}
if (
  (input.load?.errorRate ?? 0) > t.load.errorRateMax ||
  (input.load?.p95Ms ?? Infinity) > t.load.p95MsMax
) {
  status = "NOT READY";
  reasons.push("Load thresholds exceeded or load data missing");
}
if (
  status === "READY" &&
  (input.web.passRate < t.warningPassRateMin ||
    input.android.passRate < t.warningPassRateMin ||
    (input.security?.high || 0) > 0)
) {
  status = "READY WITH WARNINGS";
  reasons.push("Pass rate below warning threshold or High findings exist");
}
const result = { status, reasons, thresholds: t };
fs.writeFileSync(
  process.argv[3] || "deployable-status.json",
  JSON.stringify(result, null, 2),
);
console.log(`${status}: ${reasons.join("; ") || "all configured gates met"}`);
