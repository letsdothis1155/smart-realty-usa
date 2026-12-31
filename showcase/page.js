import { renderModel } from "/js/home-tour.js?v=roommatch2";
import { modelFor } from "/js/room-model.js?v=roommatch2";

const $ = id => document.getElementById(id);
const catalog = window.SRU_PROPERTIES || [];
const query = new URLSearchParams(location.search);
const home = catalog.find(item => item.id === (query.get("listing") || "sr-019"));
const money = value => value.toLocaleString("en-US", {style:"currency", currency:"USD", minimumFractionDigits:0});

function startGallery(selectRoom) {
  const photos = [...new Set([home.image, ...home.images].filter(Boolean))];
  const dialog = $("photoDialog");
  let index = 0;
  const buttons = photos.map((src,i) => {
    const button = document.createElement("button");
    button.setAttribute("aria-label","Show photo " + (i+1));
    const image = new Image();
    image.src = "/" + src;
    image.alt = "";
    button.append(image);
    button.onclick = () => show(i);
    $("thumbnails").append(button);
    return button;
  });
  function show(n,sync=true) {
    index = (n+photos.length) % photos.length;
    const number = (index+1) + " / " + photos.length;
    $("photoCount").textContent = number;
    const match=home.rooms.find(room=>room.photo===photos[index]);
    const walk=$("photoWalk");
    walk.hidden=!match;
    if(match) {
      if(sync) selectRoom(match);
      walk.href="/walk/?"+new URLSearchParams({listing:home.id,room:match.id});
      walk.textContent="Walk in 3D · "+match.label+" ↗";
    } else walk.removeAttribute("href");
    for (const image of [$("cover"),$("large")]) {
      image.src = "/" + photos[index];
      image.alt = home.title + " · stock photo " + number;
    }
    buttons.forEach((el,i) => el.setAttribute("aria-pressed",String(i===index)));
    const rail = $("thumbnails");
    const thumb = buttons[index];
    rail.scrollLeft = thumb.offsetLeft - rail.offsetLeft - (rail.clientWidth-thumb.offsetWidth)/2;
  }
  for (const btn of document.querySelectorAll(".prev")) btn.onclick = () => show(index-1);
  for (const btn of document.querySelectorAll(".next")) btn.onclick = () => show(index+1);
  $("openPhoto").onclick = () => dialog.showModal();
  dialog.querySelector(".close").onclick = () => dialog.close();
  for (const element of [dialog,document.querySelector(".photos")]) {
    element.onkeydown = event => {
      if (event.key === "ArrowRight") show(index+1);
      if (event.key === "ArrowLeft") show(index-1);
    };
  }
  const room = home.rooms.find(r=>r.id===query.get("room"));
  function showRoom(selected) {
    show(Math.max(0,photos.indexOf(selected.photo)),false);
    if (!selected.photo) {
      $("photoWalk").hidden=true;
      $("photoCount").textContent="Cover · No photo for "+selected.label;
    }
  }
  if(room) showRoom(room);
  else show(0);
  return showRoom;
}

function startPreview(selectPhoto) {
  const stage = $("roomStage");
  const scene = $("roomScene");
  const rooms = home.rooms;
  $("roomCount").textContent = rooms.length + " rooms · 3D preview";
  rooms.forEach(r => $("space").add(new Option(r.label,r.id)));
  let index = Math.max(0,rooms.findIndex(room=>room.id === query.get("room")));
  let yaw, tilt, model;
  function draw() {
    const radius = Math.hypot(model.width,model.depth);
    const scale = Math.min(stage.clientWidth*.89/radius,stage.clientHeight*.93/(radius*.72 + model.height*.78));
    scene.style.transform = "scale3d(" + [scale,scale,scale].join(",") + ") rotateX(" + -tilt + "deg) rotateY(" + -yaw + "deg)";
  }
  function reset() {
    yaw = 29;
    tilt = 32;
    draw();
  }
  function show(n,sync=true) {
    index = (n+rooms.length) % rooms.length;
    const room = rooms[index];
    $("space").value=room.id;
    if(sync) selectPhoto(room);
    const url = new URL(location.href);
    url.searchParams.set("listing",home.id);
    url.searchParams.set("room",room.id);
    history.replaceState(null,"",url);
    const tour = new URLSearchParams({listing:home.id, room:room.id, from:url.pathname+url.search+"#rooms"});
    $("fullTour").href = "/tour/?" + tour;
    $("walkInside").href = "/walk/?" + new URLSearchParams({listing:home.id,room:room.id});
    model = modelFor(home,room);
    renderModel(scene,model);
    stage.setAttribute("aria-label",room.label+" model. Rotate with the arrow keys.");
    $("dimensions").textContent = room.label+" · ≈ "+Math.round(model.width/30.48)+" × "+Math.round(model.depth/30.48)+" ft";
    reset();
  }
  function rotate(dx,dy) {
    yaw = Math.max(-15,Math.min(96,yaw+dx));
    tilt = Math.max(10,Math.min(80,tilt+dy));
    draw();
  }
  let drag;
  stage.onpointerdown = event => {
    if (!event.isPrimary) return;
    stage.setPointerCapture(event.pointerId);
    drag = event;
  };
  stage.onpointermove = event => {
    if (drag?.pointerId !== event.pointerId) return;
    rotate((drag.clientX-event.clientX)*.4,(drag.clientY-event.clientY)*.35);
    drag=event;
  };
  stage.onlostpointercapture = () => {drag=null;};
  stage.onkeydown = event => {
    const movement={ArrowLeft:[-8,0], ArrowRight:[8,0], ArrowUp:[0,6], ArrowDown:[0,-6]};
    if (Object.hasOwn(movement,event.key)) {
      rotate(...movement[event.key]);
      event.preventDefault();
    }
  };
  $("space").onchange = () => show($("space").selectedIndex);
  $("prevRoom").onclick = () => show(index-1);
  $("nextRoom").onclick = () => show(index+1);
  $("resetView").onclick = reset;
  show(index,false);
  new ResizeObserver(draw).observe(stage);
  return room => show(rooms.indexOf(room),false);
}

function setup() {
  if (!home?.rooms?.length) {
    $("unavailable").hidden=false;
    $("copy").hidden=true;
    return;
  }
  document.title = home.title + " · Sample property | Smart Realty USA";
  $("title").textContent = home.title;
  $("market").textContent = home.location;
  $("beds").textContent = home.beds;
  $("baths").textContent = home.baths;
  $("area").textContent = home.sqft.toLocaleString("en-US");
  $("description").textContent = home.id === "sr-019" ?
    "Welcome guests in the front parlor and keep the second for a quiet evening with a book. This brick brownstone in the Highlands has smart-home wiring and restaurants a short walk away." : home.desc;
  $("price").textContent = money(home.offer);
  const cents = window.SRU_CONFIG?.serviceSkus?.property_site?.cents;
  if (cents) $("pagePrice").textContent = money(cents/100);
  const sorted = [...catalog].sort((a,b)=>a.location.localeCompare(b.location));
  for (const p of sorted) $("homes").add(new Option(p.location+" · "+p.title,p.id));
  $("homes").value = home.id;
  $("homes").onchange = () => location.assign("?listing="+encodeURIComponent($("homes").value));
  $("copy").onclick = async () => {
    const url = new URL("/showcase/",location.origin);
    url.searchParams.set("listing",home.id);
    if (!$("photoWalk").hidden || location.hash === "#rooms") {
      url.searchParams.set("room",$("space").value);
      url.hash = location.hash;
    }
    try {
      await navigator.clipboard.writeText(url.href);
      $("copy").textContent = "Link copied";
      setTimeout(()=>{ $("copy").textContent = "Copy page link"; },2000);
    } catch {
      $("shareLink").value = url.href;
      $("linkDialog").showModal();
      $("shareLink").select();
    }
  };
  $("property").hidden=false;
  const selectRoom = startPreview(room=>selectPhoto(room));
  const selectPhoto = startGallery(selectRoom);
}
setup();
