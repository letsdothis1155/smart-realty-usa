(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const homes = window.SRU_PROPERTIES;
  const search = window.SRUSearch;
  const slides = ["sr-003","sr-001","sr-009","sr-011"].map(id => homes.find(p=>p.id===id)).filter(Boolean);
  let slide = 0;
  function feature(step) {
    slide = (slide+step+slides.length)%slides.length;
    const p = slides[slide];
    $("heroPanelImg").src = p.image;
    $("heroPanelImg").alt = $("heroPanelTitle").textContent = p.title;
    $("heroPanelLoc").textContent = p.location+" · "+p.beds+" bd · "+p.baths+" ba";
    $("heroPanelView").href = "/showcase/?listing="+p.id;
    $("heroPanel3d").href = "/walk/?listing="+p.id;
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
  const perPage = 6;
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
    const results = search.filterListings(homes,parsed,extra).filter(p=>!region || p.state===region);
    const compare = {low:(a,b)=>a.offer-b.offer, high:(a,b)=>b.offer-a.offer, space:(a,b)=>b.sqft-a.sqft};
    if ($("sortHomes").value) results.sort(compare[$("sortHomes").value]);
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
    $("resultsGrid").replaceChildren();
    for (const home of results.slice((page-1)*perPage,page*perPage)) {
      const card = $("homeCard").content.cloneNode(true);
      const el = selector => card.querySelector(selector);
      const room = search.matchingRoom(home,parsed.room) || home.rooms[0];
      const link = new URLSearchParams({listing:home.id,room:room.id});
      el(".details-link").href = "/showcase/?"+link;
      el("img").src = home.image;
      el("h3").textContent = home.title;
      el(".value").textContent = "$"+home.offer.toLocaleString("en-US");
      el(".place").textContent = home.location;
      el(".facts").textContent = home.beds+" bd  ·  "+home.baths+" ba  ·  "+home.sqft.toLocaleString("en-US")+" sq ft";
      el(".walk").href = "/walk/?"+link;
      if (parsed.room) el(".walk span").textContent = room.label+" ↗";
      el(".overview").href = "/tour/?"+link+"&from="+encodeURIComponent(url.pathname+url.search+"#listings");
      $("resultsGrid").append(card);
    }
    if (scroll) {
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
  $("heroFilterButton").onclick = () => filters($("heroFilters").hidden);
  $("heroSearchForm").onsubmit = e => { e.preventDefault(); $("statePicker").value=""; update(); };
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
