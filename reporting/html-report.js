import fs from "node:fs";
const r = JSON.parse(
  fs.readFileSync(process.argv[2] || "results.json", "utf8"),
);
const data = JSON.stringify(r.tests || []).replaceAll("<", "\\u003c");
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const rows = (r.tests || [])
  .map(
    (x) =>
      `<tr data-status="${esc(x.status)}" data-category="${esc(x.category)}"><td>${esc(x.id)}</td><td>${esc(x.title)}</td><td>${esc(x.category)}</td><td>${esc(x.status)}</td><td>${esc(x.durationMs)}</td><td>${esc(x.error)}</td></tr>`,
  )
  .join("");
const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>AtowIN Test Report</title><style>body{font:14px system-ui;background:#f1ede2;color:#111;margin:2rem}header{border-bottom:2px solid;padding-bottom:1rem}input,select{padding:.7rem;margin:1rem .5rem 1rem 0;background:transparent;border:1px solid}table{border-collapse:collapse;width:100%}th,td{text-align:left;border-bottom:1px solid #aaa;padding:.65rem}th{position:sticky;top:0;background:#f1ede2}.passed{color:#176834}.failed{color:#a3210a}body.dark{background:#111;color:#eee}body.dark th{background:#111}</style><header><h1>AtowIN automation report</h1><p>Build ${esc(r.buildNumber)} · ${esc(r.date)} · ${esc(r.deployableStatus)}</p></header><input id="q" placeholder="Search test ID or title"><select id="f"><option value="">All statuses</option><option>passed</option><option>failed</option><option>skipped</option></select><button onclick="document.body.classList.toggle('dark')">Toggle theme</button><p>${(r.tests || []).length} tests</p><table><thead><tr><th>ID</th><th>Title</th><th>Category</th><th>Status</th><th>Duration</th><th>Error</th></tr></thead><tbody>${rows}</tbody></table><script>const q=document.querySelector('#q'),f=document.querySelector('#f');function filter(){for(const r of document.querySelectorAll('tbody tr'))r.hidden=!(r.innerText.toLowerCase().includes(q.value.toLowerCase())&&(!f.value||r.dataset.status===f.value))}q.oninput=f.onchange=filter;</script>`;
fs.writeFileSync(process.argv[3] || "execution-report.html", html);
