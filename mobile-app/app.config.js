const productConfig = require("../product.config.json");
module.exports = ({ config }) => ({
  ...config,
  name: process.env.APP_NAME || productConfig.name,
  slug: "atowin",
  scheme: "atowin",
  version: "0.1.0",
  orientation: "portrait",
  userInterfaceStyle: "automatic",
  newArchEnabled: true,
  android: { ...config.android, package: "in.atowin.app", versionCode: 1 },
  plugins: [
    "expo-router",
    "@react-native-google-signin/google-signin",
    "expo-secure-store",
  ],
  extra: {
    appName: process.env.APP_NAME || productConfig.name,
    city: process.env.LAUNCH_CITY || productConfig.city,
    enableFuelDelivery:
      process.env.ENABLE_FUEL_DELIVERY === undefined
        ? productConfig.enableFuelDelivery
        : process.env.ENABLE_FUEL_DELIVERY !== "false",
    enableSwiggy:
      process.env.ENABLE_SWIGGY === undefined
        ? productConfig.enableSwiggy
        : process.env.ENABLE_SWIGGY === "true",
    googleWebClientId: process.env.GOOGLE_WEB_CLIENT_ID || "",
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL || "",
    supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || "",
  },
});
