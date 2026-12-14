const base = new URL(process.env.BASE_URL || "about:blank");
if (
  base.protocol !== "https:" ||
  !base.hostname.endsWith(".github.io") ||
  base.username ||
  base.password ||
  base.port ||
  base.search ||
  base.hash ||
  !/^\/[\w.-]+\/?$/.test(base.pathname)
)
  throw Error("BASE_URL must be a live HTTPS GitHub Pages project URL");
export const config = {
  baseUrl: base.href.replace(/\/$/, ""),
  headless: process.env.HEADLESS !== "false",
};
