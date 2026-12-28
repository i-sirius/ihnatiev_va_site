const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const sandbox = {
  window: {},
  document: { documentElement: {}, querySelector: () => null }
};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../js/seasonal.js"), "utf8"), sandbox);
const { themeForDate } = sandbox.window.SiteSeasonal;

function check(year, month, day, expected, hour = 12, minute = 0) {
  const date = new Date(year, month - 1, day, hour, minute);
  assert.equal(themeForDate(date), expected, date.toString());
}

// Known Pascha dates from the OCA paschal cycle and the OLEB Paschalion.
for (const [year, month, day] of [
  [2010, 4, 4], [2024, 5, 5], [2025, 4, 20], [2026, 4, 12],
  [2027, 5, 2], [2028, 4, 16], [2029, 4, 8], [2030, 4, 28], [2100, 5, 2]
]) {
  assert.equal(new Date(year, month - 1, day).getDay(), 0);
  check(year, month, day - 1, null, 23, 59);
  for (let offset = 0; offset <= 7; offset += 1) {
    const expected = month === 5 && day + offset === 8 ? "poppy" : "easter";
    check(year, month, day + offset, expected, 0);
    check(year, month, day + offset, expected, 23, 59);
  }
  check(year, month, day + 8, null, 0);
}

for (const [month, first, last, theme] of [
  [1, 22, 22, "state"], [5, 8, 8, "poppy"], [6, 28, 28, "state"],
  [7, 15, 15, "state"], [8, 23, 24, "state"], [10, 1, 1, "state"]
]) {
  check(2026, month, first - 1, null, 23, 59);
  for (let day = first; day <= last; day += 1) {
    check(2026, month, day, theme, 0);
    check(2026, month, day, theme, 23, 59);
  }
  check(2026, month, last + 1, null, 0);
}

for (const [year, saturday] of [[2024, 23], [2025, 22], [2026, 28]]) {
  for (let day = 1; day <= 30; day += 1) {
    check(year, 11, day, day === saturday ? "candle" : null);
  }
}

check(2026, 12, 23, null, 23, 59);
for (let day = 24; day <= 31; day += 1) check(2026, 12, day, "christmas");
for (let day = 1; day <= 14; day += 1) check(2027, 1, day, "christmas");
check(2027, 1, 15, null, 0);

console.log("Seasonal calendar passed: all event boundaries, Pascha dates through 2100, remembrance priority, and year rollover.");
