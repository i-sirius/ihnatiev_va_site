const { spawnSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const root = fs.realpathSync(path.join(__dirname, ".."));
const pdfIndex = "files/search/pdf-text-index.json";
const indexes = [pdfIndex, "files/downloads/search-index.json", "files/search/site-search-index.json"];
const lockPath = path.join(os.tmpdir(), "iva-prepare-cms-" + createHash("sha256").update(root).digest("hex") + ".lock");

function readIndex(file) {
  try {
    return fs.readFileSync(path.join(root, file));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    return null;
  }
}

function changed(file, original) {
  const current = readIndex(file);
  return current ? !original || !current.equals(original) : original !== null;
}

function parseIndex(content) {
  return content ? JSON.parse(content.toString("utf8").replace(/^\uFEFF/, "")) : {};
}

function run(label, executable, args, env = process.env) {
  console.log("\n" + label);
  const result = spawnSync(executable, args, { cwd: root, env, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(label + " failed (" + (result.signal || "exit " + result.status) + ").");
}

function findPowerShell() {
  for (const executable of process.platform === "win32" ? ["pwsh.exe", "powershell.exe"] : ["pwsh"]) {
    if (spawnSync(executable, ["-NoProfile", "-NonInteractive", "-Command", "exit 0"], { stdio: "ignore" }).status === 0) {
      return executable;
    }
  }
  throw new Error("PowerShell is required (pwsh or Windows PowerShell).");
}

function prepare() {
  let lock;
  try {
    lock = fs.openSync(lockPath, "wx");
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    throw new Error("Another CMS preparation is running. If it was interrupted, check and remove the lock: " + lockPath);
  }
  try {
    const powerShell = findPowerShell();
    const flags = ["-NoProfile", "-NonInteractive", ...(process.platform === "win32" ? ["-ExecutionPolicy", "Bypass"] : []), "-File"];
    const original = new Map(indexes.map((file) => [file, readIndex(file)]));
    const runNode = (label, ...args) => run(label, process.execPath, args);
    const runPs = (label, script, args = [], env) => run(label, powerShell, [...flags, script, ...args], env);

    runNode("Check CMS content", "scripts/check-content.js");
    try {
      const previousPdf = parseIndex(original.get(pdfIndex));
      runNode("Update PDF text", "scripts/build-pdf-text-index.js", "--update");
      const { documents, sourceHashes } = parseIndex(readIndex(pdfIndex));
      const changedPdfs = Object.keys(sourceHashes).filter((file) =>
        sourceHashes[file] !== previousPdf.sourceHashes?.[file] ||
        JSON.stringify(documents[file]) !== JSON.stringify(previousPdf.documents?.[file])
      );
      runPs("Update downloads index", "scripts/build-downloads-index.ps1", ["-UsePdfTextIndex"], {
        ...process.env,
        IVA_CMS_CHANGED_PDFS: JSON.stringify(changedPdfs)
      });
      runPs("Update site search index", "scripts/build-site-search-index.ps1");
      runNode("Check PDF text index", "scripts/build-pdf-text-index.js", "--check");
      runPs("Check downloads index", "scripts/check-downloads.ps1");
      runPs("Check site search index", "scripts/check-site-search.ps1");
      runNode("Check translations", "scripts/check-localization.js");
    } catch (error) {
      for (const [file, content] of original) {
        if (!changed(file, content)) continue;
        const destination = path.join(root, file);
        if (content) fs.writeFileSync(destination, content);
        else fs.unlinkSync(destination);
      }
      throw error;
    }
    const updated = indexes.filter((file) => changed(file, original.get(file)));
    console.log(updated.length ? "\nCMS checks passed. Updated:\n" + updated.join("\n") : "\nCMS checks passed. All indexes are current.");
  } finally {
    fs.closeSync(lock);
    fs.unlinkSync(lockPath);
  }
}

try {
  prepare();
} catch (error) {
  console.error("\nCMS preparation stopped. " + error.message);
  process.exitCode = 1;
}
