import { Link } from "expo-router";
import { ScrollView, Text, View, Pressable, StyleSheet } from "react-native";
import { RUNTIME_CONFIG } from "../config";
const paper = "#F1EDE2",
  ink = "#111111",
  orange = "#FF4B1F",
  blue = "#2D3BFF";
export default function Home() {
  return (
    <ScrollView style={s.page} contentContainerStyle={s.content}>
      <Text
        accessibilityLabel={RUNTIME_CONFIG.appName.toUpperCase()}
        style={s.brand}
      >
        {RUNTIME_CONFIG.appName}
      </Text>
      <Text style={s.kicker}>
        {RUNTIME_CONFIG.city.toUpperCase()} · ROADSIDE RESPONSE
      </Text>
      <Text style={s.head}>
        Stuck on the road? <Text style={{ color: orange }}>We move.</Text>
      </Text>
      <Text style={s.body}>
        A tow truck or a little fuel, right where you need it. Request help, see
        who’s coming, get back to your day.
      </Text>
      <Link href="/request" asChild>
        <Pressable
          accessibilityLabel="Get help now"
          testID="get-help-now"
          style={s.cta}
        >
          <Text style={s.ctaText}>Get help now →</Text>
        </Pressable>
      </Link>
      <View style={s.row}>
        <Text style={s.step}>01 Drop your pin</Text>
        <Text style={s.step}>02 Clear price</Text>
        <Text style={s.step}>03 Track help</Text>
      </View>
      <View
        accessible
        accessibilityLabel="Roadside assistance illustration"
        style={s.illustration}
      >
        <View style={s.sun} />
        <Text style={s.road}>◉</Text>
        <Text style={s.truck}>▰ ▰</Text>
        <Text style={s.caption}>STAY PUT. WE’RE ON IT.</Text>
      </View>
      <Link href="/login" style={s.link}>
        Continue with Google
      </Link>
      <Text style={s.footer}>OTP VERIFIED HANDOVER · BUILT FOR THE ROAD</Text>
    </ScrollView>
  );
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: paper },
  content: { padding: 24, paddingTop: 58, minHeight: "100%" },
  brand: {
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -1.5,
    color: ink,
    marginBottom: 44,
  },
  kicker: { fontSize: 10, letterSpacing: 1.1, color: ink },
  head: {
    fontFamily: "serif",
    fontSize: 61,
    lineHeight: 58,
    color: ink,
    marginTop: 20,
  },
  body: {
    fontSize: 15,
    lineHeight: 24,
    color: "#444",
    marginTop: 18,
    maxWidth: 390,
  },
  cta: {
    backgroundColor: orange,
    paddingHorizontal: 18,
    minHeight: 54,
    justifyContent: "center",
    marginTop: 24,
    maxWidth: 280,
  },
  ctaText: { fontSize: 15, fontWeight: "700", color: ink },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 30,
    borderTopWidth: 1,
    borderColor: "#1114",
    paddingTop: 16,
  },
  step: { fontSize: 10, color: ink },
  illustration: {
    height: 245,
    backgroundColor: "#E6DFCE",
    marginTop: 26,
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
  },
  sun: {
    position: "absolute",
    width: 130,
    height: 130,
    borderRadius: 100,
    backgroundColor: "#FFD400",
    right: 40,
    top: 24,
  },
  road: { fontSize: 200, color: blue, position: "absolute", opacity: 0.85 },
  truck: { fontSize: 48, color: orange, transform: [{ rotate: "-12deg" }] },
  caption: {
    position: "absolute",
    bottom: 16,
    left: 16,
    fontSize: 10,
    letterSpacing: 1,
  },
  link: {
    marginTop: 24,
    textDecorationLine: "underline",
    color: ink,
    fontSize: 13,
  },
  footer: { marginTop: 30, fontSize: 9, letterSpacing: 1, color: "#666" },
});
