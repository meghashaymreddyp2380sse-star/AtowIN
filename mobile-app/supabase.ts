import "react-native-url-polyfill/auto";
import * as SecureStore from "expo-secure-store";
import { createClient } from "@supabase/supabase-js";
import { RUNTIME_CONFIG } from "./config";

export const mobileSupabase =
  RUNTIME_CONFIG.supabaseUrl && RUNTIME_CONFIG.supabaseAnonKey
    ? createClient(RUNTIME_CONFIG.supabaseUrl, RUNTIME_CONFIG.supabaseAnonKey, {
        auth: {
          storage: {
            getItem: SecureStore.getItemAsync,
            setItem: SecureStore.setItemAsync,
            removeItem: SecureStore.deleteItemAsync,
          },
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
        },
      })
    : null;
