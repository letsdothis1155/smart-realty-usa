const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const read = file => fs.readFileSync(path.resolve(__dirname, "../..", file), "utf8");

function page(html, script, reply = { ok: true, id: "receipt", emailed: true }, search = "") {
  const fields = {};
  const requests = [];
  const copied = [];
  for (const [, id] of read(html).matchAll(/\bid="([^"]+)"/g)) {
    fields[id] = {
      value: "", disabled: false, elements: [], events: {}, classList: { toggle() {}, remove() {} },
      addEventListener(type, handle) { this.events[type] = handle; },
      emit(type) { return this.events[type]({ preventDefault() {} }); },
      reportValidity: () => true, checkValidity: () => true,
      reset() { this.cleared = true; }, focus() {}, select() {},
    };
  }
  const window = { location: { search }, confirm: () => false };
  vm.runInNewContext(read(script), {
    window, URLSearchParams, document: { getElementById: id => fields[id] },
    navigator: { clipboard: { writeText: async text => copied.push(text) } },
    AbortController, setTimeout, clearTimeout,
    fetch: async (url, options) => {
      requests.push({ url, ...JSON.parse(options.body) });
      return { ok: true, json: async () => reply };
    },
  });
  return { f: fields, requests, copied, window };
}

function workshop(reply) {
  const h = page("copy/index.html", "js/copy-tool.js", reply);
  const { f } = h;
  f.copyForm.elements = [f.cCity, f.cFeats, f.refreshDraft];
  f.workshopQuote.elements = [f.cName, f.cEmail, f.copyHire, f.cConsent];
  f.cEmail.value = "test@example.com";
  f.cName.value = "Example Customer";
  f.cConsent.checked = true;
  return h;
}

test("workshop starts blank, keeps edits on copy and changes, and confirms rebuilds", async () => {
  const { f, copied, window, requests } = workshop();
  assert.equal(f.copyOut.value, "");
  f.cCity.value = "New Albany";
  f.cBaths.value = "1";
  f.copyForm.emit("input");
  assert.match(f.copyOut.value, /New Albany/);
  assert.match(f.copyOut.value, /1 bath\./);
  assert.doesNotMatch(f.copyOut.value, /Louisville|multiple|several/);
  const custom = "My revised headline\n\nMy edited description.";
  f.copyOut.value = custom;
  f.copyOut.emit("input");
  f.cCity.value = "Jeffersonville";
  f.copyForm.emit("input");
  f.workshopQuote.emit("input");
  f.copyForm.emit("submit");
  await f.copyBtn.emit("click");
  assert.deepEqual(copied, [custom]);
  assert.equal(f.copyOut.value, custom);
  window.confirm = () => true;
  f.copyForm.emit("submit");
  assert.match(f.copyOut.value, /Jeffersonville/);
  assert.equal(requests.length, 0);
});

test("workshop sends authorized facts once, without the private draft or a clipped ending", async () => {
  const { f, requests } = workshop();
  const submit = () => f.workshopQuote.emit("submit");
  await submit();
  f.cFeats.value = "a".repeat(500) + "yard";
  f.copyForm.emit("input");
  await submit();
  assert.match(f.quoteMsg.textContent, /Shorten/);
  f.cFeats.value = "Covered patio and yard";
  f.cConsent.checked = false;
  await submit();
  assert.equal(requests.length, 0);
  f.cConsent.checked = true;
  f.copyOut.value = "Private text";
  f.copyOut.emit("input");
  const pending = submit();
  assert.ok(f.cFeats.disabled && f.copyHire.disabled);
  await Promise.all([pending, submit()]);
  await submit();
  assert.equal(requests.length, 1);
  assert.equal(requests[0].url, "/api/signup");
  assert.match(requests[0].note, /^Listing copy pack .*Source: workshop.*patio and yard$/);
  assert.doesNotMatch(JSON.stringify(requests), /Private text/);
  assert.equal(f.copyOut.value, "Private text");
  assert.match(f.quoteMsg.textContent, /receipt/);
  assert.equal(f.cFeats.disabled, false);
  f.copyForm.emit("input");
  assert.equal(f.copyHire.disabled, false);
});

test("workshop rejects a success message without an ID and keeps the visitor's details", async () => {
  const { f } = workshop({ ok: true, emailed: true });
  f.cFeats.value = "Garden";
  await f.workshopQuote.emit("submit");
  assert.match(f.quoteMsg.textContent, /unconfirmed/);
  assert.equal(f.cFeats.value, "Garden");
  assert.equal(f.copyHire.disabled, false);
});

test("support and waitlist require an actual receipt, regardless of demo availability", async () => {
  for (const reply of [{ ok: true, emailed: true }, { ok: false, id: "bad" }, { ok: true, id: "saved", emailed: false }]) {
    const { f, requests } = page("demo.html", "js/demo-inquiries.js", reply);
    f.contactName.value = f.waitlistName.value = "Example customer";
    f.contactEmail.value = f.waitlistEmail.value = "hello@example.com";
    f.contactInterest.value = "services";
    f.contactMsg.value = "a".repeat(396) + "tail";
    await f.contactLeadForm.emit("submit");
    await f.waitlistForm.emit("submit");
    assert.equal(requests.length, 2);
    assert.ok(requests[0].note.endsWith("tail") && requests[0].note.length <= 500);
    assert.match(requests[1].note, /waitlist/);
    for (const [form, msg] of [[f.contactLeadForm, f.contactLeadMsg], [f.waitlistForm, f.waitlistMsg]]) {
      assert.equal(!!form.cleared, reply.id === "saved");
      assert.match(msg.textContent, reply.id === "saved" ? /Reference: saved.*Call Andrew/ : /Receipt unconfirmed/);
    }
  }
});

test("guide links put campaign parameters before existing section anchors", () => {
  const hub = read("turnover-prices/index.html");
  const links = [];
  for (const guide of ["smart-locks-for-landlords", "rental-turnover-cost"]) {
    for (const [, href] of read("turnover-prices/" + guide + "/index.html").matchAll(/href="(\.\.\/[^"]+)"/g)) {
      const target = new URL(href.replaceAll("&amp;", "&"), "https://smartrealty.us/turnover-prices/" + guide + "/");
      if (!target.hash || !href.includes("utm_source")) continue;
      assert.equal(target.searchParams.get("utm_source"), "turnover-prices");
      assert.ok(hub.includes('id="' + target.hash.slice(1) + '"'));
      links.push(target.hash);
    }
  }
  assert.deepEqual(links.sort(), ["#calculator", "#locks", "#quotes"]);
});

test("rental forms never claim success for empty, invalid or negative provider responses", async () => {
  const { submitWeb3Form } = require("../../turnover-prices/turnover.js");
  for (const data of [null, {}, { success: false }, { success: "true" }, "<html>"]) {
    const fetch = async () => ({ ok: true, json: async () => data });
    await assert.rejects(submitWeb3Form({ access_key: "test" }, { fetch }));
  }
});

test("rental quote carries the selected quantities and totals even without a prior bundle email", async () => {
  const data = JSON.parse(read("turnover-prices/data/prices.example.json"));
  const out = { dataset: {} };
  const list = { addEventListener(type, fn) { this.change = fn; } };
  const size = { value: "2", addEventListener(type, fn) { this.change = fn; } };
  const button = { disabled: true };
  const quote = {
    elements: [button],
    querySelector: selector => selector.includes("submit") ? button : null,
    addEventListener(type, fn) { this.submit = fn; },
    reset() {},
  };
  const calculator = {
    querySelectorAll: () => [size],
    querySelector: query => query.includes("checked") ? size : ({ "#tpCheckList": list, "#tpBundleOut": out })[query],
  };
  const sent = [];
  const page = {
    body: { getAttribute: () => "demo.json" },
    addEventListener() {},
    getElementById: id => ({ tpBundleOut: out, tpCalculator: calculator, tpQuoteForm: quote })[id],
    querySelectorAll: () => [], querySelector: () => null,
  };
  const context = {
    document: page, window: { TURNOVER_CONFIG: { web3formsAccessKey: "test" }, location: { hash: "" } },
    module: { exports: {} }, AbortController, setTimeout, clearTimeout,
    FormData: class {
      get(key) { return { name: "A Customer", email: "test@example.com", location: "47130", scope: "Painting", consent: "yes" }[key]; }
    },
    async fetch(url, options) {
      if (url === "demo.json") return { ok: true, json: async () => data };
      sent.push(JSON.parse(options.body));
      return { ok: true, json: async () => ({ success: true }) };
    },
  };
  vm.runInNewContext(read("turnover-prices/turnover.js"), context);
  const api = context.module.exports;
  api.mountPage();
  await new Promise(resolve => setImmediate(resolve));
  const paint = data.products.find(p => p.id === "paint-gallon");
  assert.ok(out.dataset.estimate.includes(paint.name));
  size.value = "3";
  size.change();
  list.change({ target: { closest: () => ({ checked: false, getAttribute: () => paint.id }) } });
  quote.submit({ preventDefault() {} });
  const estimate = sent[0].bundle_estimate;
  assert.match(estimate, /Unit size: 3 bedroom/);
  assert.ok(!estimate.includes(paint.name));
  assert.ok(estimate.includes(api.moneyFromCents(Number(out.dataset.ebayCents))));
  assert.ok(estimate.includes(api.moneyFromCents(Number(out.dataset.walmartCents))));
  assert.match(estimate, /- [1-9].* x /);
});

test("Smart Realty Android requests are explicit, separate from listing quotes and never automatic", async () => {
  const apps = read("apps/index.html");
  assert.match(read("index.html"), /href="\/apps\/#smart-realty"/);
  assert.match(apps, /href="\/m\/"/);
  assert.doesNotMatch(apps, /debug\.apk|play\.google\.com/);
  const link = apps.match(/href="(\/demo\.html\?app=[^"]+)"/)[1];
  const { f, requests } = page("demo.html", "js/demo-inquiries.js", undefined, new URL(link, "https://smartrealty.us").search);
  assert.equal(f.contactInterest.value, "smart-realty");
  assert.equal(requests.length, 0);
  f.contactName.value = "Example Customer";
  f.contactEmail.value = "test@example.com";
  f.contactMsg.value = "Pixel";
  await f.contactLeadForm.emit("submit");
  assert.equal(requests.length, 1);
  assert.equal(requests[0].intent, "other");
  assert.match(requests[0].note, /Smart Realty Android access request.*Pixel/);
  assert.doesNotMatch(requests[0].note, /150/);
});

test("mobile demo keeps local favorites accessible and uses a working contact path", () => {
  assert.doesNotMatch(read("m/index.html"), /data-nav="saved"[^>]+data-requires-auth/);
  assert.match(read("m/app.js"), /if \(state.screen === "saved"\) renderSaved\(\)/);
  assert.match(read("m/index.html"), /href="\/demo.html#contactLeadForm"/);
  assert.match(read("m/app.js"), /href="\/hire\/\?utm_source=mobile"/);
});
