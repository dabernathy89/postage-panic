// Build the offline copy from the same files that are served from dist.
const fs = require("node:fs");
const path = require("node:path");
const read = file => fs.readFileSync(path.join(__dirname, "dist", file));
const mime = {png: "image/png", woff2: "font/woff2"};
function inlineAssets(source) {
  return source.replace(/"assets\/[\w./-]+\.(png|woff2)"/g, (quoted, ext) => {
    const data = read(quoted.slice(1, -1)).toString("base64");
    return `"data:${mime[ext]};base64,${data}"`;
  });
}

const scripts = [];
const html = read("index.html").toString()
  .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, file) =>
    `<style>\n${read(file)}\n</style>`)
  .replace(/  <script defer src="([^"]+)"><\/script>\n/g, (_, file) => {
    scripts.push(`<script>\n${read(file)}\n</script>`);
    return "";
  })
  .replace("</body>", () => scripts.join("\n") + "\n</body>");
fs.writeFileSync(path.join(__dirname, "Postage Panic.html"), inlineAssets(html));
