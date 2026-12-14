import { Link, usePathname } from "expo-router";
import { Pressable, ScrollView, Text, View, StyleSheet } from "react-native";
import { SCREEN_DEFINITIONS } from "../../packages/shared/src/screens";
import { RUNTIME_CONFIG } from "../config";

export default function MappedScreen() {
  const pathname = usePathname();
  const screen =
    SCREEN_DEFINITIONS.find((x) => x.path === pathname) ??
    (pathname.startsWith("/app/orders/")
      ? SCREEN_DEFINITIONS.find((x) => x.id === "order-detail")
      : undefined);
  const hidden =
    !screen ||
    (screen.role.includes("Swiggy") && !RUNTIME_CONFIG.enableSwiggy) ||
    (screen.id === "fuel-request" && !RUNTIME_CONFIG.enableFuelDelivery);
  if (hidden)
    return (
      <View style={s.page}>
        <Text style={s.brand}>{RUNTIME_CONFIG.appName}</Text>
        <Text style={s.kicker}>404 / ERROR</Text>
        <Text style={s.heading}>We can’t find that page.</Text>
        <Link href="/" style={s.link}>
          Back to home
        </Link>
      </View>
    );
  const title = screen.name,
    role = screen.role;
  return (
    <ScrollView style={s.page} contentContainerStyle={s.content}>
      <Text style={s.brand}>{RUNTIME_CONFIG.appName}</Text>
      <Text style={s.kicker}>{role.toUpperCase()}</Text>
      <Text style={s.heading}>{title}</Text>
      <Text style={s.body}>
        Continue with clear steps. Your request details are reviewed before
        anything is confirmed.
      </Text>
      {screen.id === "fuel-request" && (
        <Text accessibilityLabel="Choose fuel details" style={s.body}>
          Select petrol or diesel and the amount you need.
        </Text>
      )}
      {screen.id === "tow-request" && (
        <Text accessibilityLabel="Choose tow destination" style={s.body}>
          Add where your vehicle should go.
        </Text>
      )}
      {role.includes("Swiggy") && (
        <Text
          accessibilityLabel="Powered by Swiggy attribution"
          style={s.attribution}
        >
          Powered by Swiggy
        </Text>
      )}
      {screen.id === "landing" ? (
        <Link href="/request" asChild>
          <Pressable
            accessibilityLabel="Get help now"
            testID="get-help-now"
            style={s.button}
          >
            <Text style={s.buttonText}>Get help now →</Text>
          </Pressable>
        </Link>
      ) : (
        <Link href="/" asChild>
          <Pressable
            accessibilityLabel={`Continue from ${title}`}
            testID={`continue-${screen.id}`}
            style={s.button}
          >
            <Text style={s.buttonText}>Continue →</Text>
          </Pressable>
        </Link>
      )}
      <Link href="/" style={s.link}>
        ← Back to home
      </Link>
    </ScrollView>
  );
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#F1EDE2" },
  content: { padding: 24, paddingTop: 58, minHeight: "100%" },
  brand: {
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -1.5,
    marginBottom: 44,
  },
  kicker: { fontSize: 10, letterSpacing: 1, color: "#333" },
  heading: {
    fontFamily: "serif",
    fontSize: 54,
    lineHeight: 56,
    marginTop: 18,
    color: "#111",
  },
  body: {
    fontSize: 14,
    lineHeight: 22,
    color: "#555",
    marginTop: 15,
    maxWidth: 390,
  },
  button: {
    backgroundColor: "#FF4B1F",
    paddingHorizontal: 18,
    minHeight: 54,
    justifyContent: "center",
    marginTop: 30,
    maxWidth: 290,
  },
  buttonText: { fontSize: 15, fontWeight: "700", color: "#111" },
  link: {
    marginTop: 22,
    color: "#111",
    fontSize: 13,
    textDecorationLine: "underline",
  },
  attribution: {
    marginTop: 18,
    fontSize: 11,
    fontWeight: "700",
    color: "#111",
  },
});
