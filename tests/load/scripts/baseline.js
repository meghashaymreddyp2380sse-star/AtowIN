import http from "k6/http";
import { check, sleep } from "k6";
const endpoint =
  "http://pricing:3000/pricing_rules?select=service_type,per_km&service_type=eq.tow&limit=10";
export const options = {
  vus: 100,
  duration: "1m",
  summaryTrendStats: ["avg", "min", "max", "p(95)", "p(99)"],
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<800"],
    checks: ["rate==1"],
  },
};
export default function () {
  const response = http.get(endpoint, { redirects: 0, timeout: "5s" });
  check(response, {
    "reads seeded tow rate": (r) =>
      r.status === 200 && Number(r.json("0.per_km")) === 20,
  });
  sleep(0.2);
}
