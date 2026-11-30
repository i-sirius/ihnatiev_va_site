// Check translated sources, including fields that a runtime fallback could hide.
const fs = require("node:fs");
const vm = require("node:vm");
const YAML = require("yaml");
const read = (path) => fs.readFileSync(path, "utf8").replace(/^\uFEFF/, "");
const json = (path) => JSON.parse(read(path));
const content = (name) => json("files/content/" + name + ".json");
const failures = [];
const counts = {};
let category;
function requireValue(ok, where) {
  if (!ok) failures.push(where);
}
function text(value, where) {
  const valid = typeof value === "string" && value.trim() &&
    !/^(undefined|null|TODO|TBD|video-support|[a-z]+(?:[._][a-z]+)+)$/i.test(value) &&
    !/\{\{[^}]+\}\}/.test(value);
  requireValue(valid, where);
  if (valid) counts[category] = (counts[category] || 0) + 1;
}
function terms(value, where) {
  requireValue(Array.isArray(value) && value.length, where);
  if (Array.isArray(value)) value.forEach((word, i) => text(word, where + "." + i));
}
// Media URLs, identifiers, numbers and bibliography remain in the source language.
function structure(source, bg, where) {
  if (Array.isArray(source)) {
    requireValue(Array.isArray(bg) && source.length === bg.length, where);
    source.forEach((value, i) => structure(value, bg && bg[i], where + "." + i));
  } else if (source && typeof source === "object") {
    for (const [key, value] of Object.entries(source)) {
      if (["items", "href", "src", "topic", "id", "type", "variant"].includes(key)) continue;
      if (value !== "" && typeof value !== "number") structure(value, bg && bg[key], where + "." + key);
    }
  } else if (typeof source === "string" && source) text(bg, where);
}
const context = {window: {SitePreferences: {locale: () => "bg"}}, document: {documentElement: {}}};
vm.runInNewContext(read("config.js"), context);
const definitions = vm.runInNewContext("({ uk: SITE_BASE, en: SITE_EN, bg: SITE_BG })", context);
category = "pages";
for (const name of ["home", "activities", "pages", "publications"]) {
  const source = content(name);
  structure(source.en, source.bg, name);
}
for (const id of ["1", "2", "3"]) {
  structure(definitions.uk.activities[id].pageDescription,
    definitions.bg.activities[id].pageDescription, "activities." + id + ".pageDescription");
}
category = "interface";
const common = new Set(["searchClearShort", "topicFiltersPriorityVisibleTopics", "topicFiltersMinVisibleCount"]);
for (const [section, fields] of Object.entries(definitions.en.ui)) {
  for (const [key, value] of Object.entries(fields)) {
    if (!common.has(key)) structure(value, definitions.bg.ui[section]?.[key], "ui." + section + "." + key);
  }
}
structure(definitions.en.menu, definitions.bg.menu, "menu");
for (const link of content("social-links").links) text(link.label.bg, "social." + link.id);
for (let id = 1; id <= 3; id++) {
  for (const photo of json("files/media/activity" + id + "/photos.json").images) {
    if (photo.alt) text(photo.altBg, photo.src);
  }
}
const expectedTitles = new Map();
for (const name of ["audio", "video-index"]) {
  category = name;
  for (const item of content(name).items.filter((x) => x.enabled !== false)) {
    const check = (x, prefix) => {
      text(x.titleBg, prefix + x.id + ".titleBg");
      text(x.descriptionBg, prefix + x.id + ".descriptionBg");
      terms(x.tagsBg, prefix + x.id + ".tagsBg");
      expectedTitles.set(prefix + x.id, x.titleBg);
    };
    check(item, name === "audio" ? "audio-" : "video-");
    for (const doc of item.supportDocuments || []) check(doc, "document-");
  }
}
category = "publications";
content("publications").items.forEach((item, i) => {
  text(item.titleBg, "publication-" + (i + 1));
  requireValue(item.text && item.titleBg !== item.text, "Separate title and citation for publication " + (i + 1));
  expectedTitles.set("publication-" + (i + 1), item.titleBg);
});
category = "downloads";
const downloads = json("files/downloads/files.json");
const downloadIndex = new Map(json("files/downloads/search-index.json").items.map((r) => [r.href, r]));
for (const group of downloads.articles) text(group.title.bg, "article group");
for (const item of downloads.monographs.concat(downloads.articles.flatMap((g) => g.files))) {
  if (item.enabled === false) continue;
  const record = downloadIndex.get(item.href);
  for (const key of ["label", "summary"]) text(item[key]?.bg, item.href + "." + key);
  for (const key of ["keywords", "aliases"]) terms(item[key]?.bg, item.href + "." + key);
  if (item.purchase) for (const key of ["label", "subject", "message"]) text(item.purchase[key]?.bg, key);
  requireValue(record && record.title.bg === item.label.bg && record.summary.bg === item.summary.bg, item.href + " index");
  if (record) expectedTitles.set("downloads-" + record.id, item.label.bg);
}
for (const item of json("files/activity2/files.json").files) text(item.label.bg, item.href);
category = "search";
const search = content("search-sections");
for (const [name, keywords] of Object.entries(search.pageKeywords)) terms(keywords.bg, name);
for (const section of search.sections) {
  for (const key of ["title", "section", "description"]) text(section[key].bg, section.id + "." + key);
  terms(section.keywords.bg, section.id + ".keywords");
}
const records = json("files/search/site-search-index.json").items;
const seen = new Set();
for (const record of records) {
  for (const key of ["title", "section", "searchText", "normalizedText"]) text(record[key]?.bg, record.id + "." + key);
  if (record.description?.uk) text(record.description.bg, record.id + ".description");
  requireValue(!seen.has(record.id) && record.lang.includes("bg"), record.id + " duplicate or missing language");
  if (expectedTitles.has(record.id)) requireValue(record.title.bg === expectedTitles.get(record.id), record.id + " title mismatch");
  seen.add(record.id);
}
for (const id of expectedTitles.keys()) requireValue(seen.has(id), "Missing indexed translation: " + id);
category = "CMS";
const files = YAML.parse(read("admin/config.yml")).collections.flatMap((collection) => collection.files);
function checkFields(object, fields, where) {
  for (const [key, value] of Object.entries(object)) {
    const field = fields.find((f) => String(f.name) === key);
    requireValue(field, where + "." + key + " missing in CMS");
    if (!field) continue;
    if (field.widget === "hidden") continue;
    if (value && typeof value === "object" && !Array.isArray(value)) {
      requireValue(field.widget === "object" && field.fields, where + "." + key + " must be an object");
      if (field.fields) checkFields(value, field.fields, where + "." + key);
    } else if (Array.isArray(value)) {
      requireValue(field.widget === "list", where + "." + key + " must be a list");
      for (const item of value) if (item && typeof item === "object") checkFields(item, field.fields || [], where + "." + key);
    }
    if (key === "bg" || key.endsWith("Bg")) counts.CMS = (counts.CMS || 0) + 1;
  }
}
for (const file of files) checkFields(json(file.file), file.fields, file.file);
for (const name of ["audio", "video-index", "search-sections", "publications"]) {
  requireValue(files.some((f) => f.file === "files/content/" + name + ".json"), name + " missing CMS schema");
}
if (failures.length) throw Error("Localization validation failed:\n" + [...new Set(failures)].join("\n"));
console.log("Bulgarian localization passed. Checked text values / CMS field occurrences:", counts);
