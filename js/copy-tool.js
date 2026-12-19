// Draft text stays in the editor. Only the labeled facts go into a quote.
(() => {
  "use strict";
  const byId = id => document.getElementById(id);
  const value = id => byId(id).value.trim();
  const fields = byId("copyForm");
  const editor = byId("copyOut");
  const mode = byId("draftMode");
  const refresh = byId("refreshDraft");
  const copy = byId("copyBtn");
  const feedback = byId("copyMsg");
  const form = byId("workshopQuote");
  const send = byId("copyHire");
  const status = byId("quoteMsg");
  const budget = byId("noteBudget");
  const prefix = "Listing copy pack | starting quote USD 150 | /hire/ | Source: workshop";
  let edited = false;
  let pending = false;
  let saved = false;

  function facts() {
    return {
      Property: value("cAddr"), City: value("cCity"), Type: value("cType"),
      Beds: value("cBeds"), Baths: value("cBaths"), "Sq ft": value("cSqft"), Features: value("cFeats"),
    };
  }

  function quoteNote() {
    const parts = Object.entries(facts()).filter(([, v]) => v);
    return [prefix, ...parts.map(([key, v]) => key + ": " + v)].join(" | ");
  }

  function draft() {
    const data = facts();
    if (!Object.values(data).some(Boolean)) return "";
    const { Property, Type, City, Beds, Baths, Features } = data;
    const type = Type || "home";
    const title = str => str.charAt(0).toUpperCase() + str.slice(1);
    const place = City ? " in " + City : "";
    const size = data["Sq ft"] ? Number(data["Sq ft"]).toLocaleString("en-US") + " sq ft" : "";
    const description = [
      Beds && Beds + (Number(Beds) === 1 ? " bedroom" : " bedrooms"),
      Baths && Baths + (Number(Baths) === 1 ? " bath" : " baths"),
      size,
    ].filter(Boolean);
    const highlights = Features.replace(/[.!?]+$/, "");
    const feature = highlights.split(/[,;\n]/)[0].trim();
    const topics = [
      (Beds ? Beds + "-bedroom " : "") + type + place,
      [Property || title(type) + place, size || feature || description.join(", ")].filter(Boolean).join(" — "),
      feature ? title(type) + " with " + feature + place :
        (description.length ? [City || Property || title(type), description.join(", ")].join(" · ") : ""),
    ];
    const headlines = [...new Set(topics.filter(Boolean).map(title))];
    const subject = Property || "This " + type;
    const body = [
      description.length ? subject + place + " offers " + new Intl.ListFormat("en-US").format(description) + "." :
        (City ? subject + " is in " + City + "." : ""),
      highlights && title(highlights) + ".",
    ].filter(Boolean).join(" ") || "Add the location, size or a confirmed feature to complete the description.";
    return ["HEADLINES", ...headlines.map((h, i) => (i + 1) + ". " + h), "", "DESCRIPTION", body].join("\n");
  }

  function updateEditor() {
    mode.textContent = edited ? "Manual edits" : "Live preview";
    refresh.textContent = edited ? "Replace edits with new draft" : "Refresh draft";
    refresh.disabled = !fields.checkValidity() || !Object.values(facts()).some(Boolean);
    copy.disabled = !editor.value.trim();
  }

  function updateBudget() {
    const remaining = 500 - quoteNote().length;
    budget.classList.toggle("over", remaining < 0);
    budget.textContent = remaining < 0
      ? "Shorten the property details by " + -remaining + " characters to send a quote request. Your draft can stay as it is."
      : remaining + " characters available for property details in this request.";
    return remaining >= 0;
  }

  function changed() {
    updateBudget();
    if (!saved) return;
    saved = false;
    send.disabled = false;
    send.textContent = "Send quote request";
    status.textContent = "Your previous request was saved. Sending again creates a new request.";
  }

  fields.addEventListener("input", () => {
    if (!edited) editor.value = fields.checkValidity() ? draft() : "";
    feedback.textContent = edited ? "Your edits are safe. Use the replace button to rebuild from the new details." : "";
    updateEditor();
    changed();
  });
  editor.addEventListener("input", () => {
    edited = true;
    feedback.textContent = "";
    updateEditor();
  });
  fields.addEventListener("submit", event => {
    event.preventDefault();
    if (refresh.disabled || !fields.reportValidity()) return;
    if (edited && !window.confirm("Replace your edited text with a new draft from these property details?")) return;
    edited = false;
    editor.value = draft();
    feedback.textContent = "Draft updated. Verify all details before publishing.";
    updateEditor();
  });

  copy.addEventListener("click", async () => {
    if (!editor.value.trim()) return;
    try {
      await navigator.clipboard.writeText(editor.value);
      feedback.textContent = "Draft copied. Verify the details before publishing.";
    } catch {
      editor.focus();
      editor.select();
      feedback.textContent = "Your text is selected. Use your device’s Copy command.";
    }
  });

  form.addEventListener("input", changed);
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (pending || saved || !form.reportValidity() || !byId("cConsent").checked || !fields.reportValidity()) return;
    const note = quoteNote();
    const name = value("cName");
    if (note === prefix || name.length < 2 || !updateBudget()) {
      status.textContent = note === prefix ? "Add the property details above before requesting a quote." :
        name.length < 2 ? "Enter your name so Andrew can reply." : budget.textContent;
      status.focus();
      return;
    }
    const body = { name, email: value("cEmail"), intent: "services", note, website: "" };
    pending = true;
    const controls = [...fields.elements, ...form.elements].filter(el => !el.disabled);
    for (const el of controls) el.disabled = true;
    status.textContent = "Sending request…";
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch("/api/signup", {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => null);
      if (res.status === 429) {
        status.textContent = "Too many requests. Wait before retrying or call Andrew at the number below.";
        return;
      }
      if (!res.ok || data?.ok !== true || typeof data.id !== "string" || !data.id.trim()) throw new Error();
      saved = true;
      send.textContent = "Request saved — no charge";
      status.textContent = "Request saved. Reference: " + data.id.trim().slice(0, 80) + ". " + (data.emailed === true
        ? "Andrew was notified and will confirm the job before payment."
        : "We could not confirm email delivery. Call Andrew with this reference.");
    } catch {
      status.textContent = "Receipt is unconfirmed. Your draft and details are still here. Call Andrew before retrying.";
    } finally {
      clearTimeout(timer);
      pending = false;
      for (const el of controls) el.disabled = false;
      send.disabled = saved;
      status.focus();
    }
  });
  editor.value = draft();
  updateEditor();
  updateBudget();
  send.disabled = false;
})();
