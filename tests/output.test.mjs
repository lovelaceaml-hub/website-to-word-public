import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import vm from "node:vm";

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

test("Combined export lists pages it could not read in the final summary", async () => {
  const WTW = require("../extension/adapters.js");
  const sent = [];
  const ok = () => Promise.resolve();
  const chrome = {
    runtime: { onMessage: { addListener() {} }, sendMessage: (m) => (sent.push(m), ok()) },
    storage: { session: { set: ok, get: () => Promise.resolve({}) } },
    downloads: { download: () => Promise.resolve(1) },
  };
  const ctx = { chrome, console, URL, Promise };
  ctx.self = ctx;
  ctx.importScripts = () => Object.assign(ctx, { WTW });
  vm.createContext(ctx);
  vm.runInContext(readFileSync(new URL("../extension/background.js", import.meta.url), "utf8"), ctx);
  ctx.callOffscreen = () =>
    Promise.resolve({ files: [], count: 1, title: "Set", failures: [{ url: "https://example.com/b", title: "B", detail: "HTTP 404" }] });

  const scan = { pageUrl: "https://example.com/a", pageTitle: "Set", siteName: "Example", adapterId: "generic" };
  const items = [
    { url: "https://example.com/a", title: "A", kind: "page" },
    { url: "https://example.com/b", title: "B", kind: "page" },
  ];
  await ctx.runCreate(items, { formats: ["md"], combine: true }, scan);

  const done = sent.find((m) => m.type === "wtw-create-done");
  const failed = done.results.filter((r) => !r.ok);
  // The sandbox has its own Array, so compare plain values.
  assert.equal(JSON.stringify(failed.map((r) => [r.title, r.detail])), JSON.stringify([["B", "HTTP 404"]]));
});
