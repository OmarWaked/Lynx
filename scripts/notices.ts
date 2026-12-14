import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Keep runtime licenses with the web, native and single-file distributions.
export async function notices() {
  const dependencies = Object.keys(JSON.parse(await readFile("package.json", "utf8")).dependencies);
  const notices = [await readFile("LICENSE", "utf8")];
  for (const pkg of [...dependencies, "scheduler", "tslib"]) {
    const name = pkg === "tslib" ? "LICENSE.txt" : "LICENSE";
    const license = await readFile(join("node_modules", pkg, name), "utf8");
    notices.push(`${pkg}\n${license}`);
  }
  return notices.join("\n\n");
}
