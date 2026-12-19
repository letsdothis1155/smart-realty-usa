(() => {
  const button = document.getElementById("installApp");
  const help = document.getElementById("installHelp");
  let prompt;
  if (navigator.standalone) button.hidden = true;
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    prompt = event;
  });
  window.addEventListener("appinstalled", () => {
    button.hidden = true;
    prompt = null;
    if (help.open) help.close();
  });
  button.addEventListener("click", async () => {
    if (!prompt) return help.showModal();
    const current = prompt;
    prompt = null;
    try {
      await current.prompt();
      if ((await current.userChoice).outcome === "accepted") button.hidden = true;
    } catch {
      help.showModal();
    }
  });
  function update() {
    document.getElementById("connectivity").hidden = navigator.onLine;
  }
  update();
  window.addEventListener("online", update);
  window.addEventListener("offline", update);
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/m/sw.js", { scope: "/m/" }).catch(() => {
      document.getElementById("connectivity").textContent = "Offline setup unavailable. Reconnect to keep browsing.";
    });
  }
})();
