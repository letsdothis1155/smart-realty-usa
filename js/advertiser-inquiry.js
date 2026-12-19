/* Public advertiser quote intake. A saved inquiry is never a booking, contract, or charge. */
(function () {
  "use strict";
  const form = document.getElementById("advertiserForm");
  if (!form) return;
  const button = document.getElementById("advertiserSubmit");
  const status = document.getElementById("advertiserStatus");
  const summary = document.getElementById("advertiserSummary");
  let submitting = false;
  let completed = false;
  const value = (id) => document.getElementById(id).value.trim();

  function requestBody() {
    const segments = [
      "Advertising inquiry",
      "Business: " + value("advertiserBusiness"),
      value("advertiserBusinessUrl"),
      "Placement: " + value("advertiserPlacement"),
      value("advertiserDates") && "Dates: " + value("advertiserDates"),
      value("advertiserBudget") && "Monthly budget: " + value("advertiserBudget"),
      "Campaign: " + value("advertiserDetails"),
    ];
    return {
      name: value("advertiserName"),
      email: value("advertiserEmail"),
      phone: value("advertiserPhone"),
      intent: "advertise",
      note: segments.filter(Boolean).join(" | "),
      website: value("advertiserWebsite"),
    };
  }

  const budget = document.getElementById("advertiserBudgetHint");
  function updateSummary(body, reference = "") {
    const remaining = 500 - body.note.length;
    budget.textContent = remaining < 0
      ? "Shorten the campaign or optional details by " + -remaining + " characters before sending."
      : remaining + " characters left across the business, placement and campaign fields.";
    budget.classList.toggle("over", remaining < 0);
    const message = [
      "I would like a written advertising quote for smartrealty.us.",
      "Name: " + body.name,
      "Reply email: " + body.email,
      "Phone: " + (body.phone || "not supplied"),
      body.note,
      "Please confirm availability, exact placement, dates, and total price before invoicing.",
      "This is an inquiry, not a booking or charge.",
    ].join("\n");
    summary.value = reference ? message + "\nSaved inquiry reference: " + reference : message;
  }

  form.addEventListener("input", () => {
    updateSummary(requestBody());
    if (completed) {
      completed = false;
      button.disabled = false;
      button.textContent = "Send inquiry - no charge";
      status.textContent = "You changed the campaign details. Submitting again creates another inquiry.";
    }
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submitting || completed || !form.reportValidity()) return;
    if (!document.getElementById("advertiserConsent").checked) return;
    const body = requestBody();
    updateSummary(body);
    if (!value("advertiserBusiness") || !value("advertiserDetails") || body.name.length < 2 || body.note.length > 500) {
      status.textContent = body.note.length > 500 ? budget.textContent : "Enter your name, business and campaign details.";
      status.focus();
      return;
    }
    submitting = true;
    const pendingFields = Array.from(form.elements || []).filter(el => !el.disabled && !el.readOnly && el !== button);
    for (const field of pendingFields) field.disabled = true;
    button.disabled = true;
    button.textContent = "Sending inquiry...";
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
          : "We could not confirm receipt. Your campaign details are still here. Call Andrew at the number below or try again.");
      }
      const reference = data.id.slice(0, 80);
      status.textContent = data.emailed === true
        ? "Inquiry received and Andrew's notification was sent. Reference: " + reference + ". No advertisement was booked and no charge was made."
        : "Inquiry saved. Reference: " + reference + ". We could not confirm Andrew's email notification. Use the phone number below and give Andrew this reference. No advertisement was booked and no charge was made.";
      updateSummary(body, reference);
      completed = true;
      button.textContent = "Inquiry saved - no charge";
    } catch (error) {
      status.textContent = error.name === "AbortError"
        ? "The request timed out. Your receipt is unconfirmed. Your campaign details are still here. Call Andrew at the number below before submitting again."
        : error.message?.startsWith("Too many requests") ? error.message
        : "We could not confirm receipt. Your campaign details are still here. Call Andrew at the number below or try again.";
      button.textContent = "Try inquiry again";
    } finally {
      clearTimeout(timer);
      submitting = false;
      for (const field of pendingFields) field.disabled = false;
      button.disabled = completed;
      status.focus();
    }
  });

  updateSummary(requestBody());
  button.disabled = false;
})();
