/* Homepage listing brief. Same Web3Forms path as the turnover-prices forms. */
(function () {
  "use strict";
  var WEB3FORMS_URL = "https://api.web3forms.com/submit";
  var WEB3FORMS_PLACEHOLDER = "YOUR_WEB3FORMS_ACCESS_KEY";
  var form = document.getElementById("briefForm");
  if (!form) return;
  var status = document.getElementById("briefStatus");
  var button = form.querySelector('[type="submit"]');

  function readConfig() {
    var cfg = window.TURNOVER_CONFIG || {};
    return {
      web3formsAccessKey: String(cfg.web3formsAccessKey || WEB3FORMS_PLACEHOLDER).trim(),
      contactEmail: cfg.contactEmail || "andrewiredale@smartrealty.us",
    };
  }

  function isPlaceholderKey(key) {
    var value = String(key || "").trim();
    return !value || value === WEB3FORMS_PLACEHOLDER;
  }

  function setStatus(text) {
    if (!status) return;
    status.textContent = text;
  }

  function mailtoFallback(fields) {
    var cfg = readConfig();
    var body = [
      "Property address: " + fields.address,
      "Property type: " + fields.propertyType,
      "Key features: " + fields.features,
      "Deadline: " + fields.deadline,
      "Name: " + fields.name,
      "Email: " + fields.email,
    ].join("\n");
    return "mailto:" + cfg.contactEmail + "?subject=" + encodeURIComponent("Listing brief") +
      "&body=" + encodeURIComponent(body);
  }

  async function submitWeb3Form(fields) {
    var key = String(fields.access_key || "").trim();
    if (isPlaceholderKey(key)) return { ok: false, mode: "placeholder" };
    if (fields.botcheck === true || fields.botcheck === "on") return { ok: false, mode: "bot" };
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, 15000);
    try {
      var res = await fetch(WEB3FORMS_URL, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify(fields),
        signal: controller.signal,
      });
      var data = await res.json();
      if (!res.ok || !data || data.success !== true) throw new Error("Receipt unconfirmed.");
      return { ok: true, mode: "sent" };
    } finally {
      clearTimeout(timer);
    }
  }

  button.disabled = false;
  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    var data = new FormData(form);
    var fields = {
      address: String(data.get("address") || "").trim(),
      propertyType: String(data.get("propertyType") || "").trim(),
      features: String(data.get("features") || "").trim(),
      deadline: String(data.get("deadline") || "").trim(),
      name: String(data.get("name") || "").trim(),
      email: String(data.get("email") || "").trim(),
    };
    var bot = form.querySelector('[name="botcheck"]');
    if (fields.address.length < 4 || !fields.propertyType || fields.features.length < 8 ||
        fields.deadline.length < 2 || fields.name.length < 2 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) {
      setStatus("Check the address, property type, features, deadline, name and email. Nothing was sent.");
      return;
    }
    if (button.disabled) return;
    var controls = Array.from(form.elements).filter(function (el) { return !el.disabled; });
    controls.forEach(function (el) { el.disabled = true; });
    setStatus("Sending…");
    var cfg = readConfig();
    try {
      var result = await submitWeb3Form({
        access_key: cfg.web3formsAccessKey,
        subject: "Listing brief",
        from_name: fields.name || "Smart Realty",
        name: fields.name,
        email: fields.email,
        address: fields.address,
        property_type: fields.propertyType,
        features: fields.features,
        deadline: fields.deadline,
        message: [
          "Property address: " + fields.address,
          "Property type: " + fields.propertyType,
          "Key features: " + fields.features,
          "Deadline: " + fields.deadline,
          "Name: " + fields.name,
          "Email: " + fields.email,
        ].join("\n"),
        botcheck: !!(bot && bot.checked),
      });
      if (!result.ok) {
        setStatus("Nothing was sent. Email Andrew at the address below, or call the number listed.");
        return;
      }
      form.reset();
      setStatus("Brief accepted. Andrew replies with a quote by email, then sends a payment link.");
    } catch {
      setStatus("Receipt unconfirmed. Your details are still here. Email Andrew before retrying: " + mailtoFallback(fields));
    } finally {
      controls.forEach(function (el) { el.disabled = false; });
    }
  });
})();
