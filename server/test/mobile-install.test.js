const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const read = name => fs.readFileSync(path.join(__dirname, "../..", name));
test("phone launcher has correct icon sizes and a scoped start page", () => {
  const manifest = JSON.parse(read("m/manifest.webmanifest"));
  assert.equal(manifest.start_url, "./");
  assert.equal(manifest.scope, "./");
  assert.equal(manifest.display, "standalone");
  for (const icon of manifest.icons) {
    const png = read("m/" + icon.src);
    assert.equal(png.readUInt32BE(16) + "x" + png.readUInt32BE(20), icon.sizes);
  }
});
test("offline launch serves public mobile files and excludes private or remote requests", async () => {
  const events = {};
  const origin = "https://smartrealty.us";
  const cache = new Map();
  cache.match = key => cache.get(key);
  cache.addAll = urls => urls.forEach(key => cache.set(key, read(key === "/m/" ? "m/index.html" : key.split("?")[0])));
  vm.runInNewContext(read("m/sw.js").toString(), {
    URL, self: { location: { origin }, addEventListener: (type, fn) => events[type] = fn },
    caches: { open: async () => cache }, fetch: async () => { throw Error("offline"); },
  });
  let pending;
  events.install({ waitUntil: p => pending = p });
  await pending;
  function get(url, method = "GET") {
    let result;
    events.fetch({ request: { method, mode: "navigate", url: new URL(url, origin).href }, respondWith: p => result = p });
    return result;
  }
  assert.match(String(await get("/m/?q=Louisville")), /installApp/);
  assert.match(String(await get("/js/listings.js")), /Louisville/);
  for (const url of ["/api/signup", "/account.html", "/paid/", "https://example.org/m/"]) assert.equal(get(url), undefined);
  assert.equal(get("/m/", "POST"), undefined);
});
test("manual install instructions and the device prompt both work", async () => {
  const events = {};
  const el = { addEventListener: (type, fn) => events[type] = fn, showModal() { this.open = true; } };
  vm.runInNewContext(read("m/install.js").toString(), {
    document: { getElementById: () => el }, window: el, navigator: { onLine: true },
  });
  await events.click();
  assert.ok(el.open);
  el.open = false;
  let prompted = false;
  events.beforeinstallprompt({ preventDefault() {}, prompt() { prompted = true; }, userChoice: { outcome: "accepted" } });
  await events.click();
  assert.ok(prompted && el.hidden);
});
