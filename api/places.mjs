// Forward only the place query. Never send AtowIN session headers upstream.
export default async function places(req, res) {
  const q = req.query.q;
  if (
    req.method !== "GET" ||
    typeof q !== "string" ||
    q.trim().length < 3 ||
    q.length > 160
  )
    return res.status(400).json({ error: "Invalid search" });
  const url = new URL("https://photon.komoot.io/api/");
  url.search = new URLSearchParams({
    q: q.trim(),
    bbox: "68,6,98,38",
    limit: "8",
    lang: "en",
  }).toString();
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(6500),
      headers: {
        "User-Agent": "AtowIN/1.0 (https://atowin-resolve18.vercel.app)",
      },
    });
    if (!response.ok) throw Error();
    const { features } = await response.json();
    if (!Array.isArray(features)) throw Error();
    res.setHeader("Cache-Control", "private, max-age=3600");
    return res.status(200).json({
      features: features.filter(
        (p) => p.properties?.countrycode?.toUpperCase() === "IN",
      ),
    });
  } catch {
    return res.status(503).json({ error: "Search unavailable" });
  }
}
