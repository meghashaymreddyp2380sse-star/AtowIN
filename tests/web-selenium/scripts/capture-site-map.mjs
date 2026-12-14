import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Builder, By, until } from "selenium-webdriver";
import chrome from "selenium-webdriver/chrome.js";
import { config } from "../config/env.js";

const routes = [
  ["landing", "/"],
  ["privacy", "/privacy"],
  ["terms", "/terms"],
  ["login", "/login"],
  ["signup", "/signup"],
  ["phone-verify", "/verify-phone"],
  ["recovery", "/recovery"],
  ["session-expired", "/session-expired"],
  ["onboarding", "/onboarding"],
  ["error", "/404"],
  ["home-map", "/app"],
  ["choose-service", "/app/service"],
  ["tow-request", "/app/tow"],
  ["fuel-request", "/app/fuel"],
  ["price-estimate", "/app/estimate"],
  ["finding-provider", "/app/searching"],
  ["live-tracking", "/app/tracking"],
  ["provider-details", "/app/provider"],
  ["payment", "/app/payment"],
  ["trip-complete", "/app/complete"],
  ["order-history", "/app/orders"],
  ["order-detail", "/app/orders/site-map-sample"],
  ["saved-items", "/app/saved"],
  ["kyc-upload", "/provider/kyc"],
  ["verification-status", "/provider/verification"],
  ["provider-home", "/provider"],
  ["incoming-job", "/provider/incoming"],
  ["active-navigation", "/provider/job"],
  ["job-completion", "/provider/complete"],
  ["earnings", "/provider/earnings"],
  ["payouts", "/provider/payouts"],
  ["job-history", "/provider/history"],
  ["admin-dashboard", "/admin"],
  ["provider-approvals", "/admin/providers"],
  ["admin-live-map", "/admin/map"],
  ["pricing-zones", "/admin/pricing"],
  ["user-management", "/admin/users"],
  ["disputes", "/admin/disputes"],
  ["profile", "/profile"],
  ["settings", "/settings"],
  ["notifications", "/notifications"],
  ["support", "/support"],
  ["food-hub", "/food"],
  ["restaurants", "/food/restaurants"],
  ["menu", "/food/menu"],
  ["instamart", "/food/instamart"],
  ["cart", "/food/cart"],
  ["swiggy-tracking", "/food/tracking"],
];
const outDir = join(process.cwd(), "docs", "site-map", "screenshots");
mkdirSync(outDir, { recursive: true });
const options = new chrome.Options().addArguments(
  "--headless=new",
  "--no-sandbox",
  "--disable-dev-shm-usage",
  "--window-size=1440,1000",
);
const driver = await new Builder()
  .forBrowser("chrome")
  .setChromeOptions(options)
  .build();
await driver.manage().setTimeouts({ pageLoad: 20000, script: 10000 });
const rows = [];
try {
  for (const [id, path] of routes) {
    await driver.get(`${config.baseUrl}${path}`);
    await driver.wait(
      async () =>
        ((await driver.findElement(By.css("body")).getText()) || "").length >
        12,
      8000,
    );
    if (path.startsWith("/admin"))
      await driver.wait(
        until.elementLocated(
          By.xpath("//h1[contains(.,'Admin access required')]"),
        ),
        8000,
      );
    if (path === "/onboarding")
      await driver.wait(until.elementLocated(By.css(".placeholder h1")), 8000);
    const text = await driver.findElement(By.css("body")).getText();
    const heading = (await driver.findElements(By.css("h1")))[0];
    const title = heading ? await heading.getText() : "No page heading";
    const controls = await driver.executeScript(
      `return [...document.querySelectorAll('button,a,input,select,textarea')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height}).map(e=>e.getAttribute('aria-label')||e.innerText||e.labels?.[0]?.innerText||e.placeholder||e.tagName.toLowerCase()).filter(Boolean).slice(0,12)`,
    );
    const filename = `${id}.png`;
    writeFileSync(
      join(outDir, filename),
      Buffer.from(await driver.takeScreenshot(), "base64"),
    );
    rows.push({
      id,
      path,
      title: title || text.slice(0, 60).replaceAll("\n", " "),
      controls: controls.join(", ") || "No interactive controls",
      filename,
    });
    console.log(`Captured ${id}: ${title}`);
  }
} finally {
  await driver.quit();
}
const escapeHTML = (value) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
writeFileSync(
  join(process.cwd(), "docs", "SITE_MAP.html"),
  `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>AtowIN · Route review</title><style>body{background:#faf7ef;color:#191919;font:16px system-ui;margin:4%}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,350px),1fr));gap:24px}article{background:white;padding:18px;border-top:4px solid #ff5224}img{width:100%}a{color:#91320a}small{font:14px monospace}</style><h1>AtowIN · 48 route captures</h1><p>Signed out · ${new Date().toISOString()} · Select a screenshot to enlarge. Protected routes show the access gate. A visible heading does not establish feature completion.</p><main>${rows.map((r) => `<article><small>${r.id}</small><h2>${escapeHTML(r.title)}</h2><a href="site-map/screenshots/${r.filename}"><img loading="lazy" alt="${r.id}" src="site-map/screenshots/${r.filename}"></a><a href="${config.baseUrl}${r.path}">${r.path}</a></article>`).join("")}</main>`,
);
const table = rows
  .map(
    (r) =>
      `| ${r.id} | [${r.path}](${config.baseUrl}${r.path}) | ${r.title.replace(/\s+/g, " ").replaceAll("|", "/")} | ${r.controls.replace(/\s+/g, " ").replaceAll("|", "/")} | ![${r.id}](site-map/screenshots/${r.filename}) |`,
  )
  .join("\n");
writeFileSync(
  join(process.cwd(), "docs", "SITE_MAP.md"),
  `# AtowIN interface sitemap\n\nLive screen inventory captured against ${config.baseUrl} at ${new Date().toISOString()}. Screenshots are viewport captures from the deployed HTTPS app. Admin/customer/provider restricted views are captured in the signed-out state unless a role session is supplied. Swiggy screens remain hidden while its feature flag is off.\n\n| Screen ID | Route | Visible heading | Visible controls | Screenshot |\n|---|---|---|---|---|\n${table}\n\n## Notes\n\n- Screens marked with placeholder copy are route previews, not implemented workflows.\n- Google authentication requires a real test account; this automation does not attempt to automate the Google login form.\n- Service payments use AtowIN credits. Screenshots do not verify settlement.\n`,
);
