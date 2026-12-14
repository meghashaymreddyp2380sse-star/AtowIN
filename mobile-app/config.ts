import productConfig from "../product.config.json";
import Constants from "expo-constants";
export const RUNTIME_CONFIG = {
  appName: Constants.expoConfig?.extra?.appName ?? productConfig.name,
  city: Constants.expoConfig?.extra?.city ?? productConfig.city,
  enableFuelDelivery:
    Constants.expoConfig?.extra?.enableFuelDelivery ??
    productConfig.enableFuelDelivery,
  enableSwiggy:
    Constants.expoConfig?.extra?.enableSwiggy ?? productConfig.enableSwiggy,
  googleWebClientId: Constants.expoConfig?.extra?.googleWebClientId ?? "",
  supabaseUrl: Constants.expoConfig?.extra?.supabaseUrl ?? "",
  supabaseAnonKey: Constants.expoConfig?.extra?.supabaseAnonKey ?? "",
} as const;
