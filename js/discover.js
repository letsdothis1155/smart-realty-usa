(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const homes = window.SRU_PROPERTIES;
  const search = window.SRUSearch;
  const asset = path => !path || /^(?:https?:|\/|data:)/.test(path) ? path : "/" + path;
  const slides = ["sr-003","sr-001","sr-009","sr-011"].map(id => homes.find(p=>p.id===id)).filter(Boolean);
  // Demo saves stay separate from account favorites and live provider inventory.
  const storageKey = "sru_demo_shortlist_v1";
  const byId = new Map(homes.map(home => [home.id,home]));
  const dialog = $("savedHomes");
  const price = home => "$"+home.offer.toLocaleString("en-US");
  let persistent = true;
  function readSaved() {
    try {
      const ids = JSON.parse(localStorage.getItem(storageKey) || "[]");
      return new Set(Array.isArray(ids) ? ids.filter(id=>byId.has(id)) : []);
    } catch {
      persistent = false;
      return new Set();
    }
  }
  let saved = readSaved();
  let noticeTimer;
  function syncButton(button) {
    const home = byId.get(button.dataset.home);
    const active = saved.has(home.id);
    button.setAttribute("aria-pressed", String(active));
    button.setAttribute("aria-label", (active ? "Unsave " : "Save ")+home.title);
    button.title = active ? "Remove from saved homes" : "Save for comparison";
  }
  function bindSave(button,home) {
    button.dataset.home = home.id;
    button.onclick = () => toggleSave(home);
    syncButton(button);
  }
  function syncSaved() {
    $("savedCount").textContent = saved.size;
    $("savedCount").hidden = !saved.size;
    $("savedButton").setAttribute("aria-label","Saved homes ("+saved.size+"). Compare homes");
    document.querySelectorAll(".save-home[data-home]").forEach(syncButton);
  }
  function toggleSave(home) {
    const remove = saved.has(home.id);
    if (remove) saved.delete(home.id);
    else saved.add(home.id);
    try {
      localStorage.setItem(storageKey, JSON.stringify([...saved]));
      persistent = true;
    } catch { persistent = false; }
    syncSaved();
    if (dialog.open) return;
    const notice = $("saveNotice");
    clearTimeout(noticeTimer);
    notice.textContent = remove ? "Home removed" : persistent ? "Home saved" : "Saved for this visit";
    if (saved.size) {
      const button = document.createElement("button");
      button.textContent = saved.size > 1 ? "Compare homes" : "View saved";
      button.onclick = openSaved;
      button.onblur = () => { if (notice.contains(button)) notice.replaceChildren(); };
      notice.append(button);
    }
    noticeTimer = setTimeout(() => { if (!notice.matches(":focus-within")) notice.replaceChildren(); },4500);
  }
  // Keep starting rooms in sync within this page. Only home IDs are persisted.
  const chosenRooms = new Map();
  const refreshCard = new WeakMap();
  function bindRooms(card,home,from) {
    const select = card.querySelector(".start-room");
    const walk = card.querySelector(".walk");
    const overview = card.querySelector(".overview");
    const details = card.querySelector(".details-link");
    const image = card.querySelector("img");
    const caption = card.querySelector(".photo-caption");
    const coverRoom = home.rooms.find(r=>r.photo===home.image);
    const gallery = [coverRoom, ...home.rooms.filter(r=>r.photo && r.photo!==home.image)];
    select.setAttribute("aria-label","Starting room for "+home.title);
    for (const r of home.rooms) select.add(new Option(r.label,r.id));
    select.dataset.listing = home.id;
    let index;
    function setRoom() {
      const chosen = chosenRooms.get(home.id);
      const room = chosen || coverRoom || home.rooms[0];
      select.value = room.id;
      const link = new URLSearchParams({listing:home.id,room:room.id});
      walk.href = "/walk/?"+link+(from ? "#results="+encodeURIComponent(from.toString()) : "");
      walk.setAttribute("aria-label","Start tour of "+home.title+" in "+room.label);
      details.href = "/showcase/?"+(chosen || coverRoom ? link : "listing="+home.id);
      if (overview) {
        overview.href = "/tour/?"+link+"&from="+encodeURIComponent(location.pathname+location.search+"#listings");
        overview.setAttribute("aria-label","3D model of "+home.title+" — "+room.label);
      }
      index = Math.max(0,gallery.indexOf(chosen));
      const photo = chosen ? chosen.photo : home.image;
      const label = (chosen || coverRoom)?.label || "Cover";
      image.onerror = () => {
        image.onerror = null;
        image.src = photo && photo!==home.image ? asset(home.image) : "/images/photo-unavailable.svg";
        caption.textContent = "Photo unavailable";
      };
      image.src = asset(photo || home.image);
      caption.textContent = photo ? label+(overview ? " · "+(index+1)+" / "+gallery.length : "") : "Cover · No room photo";
    }
    function choose(room) {
      if (room) chosenRooms.set(home.id,room);
      else chosenRooms.delete(home.id);
      setRoom();
      for (const other of document.querySelectorAll(".start-room")) {
        if (other!==select && other.dataset.listing===home.id) refreshCard.get(other)();
      }
    }
    refreshCard.set(select,setRoom);
    select.onchange = () => choose(home.rooms[select.selectedIndex]);
    if (overview) {
      const nav = card.querySelector(".photo-nav");
      nav.hidden = gallery.length<2;
      for (const [step,name] of [[-1,"Previous"],[1,"Next"]]) {
        const button = nav.querySelector(step===1 ? ".next-photo" : ".prev-photo");
        button.setAttribute("aria-label",name+" photo of "+home.title);
        button.onclick = () => choose(gallery[(index+step+gallery.length)%gallery.length]);
      }
    }
    setRoom();
  }
  function renderSaved() {
    const panel = $("comparison");
    const offset = panel.scrollLeft;
    panel.replaceChildren();
    $("savedTitle").textContent = saved.size>1 ? "Compare homes" : "Saved homes";
    $("savedNote").textContent = saved.size ?
      (persistent ? "Saved in this browser." : "Saved until this page closes.")+" Demo prices and estimated rooms." :
      "Tap the heart on any demo home to save it here. Save two or more to compare them.";
    panel.hidden = !saved.size;
    for (const id of saved) {
      const home = byId.get(id);
      const card = $("compareCard").content.cloneNode(true);
      const el = selector => card.querySelector(selector);
      el("h3").textContent = home.title;
      el(".place").textContent = home.location;
      const features = home.rooms.filter(r=>!["living","kitchen","bedroom","bathroom","powder"].includes(r.type));
      const facts = [price(home),home.beds,home.baths,home.sqft.toLocaleString("en-US")+" sq ft",features.map(r=>r.label).join(", ") || "—"];
      card.querySelectorAll("dd").forEach((node,i)=>node.textContent=facts[i]);
      bindRooms(card,home);
      const remove = el(".remove-home");
      remove.setAttribute("aria-label","Remove "+home.title+" from saved homes");
      remove.onclick = () => {
        const index = [...saved].indexOf(id);
        toggleSave(home);
        renderSaved();
        const remaining = panel.querySelectorAll(".remove-home");
        (remaining[index] || remaining[index-1] || $("keepBrowsing")).focus();
      };
      panel.append(card);
    }
    panel.scrollLeft = offset;
  }
  function openSaved() {
    clearTimeout(noticeTimer);
    $("saveNotice").replaceChildren();
    renderSaved();
    dialog.showModal();
  }
  $("savedButton").onclick = openSaved;
  $("keepBrowsing").onclick = () => {
    dialog.close();
    $("listTitle").focus({preventScroll:true});
    $("listings").scrollIntoView();
  };
  function refreshSaved() {
    if (!persistent) return;
    saved = readSaved();
    syncSaved();
    if (dialog.open) renderSaved();
  }
  addEventListener("storage",e=>{ if (!e.key || e.key===storageKey) refreshSaved(); });
  addEventListener("pageshow",e=>{ if (e.persisted) refreshSaved(); });
  syncSaved();

  let slide = 0;
  function feature(step) {
    slide = (slide+step+slides.length)%slides.length;
    const p = slides[slide];
    bindSave($("saveFeatured"),p);
    $("heroPanelImg").src = asset(p.image);
    $("heroPanelImg").alt = $("heroPanelTitle").textContent = p.title;
    $("heroPanelLoc").textContent = p.location+" · "+p.beds+" bd · "+p.baths+" ba";
    $("heroPanelView").href = "/showcase/?listing="+p.id;
    $("heroPanel3d").href = "/walk/?listing="+p.id;
    $("heroPanel3d").setAttribute("aria-label","Start 3D tour of "+p.title);
    $("slideNumber").textContent = "0"+(slide+1)+" / 0"+slides.length;
  }
  $("prevSpotlight").onclick = () => feature(-1);
  $("nextSpotlight").onclick = () => feature(1);
  if (slides.length) feature(0);
  const fields = {find:"heroLocation",region:"statePicker",ceiling:"heroPrice",kind:"heroType",
    bedrooms:"heroBeds",bathrooms:"heroBaths",order:"sortHomes"};
  for (const [code,name] of Object.entries(search.states).sort((a,b)=>a[1].localeCompare(b[1]))) {
    $("statePicker").add(new Option(name,code));
  }
  for (const value of new Set([...search.roomNames,...Object.values(search.states),...homes.map(p=>p.city+", "+p.state)])) {
    $("demoMarkets").append(new Option(value,value));
  }
  const featured = ["sr-001","sr-009","sr-011","sr-003","sr-010","sr-019"];
  const catalog = [...featured.map(id=>byId.get(id)).filter(Boolean), ...homes.filter(h=>!featured.includes(h.id))];
  const perPage = 6;
  // Demo homes share stock photos. Lead each page with distinct room
  // previews, keeping the original order for ties and explicit sorts.
  function roomOrder(homes,name) {
    const pending = homes.map(home=>({home,photo:search.matchingRoom(home,name)?.photo}));
    const ordered = [];
    const seen = new Set();
    while (pending.length) {
      if (ordered.length%perPage===0) seen.clear();
      let index = pending.findIndex(item=>item.photo && !seen.has(item.photo));
      if (index<0) index = pending.findIndex(item=>!seen.has(item.photo || item.home.image));
      const [item] = pending.splice(Math.max(index,0),1);
      seen.add(item.photo || item.home.image);
      ordered.push(item.home);
    }
    return ordered;
  }
  let page = 1;
  function filters(open) {
    $("heroFilters").hidden = !open;
    $("heroFilterButton").setAttribute("aria-expanded",String(open));
  }
  function render(url, scroll) {
    const params = url.searchParams;
    for (const [key,id] of Object.entries(fields)) {
      const el = $(id);
      el.value = params.get(key) || (el.options?.[0].value ?? "");
      if (el.selectedIndex === -1) el.selectedIndex = 0;
    }
    const query = $("heroLocation").value.trim();
    const parsed = search.parseQuery(query);

    const region = $("statePicker").value;
    const extra = {priceMax:+$("heroPrice").value, beds:+$("heroBeds").value,
      baths:+$("heroBaths").value, propertyType:$("heroType").value};
    filters(Object.values(extra).some(Boolean));
    let results = search.filterListings(catalog,parsed,extra).filter(p=>!region || p.state===region);
    const compare = {low:(a,b)=>a.offer-b.offer, high:(a,b)=>b.offer-a.offer, space:(a,b)=>b.sqft-a.sqft};
    if ($("sortHomes").value) results.sort(compare[$("sortHomes").value]);
    else if (parsed.room) results = roomOrder(results,parsed.room);
    const pages = Math.max(1,Math.ceil(results.length/perPage));
    page = Math.min(pages,Math.max(1,parseInt(params.get("pg"),10)||1));
    $("pageInfo").textContent = page+" of "+pages;
    $("pageInfo").parentElement.hidden = pages===1;
    $("pageBack").disabled = page===1;
    $("pageNext").disabled = page===pages;
    $("resetSearch").hidden = !query && !region && $("heroFilters").hidden;
    $("resultCount").textContent = (results.length || "No")+" sample home"+(results.length===1?"":"s")+
      (query?" matching “"+query+"”":"")+(region?" in "+search.states[region]:"")+
      (results.length?"":" · Try another location or clear filters.");
    // Carry only discovery filters in the tour fragment, never a return URL.
    const from = new URLSearchParams();
    for (const key of [...Object.keys(fields),"pg"]) {
      if (params.has(key)) from.set(key,params.get(key));
    }
    const resume = new URLSearchParams(url.hash.slice(1));
    let returning;
    $("resultsGrid").replaceChildren();
    for (const home of results.slice((page-1)*perPage,page*perPage)) {
      const card = $("homeCard").content.cloneNode(true);
      const el = selector => card.querySelector(selector);
      const room = search.matchingRoom(home,parsed.room);
      if (room) chosenRooms.set(home.id,room);
      if (resume.get("resume")===home.id) {
        const lastRoom = home.rooms.find(r=>r.id===resume.get("room"));
        if (lastRoom) chosenRooms.set(home.id,lastRoom);
        returning = el(".details-link");
      }
      bindSave(el(".save-home"),home);
      bindRooms(card,home,from);
      el("h3").textContent = home.title;
      el(".value").textContent = price(home);
      el(".place").textContent = home.location;
      el(".facts").textContent = home.beds+" bd  ·  "+home.baths+" ba  ·  "+home.sqft.toLocaleString("en-US")+" sq ft";
      $("resultsGrid").append(card);
    }
    if (returning) {
      history.replaceState(null,"",url.pathname+url.search+"#listings");
      requestAnimationFrame(()=>{
        returning.focus({preventScroll:true});
        returning.closest(".home-card").scrollIntoView({block:"center",behavior:"instant"});
      });
    } else if (scroll) {
      $("listTitle").focus({preventScroll:true});
      $("listings").scrollIntoView();
    }
  }
  function update(next=1,reset=false) {
    const url = new URL(location.href);
    for (const [key,id] of Object.entries(fields)) {
      const el = $(id);
      if (!reset && el.value.trim() && el.selectedIndex!==0) url.searchParams.set(key,el.value.trim());
      else url.searchParams.delete(key);
    }
    if (next>1) url.searchParams.set("pg",next);
    else url.searchParams.delete("pg");
    url.hash = "listings";
    history.pushState(null,"",url);
    render(url,true);
  }
  $("editSearch").onclick = event => {
    event.preventDefault();
    filters(true);
    $("heroPrice").focus({preventScroll:true});
    $("heroSearchForm").scrollIntoView({block:"center"});
  };
  $("heroFilterButton").onclick = () => filters($("heroFilters").hidden);
  $("heroSearchForm").onsubmit = e => { e.preventDefault(); if ($("heroLocation").value.trim()) $("statePicker").value=""; update(); };
  for(const button of document.querySelectorAll(".suggested button")) button.onclick = () => {
    $("heroLocation").value = button.textContent;
    $("heroSearchForm").requestSubmit();
  };
  $("statePicker").onchange = () => { $("heroLocation").value=""; update(); };
  $("sortHomes").onchange = () => update();
  $("pageNext").onclick = () => update(page+1);
  $("pageBack").onclick = () => update(page-1);
  $("resetSearch").onclick = () => update(1,true);
  addEventListener("popstate",()=>render(new URL(location.href),false));
  render(new URL(location.href),false);
})();
