const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname, "../..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");

test("service pages, generated emails and invoice templates keep checkout private", () => {
  for (const file of ["index.html", "404.html", "demo.html", "domain-config.js", "js/copy-tool.js",
    "js/hire-request.js", "js/studio.js", ...["hire", "paid", "buy", "copy", "invoice", "pricing",
    "sell", "services", "services/room-copy-sample", "start", "room-builder", "room-builder/studio"]
      .map(dir => dir + "/index.html")]) {
    assert.doesNotMatch(read(file), /buy\.stripe\.com|charged now|charges \$150 now/i, file);
  }
  assert.match(read("js/copy-tool.js"), /Listing copy pack \| starting quote USD 89 \| \/hire\/ \| Source: workshop/);
});

test("the storefront has valid local resources and links, including service preselection", () => {
  for (const page of ["index.html", "hire/index.html", "paid/index.html"]) {
    const html = read(page);
    const ids = Array.from(html.matchAll(/\bid="([^"]+)"/g), match => match[1]);
    assert.equal(new Set(ids).size, ids.length, page);
    for (const [, link] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const url = new URL(link.replaceAll("&amp;", "&"), "https://smartrealty.us/" + page);
      if (url.origin !== "https://smartrealty.us") continue;
      const target = url.pathname.slice(1) + (url.pathname.endsWith("/") ? "index.html" : "");
      assert.ok(fs.existsSync(path.join(root, target)), page + " → " + target);
      if (url.hash) assert.ok(read(target).includes('id="' + url.hash.slice(1) + '"'), link);
    }
  }
  for (const page of ["index.html", "room-builder/index.html", "room-builder/studio/index.html"]) {
    assert.match(read(page), /\/hire\/\?offer=room-and-copy/);
  }
});

test("saved search and demo links survive while service anchors stay on the homepage", () => {
  const source = read("index.html").match(/<script>([\s\S]+?)<\/script>/)[1];
  for (const [search, hash, expected] of [
    ["?beds=2&q=Louisville", "#listings", "/demo.html?beds=2&q=Louisville#listings"],
    ["?home=21", "", "/demo.html?home=21#listings"],
    ["", "#bluebook", "/demo.html#bluebook"],
    ["", "#hire", "/hire/"], ["", "#sample", ""], ["?utm_source=planner", "#services", ""],
  ]) {
    let visited = "";
    vm.runInNewContext(source, { URLSearchParams, location: { search, hash, replace(url) { visited = url; } } });
    assert.equal(visited, expected);
  }
});

test("post-checkout facts stay within the server limit and require manual payment matching", async () => {
  const page = read("paid/index.html");
  assert.doesNotMatch(page, /analytics\.js/);
  assert.match(page, /noindex/);
  assert.doesNotMatch(read("sitemap.xml"), /\/paid\//);
  const source = page.match(/<script>([\s\S]+?)<\/script>/)[1];
  for (const session of ["cs_live_" + "x".repeat(110), "invalid"]) {
    const handlers = {};
    const elements = {
      factsName: { value: "Sample User" }, factsEmail: { value: "test@example.com" },
      factsCity: { value: "Louisville" }, factsBody: { maxLength: 400, value: "" }, factsSite: { value: "" },
      factsStatus: {}, factsPay: {}, factsBtn: {},
      factsForm: { reportValidity: () => true, addEventListener(name, fn) { handlers[name] = fn; } },
    };
    let cleanUrl;
    const requests = [];
    vm.runInNewContext(source, {
      document: { getElementById: id => elements[id] },
      window: {
        location: { href: "https://smartrealty.us/paid/?session_id=" + session },
        history: { replaceState(state, title, url) { cleanUrl = url; } },
      },
      URL, AbortController, setTimeout, clearTimeout,
      fetch: async (url, opts) => {
        assert.equal(url, "/api/signup");
        requests.push(JSON.parse(opts.body));
        return { ok: true, json: async () => ({ ok: true, id: "sample", emailed: true }) };
      },
    });
    assert.equal(cleanUrl.search, "");
    elements.factsBody.value = "a".repeat(elements.factsBody.maxLength);
    await handlers.submit({ preventDefault() {} });
    await handlers.submit({ preventDefault() {} });
    assert.equal(requests.length, 1);
    assert.ok(requests[0].note.length <= 500);
    assert.equal(requests[0].note.includes(session), session !== "invalid");
    assert.match(elements.factsStatus.textContent, /Andrew will match/);
  }
});

test("customer inquiries provide a phone backup and avoid unverified email destinations", () => {
  for (const file of ["index.html", "hire/index.html", "paid/index.html", "copy/index.html", "invoice/index.html", "services/index.html"]) {
    assert.match(read(file), /tel:\+15025391090/, file);
    if (file !== "index.html") assert.doesNotMatch(read(file), /(?:mailto:|cc=)andrewiredale@/i, file);
  }
  assert.match(read("index.html"), /mailto:andrewiredale@smartrealty\.us/);
  for (const file of ["js/copy-tool.js", "js/hire-request.js", "js/advertiser-inquiry.js", "js/quote-request.js"]) {
    assert.doesNotMatch(read(file), /mailto:/, file);
  }
});
