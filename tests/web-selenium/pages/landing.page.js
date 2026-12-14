export class LandingPage {
  constructor(driver, baseUrl) {
    this.driver = driver;
    this.baseUrl = baseUrl;
  }
  async open(path = "/") {
    await this.driver.get(`${this.baseUrl}${path}`);
    await this.driver.wait(
      async () =>
        (await this.driver.findElements({ css: "#root > *" })).length > 0,
      15000,
    );
  }
  async control(id) {
    return this.driver.findElement({ css: `[data-testid="${id}"]` });
  }
  async title() {
    return this.driver.getTitle();
  }
  async hasHelpAction() {
    return (
      (await this.driver.findElements({ css: '[data-testid="get-help-now"]' }))
        .length > 0
    );
  }
  async bodyText() {
    return this.driver.findElement({ css: "body" }).getText();
  }
}
