import { Link } from "expo-router";
import { Text, View, Pressable, StyleSheet } from "react-native";
import { RUNTIME_CONFIG } from "../config";
export default function Request() {
  return (
    <View style={s.page}>
      <Text style={s.brand}>{RUNTIME_CONFIG.appName}</Text>
      <Text style={s.kicker}>CUSTOMER / NEW REQUEST</Text>
      <Text style={s.head}>What do you need?</Text>
      <Text style={s.body}>
        Choose the roadside help you need. Your estimate comes before
        confirmation.
      </Text>
      <Link href="/" asChild>
        <Pressable
          accessibilityLabel="Request towing"
          testID="request-tow"
          style={s.option}
        >
          <Text style={s.optTitle}>Towing ↗</Text>
          <Text style={s.body}>Take your vehicle to a garage or home.</Text>
        </Pressable>
      </Link>
      {RUNTIME_CONFIG.enableFuelDelivery && (
        <Link href="/" asChild>
          <Pressable
            accessibilityLabel="Request fuel delivery"
            testID="request-fuel"
            style={[s.option, { backgroundColor: "#2D3BFF" }]}
          >
            <Text style={[s.optTitle, { color: "white" }]}>
              Fuel delivery ↗
            </Text>
            <Text style={[s.body, { color: "white" }]}>
              Petrol or diesel delivered to you.
            </Text>
          </Pressable>
        </Link>
      )}
      <Link href="/" style={s.link}>
        ← Back
      </Link>
    </View>
  );
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#F1EDE2", padding: 24, paddingTop: 58 },
  brand: { fontSize: 22, fontWeight: "800", marginBottom: 42 },
  kicker: { fontSize: 10, letterSpacing: 1 },
  head: { fontFamily: "serif", fontSize: 52, marginTop: 18 },
  body: { fontSize: 14, lineHeight: 22, color: "#555", marginVertical: 12 },
  option: {
    backgroundColor: "#FF4B1F",
    padding: 20,
    minHeight: 120,
    justifyContent: "center",
    marginTop: 14,
  },
  optTitle: { fontSize: 24, fontFamily: "serif" },
  link: { marginTop: 24 },
});
