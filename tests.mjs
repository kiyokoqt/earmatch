import assert from "node:assert/strict";
import { round } from "./model.mjs";
for (const flip of [true, false]) {
  const t = round(-6, 6, flip);
  assert.deepEqual(t.choose(+flip), [-6, 0]);
  assert.deepEqual(t.choose(2), [-3, 3]);
}
import { rank, target } from "./model.mjs";
import { readFileSync } from "node:fs";
const data = JSON.parse(readFileSync("data/iems.json"));
assert.equal(data.length, 16);
const ref = target(data, 0, []);
assert.equal(rank(data, ref, [], 0)[0].error, 0);
assert.equal(rank(data, ref, [], 25)[0].item.name, "Moondrop Chu");
assert.equal(
  rank([{ db: ref, shellMm: [18, 20] }], ref, [[16, 22]], 0)[0].gap,
  -2,
);
import { eq } from "./model.mjs";
assert.deepEqual(eq(data[0], ref).gains, [0, 0, 0, 0, 0]);
assert.match(
  eq(
    data[0],
    ref.map((x) => x + 20),
  ).text,
  /Preamp: -30.0 dB/,
);
import { measure } from "./model.mjs";
const marks = [
  [0, 0],
  [100, 0],
  [10, 0],
  [90, 0],
  [0, 0],
  [0, 70],
  [40, 30],
];
assert.deepEqual(measure(marks, 25), [20, 17.5, 7.5, 7.5]);
assert.equal(measure(marks, 0), null);
import { nearest } from "./model.mjs";
const subjects = JSON.parse(readFileSync("data/subjects.json"));
assert.equal(subjects.length, 35);
for (const s of subjects) {
  const b = readFileSync("data/" + s.id + ".wav");
  assert.equal(b.length, 2444);
  assert.equal(b.readUInt32LE(24), 44100);
  assert.equal(
    nearest(subjects, [s.mm.slice(0, 2), s.mm.slice(2)])[0].distance,
    0,
  );
}
for (const m of data) {
  assert.ok(m.db.length === 5 && m.db.every(Number.isFinite));
  if (m.review || m.usd != null)
    assert.ok(m.source.startsWith("https://headphones.com/blogs/reviews/"));
}
