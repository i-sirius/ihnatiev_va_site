const { spawnSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const output = "files/search/pdf-text-index.json";
const origin = "https://iva.net.ua";
const publicRoot = fs.realpathSync(path.join(root, "files"));
const readJson = (file) => JSON.parse(fs.readFileSync(path.join(root, file), "utf8").replace(/^\uFEFF/, ""));
const isPublished = (item) => item && item.enabled !== false && item.hidden !== true &&
  item.draft !== true && item.private !== true && item.search !== false;

function getPublicSources() {
  const publications = readJson("files/content/publications.json").items;
  const education = readJson("files/activity2/files.json").files;
  const videos = readJson("files/content/video-index.json").items;
  const downloads = readJson("files/downloads/files.json");
  const downloadFiles = downloads.monographs.concat(downloads.articles.filter(isPublished).flatMap((group) => group.files));
  const urls = [
    ...publications.filter(isPublished).map((item) => item.file),
    ...education.filter(isPublished).map((item) => item.href),
    ...videos.filter(isPublished).flatMap((video) => (video.supportDocuments || []).filter(isPublished).map((item) => item.url)),
    ...downloadFiles.filter(isPublished).map((item) => item.href)
  ];

  const files = new Set();
  for (const href of urls) {
    if (!href) {
      continue;
    }
    const url = new URL(href, origin);
    const pathname = decodeURIComponent(url.pathname);
    if (url.origin === origin && /^\/files\/.+\.pdf$/i.test(pathname)) {
      files.add(pathname.slice(1));
    }
  }
  return [...files].sort();
}

function readPublicPdf(file) {
  const real = fs.realpathSync(path.join(root, file));
  const relative = path.relative(publicRoot, real);
  if (path.isAbsolute(relative) || relative === ".." || relative.startsWith(".." + path.sep)) {
    throw new Error("PDF source outside the public files directory: " + file);
  }
  return fs.readFileSync(real);
}

function extractPages(file, executable) {
  const result = spawnSync(executable, ["-enc", "UTF-8", path.join(root, file), "-"], {
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024
  });
  if (result.error) {
    if (result.error.code === "ENOENT") {
      throw new Error("Poppler is required to index a new or changed PDF. Add pdftotext to PATH and rerun.");
    }
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error("Could not extract " + file + ": " + result.stderr.trim());
  }

  const pages = result.stdout.split("\f");
  if (!pages[pages.length - 1].trim()) {
    pages.pop();
  }
  return pages.map((page) => page.replace(/\s+/g, " ").trim());
}

const sources = getPublicSources();
const sourceHashes = Object.fromEntries(sources.map((file) => [
  file, createHash("sha256").update(readPublicPdf(file)).digest("hex")
]));

const check = process.argv.includes("--check");
const update = process.argv.includes("--update");
if (check || update) {
  const index = fs.existsSync(path.join(root, output)) ? readJson(output) : {};
  const stale = sources.filter((file) =>
    !index.sourceHashes || index.sourceHashes[file] !== sourceHashes[file] ||
    !Array.isArray(index.documents?.[file]) || index.documents[file].some((page) => typeof page !== "string"));
  const extra = Object.keys(index.documents || {}).concat(Object.keys(index.sourceHashes || {}))
    .filter((file) => !Object.prototype.hasOwnProperty.call(sourceHashes, file));
  if (index.documents && index.sourceHashes && !stale.length && !extra.length) {
    console.log("PDF text index matches " + sources.length + " published PDFs.");
  } else if (check) {
    throw new Error([
      "PDF text index is stale. Run node scripts/build-pdf-text-index.js and include the updated index.",
      ...stale.map((file) => "Stale or missing: " + file),
      ...[...new Set(extra)].map((file) => "Outside published sources: " + file)
    ].join("\n"));
  } else {
    const refresh = new Set(stale);
    const documents = Object.fromEntries(sources.map((file) => [
      file, refresh.has(file) ? extractPages(file, "pdftotext") : index.documents[file]
    ]));
    writeIndex(documents);
  }
} else {
  const executable = process.argv[2] || "pdftotext";
  const documents = Object.fromEntries(sources.map((file) => [file, extractPages(file, executable)]));
  writeIndex(documents);
}

function writeIndex(documents) {
  fs.writeFileSync(path.join(root, output), JSON.stringify({ documents, sourceHashes }) + "\n");
  console.log("Updated PDF text index: " + sources.length + " published PDFs.");
}
