const base = process.env.BASE_URL;
if (!base || !/^https:\/\//i.test(base))
  throw new Error(
    "BASE_URL must be the deployed HTTPS site URL; localhost is not allowed.",
  );
export const config = {
  baseUrl: base.replace(/\/$/, ""),
  headless: process.env.HEADLESS !== "false",
};
