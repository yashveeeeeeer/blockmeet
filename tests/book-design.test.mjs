import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { bookDesign, wrapBookTitle, largestFittingSize } from "../src/lib/book-design.ts";

test("font fitting finds the same size with bounded measurements", () => {
  for (let limit = 10; limit <= 65; limit++) {
    let calls = 0;
    const size = largestFittingSize(17, 60, 1, (value) => { calls++; return value <= limit; });
    assert.equal(size, Math.max(17, Math.min(60, limit)));
    assert.ok(calls <= 7);
  }
  assert.equal(largestFittingSize(16,56,2,size => size <= 37),36);
});

test("book bindings are stable when the library is filtered or reordered", async () => {
  const readings = JSON.parse(await readFile(new URL("../src/data/readings.json", import.meta.url), "utf8"));
  const designs = new Map(
    readings.map((reading) => [reading.id, bookDesign(reading)]),
  );
  for (const reading of [...readings].reverse()) {
    assert.deepEqual(bookDesign(reading), designs.get(reading.id));
    const lines = wrapBookTitle(
      reading.title,
      (value) => value.length * 10,
      160,
    );
    assert.equal(lines.join(" "), reading.title.replace(/\s+/g, " ").trim());
    assert.ok(lines.every((line) => line.length > 0));
  }
});

test("cover wrapping retains long words and punctuation, and handles empty text", () => {
  assert.deepEqual(
    wrapBookTitle("", (value) => value.length, 12),
    [],
  );
  assert.deepEqual(
    wrapBookTitle(
      "A very-long-unbroken-title: Volume 1",
      (value) => value.length,
      10,
    ),
    ["A", "very-long-unbroken-title:", "Volume 1"],
  );
});
