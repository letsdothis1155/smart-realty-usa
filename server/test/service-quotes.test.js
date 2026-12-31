"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const { prepare, priceFor, send, emailText } = require("../../js/quote-request.js");
const window = {};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../../domain-config.js"),"utf8"),{window});
const config = window.SRU_CONFIG;
const options = {service:"page", tour:"on", name:"Sample Agent", email:"agent@example.com", city:"Louisville",
  phone:"", note:"Please quote a kitchen preview.", consent:"on"};

test("agents see the configured price and the quote preserves the requested service", () => {
  for (const [service, sku] of Object.entries({ copy:"listing_copy", page:"property_site", seo:"seo_starter" })) {
    const quote = prepare({...options,service}, config, "tour");
    const price = priceFor(config,service);
    assert.equal(Number(price.replace(/[$,]/g,"")),config.serviceSkus[sku].cents/100);
    assert.equal(quote.service,service);
    assert.equal(quote.intent,service==="copy" ? "services" : "other");
    assert.equal(quote.campaign,"services_tour");
    if(service==="copy") assert.ok(quote.note.startsWith("Listing copy pack | starting quote USD 89 | /hire/ | "));
    else assert.ok(quote.note.includes(price));
    assert.equal(quote.note.includes("Quote 3D"),service==="page");
    assert.ok(emailText(quote).includes(options.note));
    assert.equal(quote.email, options.email);
  }
});

test("homepage quote links preselect the service and retain the source without saved listing data", () => {
  const html = fs.readFileSync(path.join(__dirname, "../../index.html"), "utf8");
  const demo = fs.readFileSync(path.join(__dirname, "../../demo-homes/index.html"), "utf8");
  assert.ok(html.includes("/services/?service=copy&amp;via=sample#quote"));
  assert.ok(demo.includes("/services/?service=page&amp;via=saved#quote"));
  for (const [via,service] of [["sample","copy"],["saved","page"]]) {
    assert.ok((via === "saved" ? demo : html).includes(`/services/?service=${service}&amp;via=${via}#quote`));
    const quote = prepare({...options,service},config,via);
    assert.equal(quote.campaign,"services_"+via);
    assert.equal(quote.service,service);
  }
});

test("invalid requests and unrecognized tracking values are handled without submission", () => {
  for (const bad of [{website:"spam"},{consent:false},{email:"bad"},{name:"  "},{service:"other"},{note:"x".repeat(550)}]) {
    assert.throws(()=>prepare({...options,...bad},config,"nav"));
  }
  assert.equal(prepare(options,config,"untrusted").campaign,"services_direct");
  assert.ok(prepare({...options,note:"x".repeat(360)},config,"nav").note.length<=500);
});

test("a confirmed quote needs a successful response and request ID", async () => {
  for (const [ok,data] of [[false,{ok:true,id:"test"}],[true,null],[true,{ok:true,id:"  "}],[true,{ok:true}],[true,{ok:false,id:"test"}]]) {
    await assert.rejects(send("/api/signup",{},async()=>({ok,json:async()=>data})));
  }
  const quote = prepare(options,config,"tour");
  const receipt = await send("/api/signup", quote, async (url,req)=>{
    assert.equal(url,"/api/signup");
    assert.equal(req.method,"POST");
    assert.deepEqual(JSON.parse(req.body),quote);
    return {ok:true,json:async()=>({ok:true,id:"test",emailed:false})};
  });
  assert.equal(receipt.emailed,false);
  assert.equal(receipt.id,"test");
});

test("owner emails distinguish the three service quotes, the layout bundle and account requests", async () => {
  const { quoteServiceFor } = await import("../../workers/signup/src/quote-service.mjs");
  for (const [service,title] of Object.entries({copy:"Listing copy",page:"Property page",seo:"Search visibility"})) {
    const q = prepare({...options,service},config,"tour");
    assert.equal(quoteServiceFor(q.intent,q.note,q.service),title);
    assert.equal(quoteServiceFor("browse",q.note,q.service),"");
  }
  assert.equal(quoteServiceFor("other","Quote: copy + one-room layout | /hire/ | brief"),"Listing copy + one-room visualization");
  assert.equal(quoteServiceFor("services","Regular signup"),"");
  assert.equal(quoteServiceFor("other","Other request","page\nextra"),"");
  assert.equal(quoteServiceFor("other","Other request",["seo"]),"");
});
