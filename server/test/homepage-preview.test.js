"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..", "..");
const read = file => fs.readFileSync(path.join(ROOT, file), "utf8");

test("homepage leads with the Kentuckiana listing offer and keeps the footer disclaimer", () => {
  const html = read("index.html");
  assert.match(html, /Listing copy for Louisville and Southern Indiana agents/);
  assert.match(html, /href="#brief"/);
  assert.match(html, /href="tel:\+15025391090"/);
  assert.match(html, />Call Andrew</);
  assert.doesNotMatch(html, /Nationwide demo/);
  assert.doesNotMatch(html, /Beverly Hills/);
  assert.match(html, /Copywriting and visualization only\. No brokerage or appraisal services\./);
  assert.match(html, /href="\/privacy.html"/);
  assert.match(html, /href="\/demo-homes\/"/);
  assert.match(html, /href="\/homes\/jeffersonville-in\/"/);
  assert.match(html, /<p hidden><a href="\/turnover-prices\/">Rental turnover costs<\/a><\/p>/);
  assert.match(html, /id="testimonials"[^>]*hidden/);
  assert.doesNotMatch(html, /placeholder testimonial|lorem ipsum|fake quote/i);
  assert.match(html, /id="testimonialList"><\/div>/);
  assert.match(html, /Listing description/);
  assert.match(html, /\$89/);
  assert.match(html, /Listing Marketing Kit/);
  assert.match(html, /\$299/);
  assert.match(html, /\$199/);
  assert.match(html, /Custom quote/);
  assert.match(html, /furnished room · Custom quote/);
  assert.match(html, /Written by a local who knows Louisville and Southern Indiana\. Not a template\./);
  assert.match(html, /"price":"89"/);
  assert.doesNotMatch(html, /\$150/);
  assert.match(html, /name="address"/);
  assert.match(html, /name="propertyType"/);
  assert.match(html, /name="features"/);
  assert.match(html, /name="deadline"/);
  assert.match(html, /name="botcheck"/);
  assert.match(html, /Andrew replies with a quote by email, then sends a payment link/);
});

test("demo homes live on a labeled secondary page with the catalog scripts", () => {
  const html = read("demo-homes/index.html");
  assert.match(html, /Demo page/);
  assert.match(html, /id="listings"/);
  assert.match(html, /js\/discover\.js/);
  assert.match(html, /id="heroSearchForm"/);
  assert.equal(fs.existsSync(path.join(ROOT, "homes", "jeffersonville", "index.html")), true);
  assert.match(read("homes/jeffersonville/index.html"), /\/homes\/jeffersonville-in\//);
});

test("every tel link on public pages uses Andrew's number", () => {
  const files = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if ([".git", "node_modules", "android", "speedparts", "ios", "server"].includes(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(html|js)$/.test(entry.name)) files.push(full);
    }
  }
  walk(ROOT);
  for (const file of files) {
    const text = fs.readFileSync(file, "utf8");
    for (const match of text.matchAll(/href="tel:([^"]+)"/g)) {
      assert.equal(match[1], "+15025391090", file);
    }
  }
});

test("homepage brief posts to Web3Forms with the public turnover key pattern", async () => {
  const src = read("js/home-brief.js");
  assert.match(src, /https:\/\/api\.web3forms\.com\/submit/);
  assert.match(src, /Accept: "application\/json"/);
  assert.match(read("turnover-prices/config.js"), /web3formsAccessKey:\s*"[0-9a-f-]{36}"/);
  assert.doesNotMatch(read("index.html"), /78c7edf0-8420-4b1a-99f3-601a6ccdb4a5/);

  const handlers = {};
  const status = { textContent: "" };
  const controls = [];
  const form = {
    elements: controls,
    querySelector(sel) {
      if (sel === '[type="submit"]') return button;
      if (sel === '[name="botcheck"]') return { checked: false };
      return null;
    },
    addEventListener(type, fn) { handlers[type] = fn; },
    reset() {},
  };
  const button = { disabled: true };
  const fields = {
    address: "123 Main St, Louisville KY",
    propertyType: "house",
    features: "Covered porch and original oak floors",
    deadline: "Friday",
    name: "Pat Agent",
    email: "pat@example.com",
    botcheck: "",
  };
  const document = {
    getElementById(id) {
      if (id === "briefForm") return form;
      if (id === "briefStatus") return status;
      return null;
    },
  };
  let posted;
  vm.runInNewContext(src, {
    document,
    window: { TURNOVER_CONFIG: { web3formsAccessKey: "78c7edf0-8420-4b1a-99f3-601a6ccdb4a5", contactEmail: "andrewiredale@smartrealty.us" } },
    FormData: class { get(name) { return fields[name]; } },
    AbortController,
    setTimeout,
    clearTimeout,
    fetch: async (url, opts) => {
      posted = { url, opts, body: JSON.parse(opts.body) };
      return { ok: true, json: async () => ({ success: true }) };
    },
  });
  assert.equal(button.disabled, false);
  await handlers.submit({ preventDefault() {} });
  assert.equal(posted.url, "https://api.web3forms.com/submit");
  assert.equal(posted.opts.headers.Accept, "application/json");
  assert.equal(posted.body.address, fields.address);
  assert.match(status.textContent, /quote by email/);
});
