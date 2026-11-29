const fs = require("node:fs");
const path = require("node:path");
const { parse } = require("acorn");

const root = path.join(__dirname, "..");
const rootFiles = fs.readdirSync(root);
const scriptFiles = rootFiles.filter((file) => file.endsWith(".js")).concat(
  fs.readdirSync(path.join(root, "js"))
    .filter((file) => file.endsWith(".js"))
    .map((file) => `js/${file}`)
);
const pages = rootFiles.filter((file) => file.endsWith(".html")).concat("admin/index.html");
let count = 0;

function read(file) {
  return fs.readFileSync(path.join(root, file), "utf8");
}

function check(source, location) {
  count += 1;
  try {
    // Safari 12 supports optional catch binding (ES2019). Keep the parser
    // below ES2020 to catch nullish coalescing and other newer syntax.
    parse(source, { ecmaVersion: 2019 });
  } catch (error) {
    console.error(`${location}: ${error.message}`);
    process.exitCode = 1;
  }
}

scriptFiles.forEach((file) => check(read(file), file));
pages.forEach((file) => {
  for (const [, attributes, source] of read(file).matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (!/\bsrc\s*=|application\/ld\+json/i.test(attributes) && source.trim()) {
      check(source, `${file} (inline script)`);
    }
  }
});

if (!process.exitCode) {
  console.log(`Safari 12 syntax check passed (${count} scripts, ES2019).`);
}
