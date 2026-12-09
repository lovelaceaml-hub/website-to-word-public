import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";

const require = createRequire(import.meta.url);
const { runsToMd } = require("../extension/mdbuild.js");

test("Markdown keeps bold and italic valid when a run ends in a space", () => {
  assert.equal(runsToMd([{ text: "A " }, { text: "bold ", bold: true }, { text: "word" }]), "A **bold** word");
  assert.equal(runsToMd([{ text: " ", italic: true }, { text: "x" }]), "x");
});

test("Markdown wraps a link target with parentheses in <>", () => {
  assert.equal(
    runsToMd([{ text: "see " }, { text: "manual", href: "https://example.com/a)b.pdf" }]),
    "see [manual](<https://example.com/a)b.pdf>)"
  );
  assert.equal(runsToMd([{ text: "go", href: "https://example.com/a" }]), "[go](https://example.com/a)");
});
