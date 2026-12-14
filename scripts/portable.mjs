import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const dir = "dist/demo";
const template = await readFile(join(dir, "index.html"), "utf8");
async function inline(pattern, tag) {
  const match = template.match(pattern);
  if (!match) throw new Error(`Missing ${tag} in demo build`);
  const content = await readFile(join(dir, match[1]), "utf8");
  if (content.includes(`</${tag}>`)) throw new Error(`Unexpected closing ${tag} in bundle`);
  return [match[0], `<${tag}${tag === "script" ? ' type="module"' : ""}>${content}</${tag}>`];
}
const [script, js] = await inline(/<script [^>]*src="(\/assets\/[^"]+\.js)"><\/script>/, "script");
const [link, css] = await inline(/<link [^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/, "style");
const licenses = (await readFile(join(dir, "LICENSES.txt"), "utf8"))
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;");
await writeFile(
  join(dir, "Lynx.html"),
  template
    .replace(script, () => js)
    .replace(link, () => css)
    .replace("</body>", () => `<pre hidden>${licenses}</pre></body>`),
);
