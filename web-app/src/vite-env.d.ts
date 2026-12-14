/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly VITE_ENABLE_SWIGGY?: string;
  readonly VITE_ENABLE_FUEL_DELIVERY?: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
