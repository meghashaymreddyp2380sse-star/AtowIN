export const config = {
  runner: "local",
  specs: ["../specs/**/*.spec.js"],
  maxInstances: 1,
  logLevel: "warn",
  framework: "mocha",
  reporters: ["spec"],
  mochaOpts: { timeout: 60000 },
  services: [],
  hostname: "127.0.0.1",
  port: 4723,
  path: "/",
  capabilities: [
    {
      platformName: "Android",
      "appium:automationName": "UiAutomator2",
      "appium:deviceName":
        process.env.ANDROID_DEVICE_NAME || "Android Emulator",
      "appium:platformVersion": process.env.ANDROID_PLATFORM_VERSION || "14",
      "appium:app": process.env.APK_PATH,
      "appium:appPackage": "in.atowin.app",
      "appium:appActivity": ".MainActivity",
      "appium:noReset": false,
      "appium:newCommandTimeout": 120,
    },
  ],
};
if (!process.env.APK_PATH) throw new Error("APK_PATH is required.");
