import http from "k6/http";
import { check, sleep } from "k6";
import { Rate } from "k6/metrics";
const failures = new Rate("api_failures");
const base = __ENV.SUPABASE_TEST_URL;
const anon = __ENV.SUPABASE_TEST_ANON_KEY;
if (!base || !anon || !/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(base))
  throw new Error(
    "Set SUPABASE_TEST_URL (hosted test project only) and SUPABASE_TEST_ANON_KEY.",
  );
export const options = {
  scenarios: {
    baseline: {
      executor: "constant-vus",
      vus: Number(__ENV.LOAD_VUS || 100),
      duration: __ENV.LOAD_DURATION || "1m",
    },
  },
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<800"],
    api_failures: ["rate<0.01"],
  },
};
export default function () {
  const response = http.get(
    `${base}/rest/v1/pricing_rules?select=id&limit=10`,
    { headers: { apikey: anon, Authorization: `Bearer ${anon}` } },
  );
  const ok = check(response, {
    "pricing read responds": (r) => r.status === 200 || r.status === 401,
  });
  failures.add(!ok);
  sleep(0.2);
}
