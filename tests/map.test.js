// The map data (tools/build_map.py) and the Project Azoth facts (written by hand).
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const ix = require("../data/map/index.json");
const az = require("../data/azoth.json");

test("every node in the map index has its file, with the number of spots it says", () => {
  for (const [id, n] of Object.entries(ix.n)) assert.strictEqual(require("../data/map/" + id + ".json").p.length, n * 2, id);
});

test("every map picture tile in the index exists", () => {
  const pad = (n) => ("00" + n).slice(-3);
  for (const lv of ["3", "4"]) for (const k of ix.t[lv]) { const [y, x] = k.split("_"); assert.ok(fs.existsSync(`${__dirname}/../img/map/map_l${lv}_y${pad(y)}_x${pad(x)}.webp`), k); }
});

test("Project Azoth facts: dates are real and every source exists", () => {
  for (const c of az.countdowns) assert.ok(!isNaN(new Date(c.at)), c.title);
  for (const m of az.milestones) assert.ok(az.sources[m.src], m.title);
});
