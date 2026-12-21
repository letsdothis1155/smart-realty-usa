// Only fixed labels can enter the notification subject. Existing hire and
// workshop requests identify their offer in the opening line of the brief.
/**
 * @param {string} intent
 * @param {string} note
 * @param {unknown} service
 */
export function quoteServiceFor(intent, note, service) {
  if (intent === "services" && note.startsWith("Listing copy pack | starting quote USD 150 | /hire/ | ")) {
    return "Listing copy";
  }
  if (intent !== "other") return "";
  if (note.startsWith("Quote: copy + one-room layout | /hire/ | ")) {
    return "Listing copy + one-room visualization";
  }
  if (service === "page") return "Property page";
  if (service === "seo") return "Search visibility";
  return "";
}
