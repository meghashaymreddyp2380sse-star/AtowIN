describe("Android application startup", () => {
  it("AND-SMOKE-001 opens the landing screen", async () => {
    const brand = await $("~ATOWIN");
    await brand.waitForDisplayed({ timeout: 30000 });
  });
  it("AND-FUNC-001 opens the service choice screen", async () => {
    const cta = await $("~Get help now");
    await cta.click();
    const tow = await $("~Request towing");
    await tow.waitForDisplayed({ timeout: 10000 });
  });
  it("AND-UIUX-001 exposes labelled service actions", async () => {
    await expect(await $("~Request towing")).toBeDisplayed();
    await expect(await $("~Request fuel delivery")).toBeDisplayed();
  });
});
