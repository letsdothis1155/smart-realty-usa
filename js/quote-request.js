// A service inquiry is separate from checkout, account creation and the demo order ledger.
(function () {
  "use strict";
  const services = {
    copy: { sku: "listing_copy", title: "Listing copy", prompt: "Which facts are confirmed? When do you need the copy?" },
    page: { sku: "property_site", title: "Property page", prompt: "What should the page include? Do you have photos you can use?" },
    seo: { sku: "seo_starter", title: "Search visibility", prompt: "Which page and market should we focus on?" },
  };
  const sources = ["nav", "home", "footer", "draft", "tour", "showcase", "sample", "saved", "direct"];

  function priceFor(config, choice) {
    const cents = config.serviceSkus?.[services[choice].sku]?.cents;
    return Number.isSafeInteger(cents) && cents > 0
      ? (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0 })
      : "";
  }

  function prepare(values, config, via) {
    if (!Object.hasOwn(services, values.service)) throw new Error("Choose a service.");
    if (!values.consent) throw new Error("Please confirm we can contact you.");
    const name = values.name.trim();
    const email = values.email.trim();
    if (name.length < 2 || name.length > 80) throw new Error("Please enter your name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) throw new Error("Check your email address.");
    if (values.website) throw new Error("Please leave the website field blank.");
    const service = values.service;
    const intent = service === "copy" ? "services" : "other";
    const campaign = "services_" + (sources.includes(via) ? via : "direct");
    const title = services[service].title;
    const price = priceFor(config, service);
    const note = [
      // Keep the public signup worker's listing-copy routing prefix intact.
      service === "copy" ? "Listing copy pack | starting quote USD 150 | /hire/ |" : title + " quote from " + price + ".",
      "Source: " + campaign + ".",
      service === "page" && values.tour ? "Quote 3D room preview separately." : "",
      "Contact consent given.",
      values.note.trim(),
    ].filter(Boolean).join(" ");
    if (note.length > 500) throw new Error("Please shorten the project details.");
    return { name, email, intent, city: values.city.trim(), phone: values.phone.trim(), note,
      service, campaign };
  }

  function emailText(details) {
    return [
      "Please send me a quote for " + services[details.service].title.toLowerCase() + ".",
      details.name, details.email, details.phone, details.city, details.note,
    ].filter(Boolean).join("\n");
  }

  async function send(endpoint, details, post) {
    const response = await post(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(details),
      signal: AbortSignal.timeout(12000),
    });
    const receipt = await response.json().catch(() => null);
    if (!response.ok || receipt?.ok !== true || typeof receipt.id !== "string" || !receipt.id.trim()) throw new Error("No receipt");
    return receipt;
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { prepare, priceFor, emailText, send };
    return;
  }

  const config = window.SRU_CONFIG || {};
  const params = new URLSearchParams(location.search);
  const via = sources.includes(params.get("via")) ? params.get("via") : "direct";
  const form = document.getElementById("quoteForm");
  const fields = form.elements;
  const status = document.getElementById("status");
  const manual = document.getElementById("manual");
  const requestText = document.getElementById("requestText");
  const button = form.querySelector("[type=submit]");
  const endpoint = new URL(config.auth?.signupUrl || "/api/signup", location.origin);
  // Local previews must not send test leads to the live sales inbox.
  const hosted = location.protocol === "https:" && ["smartrealty.us", "www.smartrealty.us"].includes(location.hostname)
    && endpoint.protocol === "https:" && ["smartrealty.us", "www.smartrealty.us"].includes(endpoint.hostname);
  let busy = false;
  let confirmed = false;

  function track(event) {
    if (hosted) window.SRU_ANALYTICS?.track(event, { service: fields.service.value, via });
  }
  function report(message, error = false) {
    status.textContent = message;
    status.classList.toggle("error", error);
  }
  function refresh() {
    const choice = fields.service.value;
    document.getElementById("quoteTitle").textContent = "Request a " + services[choice].title.toLowerCase() + " quote";
    document.getElementById("tourExtra").hidden = choice !== "page";
    fields.note.placeholder = services[choice].prompt;
    const url = new URL(location.href);
    url.searchParams.set("service", choice);
    history.replaceState(null, "", url);
  }
  function clearFallback() {
    manual.hidden = true;
    requestText.value = "";
    report("");
  }
  function fallback(details) {
    requestText.value = emailText(details);
    manual.hidden = false;
  }
  for (const target of document.querySelectorAll("[data-price]")) {
    const price = priceFor(config, target.dataset.price);
    if (price) target.textContent = price;
  }
  if (Object.hasOwn(services, params.get("service"))) fields.service.value = params.get("service");
  if (via === "tour" && fields.service.value === "page") fields.tour.checked = true;
  refresh();

  form.addEventListener("input", clearFallback);
  document.getElementById("offers").addEventListener("change", () => {
    clearFallback();
    refresh();
    track("service_selected");
  });

  const label = hosted ? "Request a quote ↗" : "Preview request";
  if (!hosted) document.getElementById("quoteTerms").textContent = "Preview mode. Review a draft here. The live site accepts quotes.";
  button.textContent = label;
  button.disabled = false;
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (busy || confirmed || !form.reportValidity()) return;
    clearFallback();
    let details;
    try {
      details = prepare(Object.fromEntries(new FormData(form)), config, via);
    } catch (err) {
      report(err.message, true);
      status.focus();
      return;
    }
    if (!hosted) {
      fallback(details);
      report("Draft prepared. Nothing has been sent. You can copy the request below.");
      status.focus();
      return;
    }
    busy = true;
    const controls = [...form.elements].filter(node => node.matches("input, textarea, button[type=submit]"));
    controls.forEach(node => { node.disabled = true; });
    button.textContent = "Sending…";
    try {
      const receipt = await send(endpoint, details, window.fetch.bind(window));
      confirmed = true;
      button.textContent = "Request received";
      report("Request recorded. Reference " + receipt.id + ". No payment was taken.");
      if (receipt.emailed !== true) {
        fallback(details);
        report("Your request was recorded with reference " + receipt.id + ". Email notification was not confirmed. Call Andrew with your reference number.");
      }
    } catch {
      fallback(details);
      report("We couldn’t confirm receipt. Your details are still here. Try again or call Andrew.", true);
    } finally {
      busy = false;
      if (!confirmed) {
        controls.forEach(node => { node.disabled = false; });
        button.textContent = label;
      }
      status.focus();
    }
    track(confirmed ? "quote_recorded" : "quote_unconfirmed");
  });
  document.getElementById("copyQuote").onclick = async () => {
    try {
      await navigator.clipboard.writeText(requestText.value);
      report("Request copied. Call Andrew if you need help.");
    } catch {
      requestText.select();
      report("Copy the selected text to keep your request.");
    }
  };
})();
