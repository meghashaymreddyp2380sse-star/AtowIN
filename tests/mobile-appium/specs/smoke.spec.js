const app = "in.atowin.app";
async function choose() {
  const button = await $("~Get help now");
  await button.waitForDisplayed({ timeout: 30000 });
  await button.click();
  await $("~Request towing").waitForDisplayed({ timeout: 15000 });
}
describe("Android application startup", () => {
  beforeEach(async () => {
    await browser.terminateApp(app);
    await browser.activateApp(app);
    await $("~ATOWIN").waitForDisplayed({ timeout: 30000 });
  });
  it("AND-SMOKE-001 opens the landing screen", async () => {
    await expect($("~Get help now")).toBeDisplayed();
  });
  it("AND-FUNC-001 opens the service choice screen", async () => {
    await choose();
    await expect($("~Request towing")).toBeDisplayed();
  });
  it("AND-UIUX-001 exposes labelled service actions", async () => {
    await choose();
    await expect($("~Request towing")).toBeEnabled();
    await expect($("~Request fuel delivery")).toBeDisplayed();
  });
});
