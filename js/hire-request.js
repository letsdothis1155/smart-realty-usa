/* Paid-service quote intake. A saved request is never a payment or booked job. */
(function () {
  "use strict";
  const form = document.getElementById("hireForm");
  if (!form) return;
  const button = document.getElementById("hireSubmit");
  const status = document.getElementById("hireStatus");
  const summary = document.getElementById("hireSummary");
  const serviceField = document.getElementById("hireService");
  const briefField = document.getElementById("hireBrief");
  let submitting = false;
  let completed = false;
  const value = (id) => document.getElementById(id).value.trim();
  const params = new URLSearchParams(window.location.search);
  const source = params.get("utm_source")?.toLowerCase() ?? "";
  const sourceNote = /^[a-z][a-z0-9]*(?:[-_][a-z0-9]+)*$/.test(source) && source.length <= 24
    ? "Source: " + source + " | "
    : "";
  const copyQuote = {
    detail: "Three headlines and an edited description for one property.",
    title: "Listing copy pack",
    intent: "services",
    note: "Listing copy pack | starting quote USD 150 | /hire/ | ",
    placeholder: "Property type, confirmed features, and where you plan to use the copy.",
    nextStep: "Andrew will confirm the scope, $150 price and delivery date by email before sending a payment link.",
  };
  const roomQuote = {
    detail: "Listing copy and a furnished layout image for one room. Andrew will quote both together.",
    title: "Listing copy + one-room visualization",
    intent: "other",
    note: "Quote: copy + one-room layout | /hire/ | ",
    placeholder: "Property features, the room name, its measurements if known, and the layout you want.",
    nextStep: "Andrew will follow up with scope, price, and a delivery date.",
  };
  const batchQuote = {
    ...copyQuote,
    detail: "For a custom quote, include the number of listings and the first deadline.",
    title: "Multi-property listing copy",
    placeholder: "How many properties are you marketing, where are they, and when do you need the first description?",
    nextStep: "Andrew will confirm the batch price and delivery schedule by email.",
  };
  const monthlyQuote = {
    ...copyQuote,
    detail: "Get three headline options and one edited description for each listing, delivered on an agreed schedule.",
    title: "Monthly listing copy",
    placeholder: "Which markets do you cover? When will the first listing be ready, and when do you need the copy?",
    nextStep: "Andrew will confirm the monthly scope, price and first delivery date by email.",
  };
  const plan = document.getElementById("monthlyPlan");
  const volume = document.getElementById("monthlyVolume");
  const estimate = document.getElementById("monthlyCost");
  function monthlyCount() {
    return /^[1-8]$/.test(volume.value) ? Number(volume.value) : 0;
  }
  const offers = new Map([
    ["listing-copy", copyQuote],
    ["room-and-copy", roomQuote],
    ["multi-property", batchQuote],
    ["monthly-copy", monthlyQuote],
  ]);
  const requestedOffer = params.get("offer");
  if (offers.has(requestedOffer)) serviceField.value = requestedOffer;
  const selectedQuote = () => offers.get(serviceField.value) || copyQuote;

  function requestBody(quote) {
    // At most 11 characters here keeps a 400-character brief within the 500-character limit.
    const prefix = quote === monthlyQuote ? (monthlyCount() ? "Monthly " + monthlyCount() + ": " : "Monthly: ") :
      quote === batchQuote ? "Batch job: " : "Brief: ";
    return {
      name: value("hireName"),
      email: value("hireEmail"),
      city: value("hireCity"),
      intent: quote.intent,
      // Keep the listing-copy prefix used by the notification worker to route quotes.
      note: quote.note + sourceNote + prefix + value("hireBrief"),
      website: value("hireWebsite"),
    };
  }

  function updateSummary(body, quote) {
    const message = ["I'd like a quote for " + quote.title + ".", "Name: " + body.name,
      "Reply email: " + body.email, "City: " + body.city, body.note,
      "Please confirm scope, final price and delivery date before payment."].join("\n");
    summary.value = message;
  }

  // Only fixed service and channel labels reach analytics. Never include the brief or reference.
  const channels = new Set(["home", "nav", "copy-pack", "home-layout", "home-batch", "home-monthly", "sample", "process", "planner", "demo", "room-planner", "room-studio", "services", "room-sample", "pricing", "buy", "sell", "error", "start", "copy", "paid", "turnover-prices", "mobile"]);
  function track(event) {
    try {
      window.SRU_ANALYTICS?.track(event, {
        service: offers.has(serviceField.value) ? serviceField.value : "listing-copy",
        source: channels.has(source) ? source : "other",
      });
    } catch { /* Inquiry delivery must work independently of analytics. */ }
  }
  let started = false;
  track("quote_view");
  const detail = document.getElementById("serviceDetail");
  function refreshOffer() {
    const quote = selectedQuote();
    const monthly = quote === monthlyQuote;
    if (detail) detail.textContent = quote.detail;
    briefField.placeholder = quote.placeholder;
    plan.hidden = !monthly;
    volume.required = monthly;
    if (monthly) {
      const count = monthlyCount();
      const message = count ? "Estimated monthly cost of $" + (count * 150).toLocaleString("en-US") :
        volume.value === "custom" ? "Include your typical monthly range in the brief." : "";
      if (estimate.textContent !== message) estimate.textContent = message;
    }
    updateSummary(requestBody(quote), quote);
  }
  refreshOffer();

  form.addEventListener("input", () => {
    if (!started) { started = true; track("quote_start"); }
    refreshOffer();
    if (completed) {
      completed = false;
      button.disabled = false;
      button.textContent = "Send my request";
      status.textContent = "You changed your brief. Submitting again creates another request.";
    }
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submitting || completed || !form.reportValidity()) return;
    if (!document.getElementById("hireConsent").checked) return;
    const quote = selectedQuote();
    const body = requestBody(quote);
    updateSummary(body, quote);
    if (body.name.length < 2 || !value("hireBrief")) {
      status.textContent = "Enter your name and a short property brief.";
      status.focus();
      return;
    }
    track("quote_submit");
    submitting = true;
    const pendingFields = Array.from(form.elements || []).filter(el => !el.disabled && !el.readOnly && el !== button);
    for (const field of pendingFields) field.disabled = true;
    button.disabled = true;
    button.textContent = "Sending request…";
    status.textContent = "";
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      const isJson = (response.headers.get("content-type") || "").includes("application/json");
      const data = isJson ? await response.json() : null;
      if (!response.ok || !data || data.ok !== true || typeof data.id !== "string" || !data.id.trim()) {
        throw new Error(response.status === 429
          ? "Too many requests. Please wait before retrying or call Andrew at the number below."
          : "We could not confirm receipt. Your brief is still here. Call Andrew at the number below or try again.");
      }
      const reference = data.id.slice(0, 80);
      status.textContent = data.emailed === true
        ? "Request received and Andrew's notification was sent. Reference: " + reference + ". No payment has been taken. " + quote.nextStep
        : "Request saved. Reference: " + reference + ". We could not confirm Andrew's email notification. Use the phone number below and give Andrew this reference. No payment has been taken.";
      body.note += " | Saved request reference: " + reference;
      updateSummary(body, quote);
      track(data.emailed === true ? "quote_notified" : "quote_saved_email_unconfirmed");
      completed = true;
      button.textContent = "Request saved — no charge";
    } catch (error) {
      track("quote_receipt_unconfirmed");
      status.textContent = error.name === "AbortError"
        ? "The request timed out. Your receipt is unconfirmed. Your brief is still here. Call Andrew at the number below before submitting again."
        : error.message?.startsWith("Too many requests") ? error.message
        : "We could not confirm receipt. Your brief is still here. Call Andrew at the number below or try again.";
      button.textContent = "Try request again";
    } finally {
      clearTimeout(timer);
      submitting = false;
      for (const field of pendingFields) field.disabled = false;
      button.disabled = completed;
      status.focus();
    }
  });
  button.disabled = false;
})();
