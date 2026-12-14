// Builds hreflang-bookmarklet.txt from src.js.
// Removes full-line // comments, trims indentation and joins the lines with a space.
// No dependencies. Requires that src.js uses semicolons and has no multi-line strings.
const fs = require("fs");
const src = fs.readFileSync(__dirname + "/src.js", "utf8");
const code = src
  .split("\n")
  .map((l) => l.trim())
  .filter((l) => l && !l.startsWith("//"))
  .join(" ");
new Function(code); // syntax check, throws on error
fs.writeFileSync(__dirname + "/hreflang-bookmarklet.txt", "javascript:" + code + "\n");
console.log("hreflang-bookmarklet.txt written (" + Buffer.byteLength(code) + " bytes)");
