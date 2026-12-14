import fs from "node:fs";
import { execFileSync } from "node:child_process";
const {
  GITHUB_REPOSITORY: repo,
  GH_TOKEN: token,
  GITHUB_RUN_NUMBER: build,
} = process.env;
const dir = "web-app/dist/reports";
fs.mkdirSync(dir, { recursive: true });
const res = await fetch(
  "https://api.github.com/repos/" +
    repo +
    "/actions/artifacts?name=pages-history&per_page=100",
  { headers: { Authorization: "Bearer " + token } },
);
if (!res.ok) throw Error("Cannot retrieve report archives: " + res.status);
const previous = (await res.json()).artifacts.find(
  (a) =>
    !a.expired &&
    a.workflow_run?.head_branch === "main" &&
    a.workflow_run?.head_repository_id === a.workflow_run?.repository_id,
);
if (previous) {
  const zip = await fetch(previous.archive_download_url, {
    headers: { Authorization: "Bearer " + token },
  });
  if (!zip.ok) throw Error("History download failed");
  fs.writeFileSync("history.zip", new Uint8Array(await zip.arrayBuffer()));
  execFileSync("unzip", ["-q", "history.zip", "-d", dir]);
}
if (fs.existsSync("android-results")) {
  const out = dir + "/history/build-" + build.padStart(3, "0");
  fs.mkdirSync(out + "/logs", { recursive: true });
  fs.writeFileSync(
    out + "/execution-report.html",
    fs
      .readFileSync("android-results/HTML/execution-report.html", "utf8")
      .replaceAll("../Screenshots/", "screenshots/"),
  );
  if (fs.existsSync("android-results/Screenshots"))
    fs.cpSync("android-results/Screenshots", out + "/screenshots", {
      recursive: true,
      force: true,
    });
  fs.copyFileSync("android-results/Summary/summary.md", out + "/summary.md");
  fs.copyFileSync(
    "android-results/Logs/tests.jsonl",
    out + "/logs/tests.jsonl",
  );
  fs.rmSync(dir + "/latest", { recursive: true, force: true });
  fs.cpSync(out, dir + "/latest", { recursive: true });
}
