import { useState } from "react";
import { Link, router } from "expo-router";
import {
  Pressable,
  Text,
  View,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import { mobileSupabase } from "../supabase";
import { RUNTIME_CONFIG } from "../config";
if (RUNTIME_CONFIG.googleWebClientId)
  GoogleSignin.configure({ webClientId: RUNTIME_CONFIG.googleWebClientId });
export default function Login() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function signIn() {
    setError("");
    if (!RUNTIME_CONFIG.googleWebClientId || !mobileSupabase) {
      setError("Sign-in setup is incomplete.");
      return;
    }
    setBusy(true);
    try {
      await GoogleSignin.hasPlayServices({
        showPlayServicesUpdateDialog: true,
      });
      const response = await GoogleSignin.signIn();
      if (response.type === "cancelled") {
        setBusy(false);
        return;
      }
      const token = response.data.idToken;
      if (!token) throw new Error("Missing identity token");
      const { error: authError } = await mobileSupabase.auth.signInWithIdToken({
        provider: "google",
        token,
      });
      if (authError) throw authError;
      router.replace("/onboarding");
    } catch {
      setError("Google sign-in failed. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <View style={s.page}>
      <Text style={s.brand}>{RUNTIME_CONFIG.appName}</Text>
      <Text style={s.kicker}>SECURE SIGN IN</Text>
      <Text style={s.head}>Good to have you.</Text>
      <Text style={s.body}>
        Continue with your Google account to request roadside help or join as a
        provider.
      </Text>
      <Pressable
        accessibilityLabel="Continue with Google"
        testID="google-sign-in"
        disabled={busy}
        onPress={signIn}
        style={s.button}
      >
        {busy ? (
          <ActivityIndicator color="#111" />
        ) : (
          <Text style={s.buttonText}>G Continue with Google</Text>
        )}
      </Pressable>
      {error !== "" && (
        <Text accessibilityRole="alert" style={s.error}>
          {error}
        </Text>
      )}
      <Link href="/" style={s.link}>
        ← Back to home
      </Link>
    </View>
  );
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#F1EDE2", padding: 24, paddingTop: 58 },
  brand: { fontSize: 22, fontWeight: "800", marginBottom: 42 },
  kicker: { fontSize: 10, letterSpacing: 1 },
  head: { fontFamily: "serif", fontSize: 56, marginTop: 20 },
  body: {
    fontSize: 14,
    lineHeight: 22,
    color: "#555",
    marginVertical: 18,
    maxWidth: 380,
  },
  button: {
    minHeight: 54,
    borderWidth: 1,
    borderColor: "#111",
    paddingHorizontal: 17,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F1EDE2",
    marginTop: 8,
  },
  buttonText: { fontSize: 14, fontWeight: "600" },
  error: { color: "#a3210a", marginTop: 16, fontSize: 12 },
  link: { marginTop: 24, color: "#111" },
});
