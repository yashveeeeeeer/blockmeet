import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { filterReadings, safeURL, readingID } from "../src/lib/library.ts";

const readings = JSON.parse(await readFile(new URL("../src/data/readings.json", import.meta.url), "utf8"));

test("the catalogue contains only public reading fields and stable unique IDs", () => {
  assert.ok(readings.length > 0);
  const ids = new Set();
  for (const reading of readings) {
    assert.deepEqual(Object.keys(reading).sort(), ["author", "id", "title", "type", "url"]);
    for (const value of Object.values(reading)) assert.equal(typeof value, "string");
    assert.ok(reading.title.trim());
    assert.ok(reading.type.trim());
    assert.equal(reading.id, readingID(reading.title, reading.author));
    assert.equal(ids.has(reading.id), false, `Duplicate reading: ${reading.title}`);
    ids.add(reading.id);
    assert.equal(reading.url, safeURL(reading.url));
    assert.doesNotMatch(reading.url, /docs\.google\.com\/spreadsheets/);
  }
});

test("category filtering preserves catalogue order and safe URLs reject active content", () => {
  const expected = readings.filter(reading => reading.type === "Books");
  assert.deepEqual(filterReadings(readings, "Books", ""), expected);
  assert.deepEqual(filterReadings(readings, "All", ""), readings);
  assert.deepEqual(filterReadings(readings, "All", "not on shelf"), []);
  assert.equal(filterReadings(readings, "All", "Choose Boring Technology")[0].author, "Dan McKinley");
  for (const url of ["javascript:alert(1)", "data:text/html,<script>", "https://user:password@example.org"]) assert.equal(safeURL(url), "");
});

test("every catalogue entry retains its cover assets and matching shelf preview", async () => {
  const root = new URL("../public/library/", import.meta.url);
  const catalog = JSON.parse(await readFile(new URL("covers.json", root), "utf8"));
  const previews = JSON.parse(await readFile(new URL("shelf-previews.json", root), "utf8"));
  for (const reading of readings) {
    const cover = catalog[reading.id];
    assert.ok(cover, `Missing catalog record for ${reading.title}`);
    if (reading.type === "Books" && !cover.images.length) assert.ok(cover.attempts.length >= 2, reading.title);
    for (const image of cover.images) assert.ok((await readFile(new URL(image, root))).length > 1500);
    if (previews[reading.id]) assert.equal(previews[reading.id].fingerprint, JSON.stringify([reading.title, reading.author, reading.type, cover.images[0] || ""]));
  }
});

test("raw CSV exports are not shipped and the library has no remote sheet source", async () => {
  for (const name of ["readings.csv", "additions.csv"]) {
    await assert.rejects(readFile(new URL(`../public/library/${name}`, import.meta.url)), { code: "ENOENT" });
  }
  for (const file of ["src/lib/library.ts", "src/pages/LibraryPage.tsx", "scripts/update-library-covers.mjs", "README.md"]) {
    const source = await readFile(new URL(`../${file}`, import.meta.url), "utf8");
    assert.doesNotMatch(source, /docs\.google\.com\/spreadsheets/);
    assert.doesNotMatch(source, /fetchReadings|LIBRARY_CSV|LIBRARY_SHEET/);
  }
});
