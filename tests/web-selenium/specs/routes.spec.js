import { Builder } from "selenium-webdriver";
import chrome from "selenium-webdriver/chrome.js";
import { strict as assert } from "node:assert";
import { after, afterEach, before, describe, it } from "mocha";
import { record } from "../../../reporting/evidence.js";
import { config } from "../config/env.js";
import { LandingPage } from "../pages/landing.page.js";
const routes = [
  ["landing", "/", "Stuck on the"],
  ["privacy", "/privacy", "Privacy"],
  ["terms", "/terms", "Terms"],
  ["login", "/login", "Good to have you."],
  ["signup", "/signup", "Work with us."],
  ["phone-verify", "/verify-phone", "Phone verify"],
  ["recovery", "/recovery", "Account recovery help"],
  ["session-expired", "/session-expired", "Session expired"],
  ["onboarding", "/onboarding", "Good to have you."],
  ["error", "/404", "404 / Error"],
  ["home-map", "/app", "What happened?"],
  ["choose-service", "/app/service", "What happened?"],
  ["tow-request", "/app/tow", "Get roadside help"],
  ["fuel-request", "/app/fuel", "Get roadside help"],
  ["price-estimate", "/app/estimate", "Get roadside help"],
  ["finding-provider", "/app/searching", "Order history"],
  ["live-tracking", "/app/tracking", "Order history"],
  ["provider-details", "/app/provider", "Provider details / chat / call"],
  ["payment", "/app/payment", "Credit wallet"],
  ["trip-complete", "/app/complete", "Order history"],
  ["order-history", "/app/orders", "Order history"],
  ["order-detail", "/app/orders/site-map-sample", "Order history"],
  ["saved-items", "/app/saved", "Saved places and vehicles"],
  ["kyc-upload", "/provider/kyc", "Work with us."],
  ["verification-status", "/provider/verification", "PROVIDER OPERATIONS"],
  ["provider-home", "/provider", "PROVIDER OPERATIONS"],
  ["incoming-job", "/provider/incoming", "Open requests"],
  ["active-navigation", "/provider/job", "Job history"],
  ["job-completion", "/provider/complete", "Job history"],
  ["earnings", "/provider/earnings", "Earnings"],
  ["payouts", "/provider/payouts", "Earnings and payouts"],
  ["job-history", "/provider/history", "Job history"],
  ["admin-dashboard", "/admin", "Admin access required."],
  ["provider-approvals", "/admin/providers", "Admin access required."],
  ["admin-live-map", "/admin/map", "Admin access required."],
  ["pricing-zones", "/admin/pricing", "Admin access required."],
  ["user-management", "/admin/users", "Admin access required."],
  ["disputes", "/admin/disputes", "Admin access required."],
  ["profile", "/profile", "Profile"],
  ["settings", "/settings", "Settings"],
  ["notifications", "/notifications", "Notifications"],
  ["support", "/support", "Help / Support"],
  ["food-hub", "/food", "We can’t find that page"],
  ["restaurants", "/food/restaurants", "We can’t find that page"],
  ["menu", "/food/menu", "We can’t find that page"],
  ["instamart", "/food/instamart", "We can’t find that page"],
  ["cart", "/food/cart", "We can’t find that page"],
  ["swiggy-tracking", "/food/tracking", "We can’t find that page"],
];
let driver, page;
before(async () => {
  const options = new chrome.Options();
  if (process.env.CHROME_BINARY)
    options.setChromeBinaryPath(process.env.CHROME_BINARY);
  if (config.headless)
    options.addArguments(
      "--headless=new",
      "--no-sandbox",
      "--disable-dev-shm-usage",
    );
  const builder = new Builder().forBrowser("chrome").setChromeOptions(options);
  if (process.env.CHROMEDRIVER)
    builder.setChromeService(
      new chrome.ServiceBuilder(process.env.CHROMEDRIVER),
    );
  driver = await builder.build();
  page = new LandingPage(driver, config.baseUrl);
});
afterEach(async function () {
  const test = this.currentTest;
  await record(test.fullTitle(), test.state, test.err, () =>
    driver.takeScreenshot(),
  );
});
after(async () => {
  if (driver) await driver.quit();
});
for (const [layout, width, height] of [
  ["desktop", 1440, 950],
  ["phone", 390, 844],
]) {
  describe(layout, () => {
    before(async () => {
      await driver.sendDevToolsCommand("Emulation.setDeviceMetricsOverride", {
        width,
        height,
        deviceScaleFactor: 1,
        mobile: layout === "phone",
      });
    });
    for (const service of ["tow", "fuel"]) {
      it(
        "selects " + service + " and opens the correct sign-in gate",
        async () => {
          await page.open("/");
          await (await page.control("service-" + service)).click();
          assert.equal(
            await (
              await page.control("service-" + service)
            ).getAttribute("aria-pressed"),
            "true",
          );
          await (await page.control("get-help-now")).click();
          await driver.wait(
            async () =>
              (await page.bodyText()).includes(
                "Sign in with Google to continue",
              ),
            8000,
          );
          assert.equal(
            await driver.getCurrentUrl(),
            config.baseUrl + "/app/" + service,
          );
        },
      );
    }
    it("offers accessible Google login", async () => {
      await page.open("/login");
      const button = await page.control("google-sign-in");
      assert.equal(
        await button.getAttribute("aria-label"),
        "Continue with Google",
      );
      assert.ok(await button.isEnabled());
    });
    it("WEB-FUNC-001 landing exposes the primary roadside action", async () => {
      await page.open("/");
      assert.equal(await page.hasHelpAction(), true);
    });
    for (const [id, path, expected] of routes) {
      it(`${id} renders the mapped route`, async () => {
        await page.open(path);
        await driver.wait(
          async () =>
            (await page.bodyText())
              .toLowerCase()
              .includes(expected.toLowerCase()),
          5000,
          path + " missing " + expected,
        );
        const body = await page.bodyText();
        assert.equal(
          await driver.executeScript("return window.innerWidth"),
          width,
        );
        assert.ok(
          (await driver.getCurrentUrl()).startsWith(config.baseUrl + "/"),
        );
        assert.ok(body.length > 20, `${path} rendered blank`);
        assert.ok(
          body.toLowerCase().includes(expected.toLowerCase()),
          `${path} missing: ${expected}`,
        );
      });
    }
  });
}
