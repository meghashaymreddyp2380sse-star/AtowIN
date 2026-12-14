import fs from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
export const root = fileURLToPath(new URL("../Test Results/", import.meta.url));
export function prepare() {
  for (const dir of ["Screenshots", "Logs", "Excel", "HTML", "Summary"])
    fs.mkdirSync(path.join(root, dir), { recursive: true });
}
export async function record(title, status, error, capture) {
  prepare();
  const name = title.replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 135) + ".png";
  let image;
  try {
    const bytes = Buffer.from(await capture(), "base64");
    fs.writeFileSync(path.join(root, "Screenshots", name), bytes);
    image = name;
  } catch (e) {
    console.warn("Screenshot failed", e.message);
  }
  fs.appendFileSync(
    path.join(root, "Logs", "tests.jsonl"),
    JSON.stringify({
      title,
      status,
      reason: error?.message?.slice(0, 600),
      image,
    }) + "\n",
  );
  if (!image && status === "passed")
    throw Error("Missing screenshot for " + title);
}
