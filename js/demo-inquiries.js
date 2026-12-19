// Keep support and waitlist requests working even if the demo catalog fails.
(() => {
  "use strict";
  const byId = id => document.getElementById(id);
  const value = id => byId(id).value.trim();
  function attach(formId, buttonId, statusId, source, getDetails) {
    const form = byId(formId);
    const button = byId(buttonId);
    const status = byId(statusId);
    function report(message, ok = false) {
      status.textContent = message;
      status.classList.remove("hidden");
      status.classList.toggle("ok", ok);
    }
    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (button.disabled || !form.reportValidity()) return;
      const body = getDetails();
      if (body.name.length < 2) return report("Enter your name so Andrew can reply.");
      const controls = Array.from(form.elements).filter(el => !el.disabled);
      for (const field of controls) field.disabled = true;
      report("Sending…");
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      try {
        const res = await fetch("/api/signup", {
          method: "POST", signal: controller.signal,
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(body),
        });
        if (res.status === 429) return report("Too many requests. Please wait or call Andrew at 502-539-1090.");
        const data = await res.json();
        if (!res.ok || data?.ok !== true || typeof data.id !== "string" || !data.id.trim()) throw new Error();
        const emailed = data.emailed === true;
        const reference = data.id.trim().slice(0, 80);
        report("Request saved. Reference: " + reference + ". " + (emailed
          ? "Andrew was notified."
          : "Email delivery is unconfirmed. Call Andrew at 502-539-1090 with this reference."), true);
        form.reset();
        try { window.SRU_ANALYTICS?.track("lead_submitted", { source, emailed }); } catch { /* optional */ }
      } catch {
        report("Receipt unconfirmed. Your details are still here. Call Andrew at 502-539-1090 before retrying.");
      } finally {
        clearTimeout(timer);
        for (const field of controls) field.disabled = false;
      }
    });
    button.disabled = false;
  }
  attach("waitlistForm", "waitlistBtn", "waitlistMsg", "homepage_waitlist", () => ({
    name: value("waitlistName"), email: value("waitlistEmail"),
    intent: "other", note: "Smart Realty waitlist | Launch updates and demo invites",
  }));
  if (window.location?.search && new URLSearchParams(window.location.search).get("app") === "smart-realty") {
    byId("contactInterest").value = "smart-realty";
    byId("contactMsg").placeholder = "Optional details about your Android device";
  }
  attach("contactLeadForm", "contactLeadBtn", "contactLeadMsg", "support_contact", () => {
    const intent = value("contactInterest");
    if (intent === "smart-realty") {
      return { name: value("contactName"), email: value("contactEmail"), intent: "other",
        note: "Smart Realty Android access request | " + (value("contactMsg") || "Please contact me.") };
    }
    const prefix = intent === "services"
      ? "Listing copy pack | starting quote USD 150 | /hire/ | Source: support | "
      : "Support | " + intent + " | ";
    return { name: value("contactName"), email: value("contactEmail"), intent, note: prefix + (value("contactMsg") || "Please contact me.") };
  });
})();
