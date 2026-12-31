import { modelFor } from "./room-model.js?v=roommatch2";

// Each face is a plane in the same 3D context. The browser handles depth,
// occlusion and perspective even when the optional WebGL editor can't load.
export function renderModel(scene, model) {
  const {width:w, depth:d, height:h, paint, floor, windows, wet, pieces} = model;
  const nodes = document.createDocumentFragment();
  function face(width,height,x,y,z,rotation,color,style="") {
    const plane = document.createElement("div");
    plane.className = "plane " + style;
    plane.style.width = width + "px";
    plane.style.height = height + "px";
    plane.style.backgroundColor = color;
    plane.style.transform = `translate3d(${x-width/2}px,${h*.38-y-height/2}px,${z}px) ${rotation}`;
    nodes.append(plane);
    return plane;
  }
  function block({x,y,z,w,h,d,color,detail=""}) {
    const mid=y+h/2;
    face(w,h,x,mid,z+d/2,"",color,"front " + detail);
    face(w,h,x,mid,z-d/2,"rotateY(180deg)",color,"rear");
    face(d,h,x+w/2,mid,z,"rotateY(90deg)",color,"east");
    face(d,h,x-w/2,mid,z,"rotateY(-90deg)",color,"west");
    face(w,d,x,y+h,z,"rotateX(90deg)",color,"top " + detail);
    if (y<12 && h>4) face(w,d,x,0.3,z,"rotateX(90deg)","#31211355","cast");
  }
  block({x:0,y:-12,z:0,w:w+2,h:11,d:d+2,color:"#546675"});
  face(w,d,0,0,0,"rotateX(90deg)",floor,wet ? "tile" : "timber");
  face(w,h,0,h/2,-d/2,"",paint,"wall back-wall");
  face(d,h,-w/2,h/2,0,"rotateY(90deg)",paint,"wall side-wall");
  if(windows) {
    const wh = wet ? 70 : h*.59;
    const center = wet ? h*.7 : h*.55;
    const pane=face(d*(wet ? .36 : .63),wh,-w/2+2,center,0,"rotateY(90deg)","#c6eaff","window-pane");
    pane.innerHTML="<i></i><i></i><i></i>";
    face(w*.48,d*.63,-w*.26,.25,0,"rotateX(90deg)","transparent","daylight");
  }
  const style=model.style;
  if(style?.bay || style?.twinWindows || style?.clerestory || style?.feature?.includes("dining")) {
    const low=style.clerestory?143:62,top=style.clerestory?198:h-29;
    const span=w*(style.clerestory ? .93 : style.twinWindows ? .18 : .54);
    for(const x of (style.twinWindows ? [-w*.23,w*.06] : [style.bay ? -w*.06 : 0])) {
      const pane=face(span,top-low,x,(top+low)/2,-d/2+3,"","#c6eaff","window-pane");
      pane.innerHTML="<i></i><i></i><i></i>";
      pane.style.borderColor=style.frame;
    }
  }
  if(style?.feature==="corner" || style?.feature==="hearth" || style?.bench) {
    const corner=style.feature==="corner";
    for(const side of (corner?[0]:[-1,1])) {
      const pane=face(corner?w*.71:w*.196,h*.72,corner?-w*.145:side*w*.305,h*.53,-d/2+3,"","#c6eaff","window-pane");
      pane.innerHTML="<i></i><i></i><i></i>";
      pane.style.borderColor=style.frame || "#4f4943";
    }
  }
  for (const p of pieces) block(p);
  scene.replaceChildren(nodes);
}

export function startTour(home, params) {
  const $ = id => document.getElementById(id);
  const tour = $("homeTour"), scene = $("roomScene"), stage = $("roomStage");
  const rooms = home.rooms;
  let index = Math.max(0, rooms.findIndex(room => room.id === params.get("room")));
  try {
    const back = new URL(params.get("from") || "/#listings", location.origin);
    if (back.origin === location.origin && !back.pathname.startsWith("/tour")) {
      $("tourBack").href = back.href;
      if (back.pathname === "/showcase/") $("tourBack").textContent = "← Property page";
    }
  } catch { /* Keep the local catalog link for an invalid return URL. */ }
  $("tourHome").textContent = home.title;
  $("tourLocation").textContent = home.location;
  $("tourFacts").textContent = `${home.beds} beds · ${home.baths} baths · ${home.sqft.toLocaleString("en-US")} sq ft`;
  $("tourCover").src = "/" + home.image;
  $("tourCount").textContent = rooms.length + " rooms";
  const buttons = rooms.map((r,i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = r.label;
    btn.addEventListener("click", () => show(i));
    $("tourRooms").append(btn);
    $("roomSelect").add(new Option(r.label,r.id));
    return btn;
  });
  let model, yaw, tilt, zoom, plan = false;
  function draw() {
    const {width:w,depth:d,height:h} = model;
    const radius = Math.hypot(w,d);
    const sizeX = plan ? w : radius;
    const sizeY = plan ? d : radius*.72 + h*.78;
    const scale = Math.min(stage.clientWidth*.88/sizeX, stage.clientHeight*.89/sizeY) * zoom;
    scene.style.transform = `scale3d(${scale},${scale},${scale}) rotateX(${plan ? -90 : -tilt}deg) rotateY(${plan ? 0 : -yaw}deg)`;
    stage.classList.toggle("plan",plan);
    $("tourPlan").textContent = plan ? "3D view" : "Top view";
    $("tourPlan").setAttribute("aria-pressed",String(plan));
  }
  function reset() {
    yaw = 29;
    tilt = 32;
    zoom = 1;
    plan = false;
    draw();
  }
  function show(n) {
    index = (n + rooms.length) % rooms.length;
    const room = rooms[index];
    model = modelFor(home,room);
    const url = new URL(location.href);
    url.searchParams.set("room",room.id);
    url.searchParams.delete("photo");
    history.replaceState(null,"",url);
    url.searchParams.set("stage","1");
    $("tourEdit").href = url.href;
    $("walkInside").href = "/walk/?" + new URLSearchParams({listing:home.id,room:room.id});
    $("tourRoom").textContent = room.label;
    $("tourNumber").textContent = `Room ${index+1} of ${rooms.length}`;
    $("tourSize").textContent = `Approx. ${Math.round(model.width/30.48)} × ${Math.round(model.depth/30.48)} ft`;
    document.title = room.label + " · " + home.title + " | Smart Realty";
    $("roomSelect").value = room.id;
    buttons.forEach((button,i) => button.setAttribute("aria-current", i === index ? "true" : "false"));
    const rail = $("tourRooms");
    const active = buttons[index];
    rail.scrollTop = active.offsetTop - rail.clientHeight/2 + active.offsetHeight/2;
    $("tourPhoto").hidden = !room.photo;
    if (room.photo) {
      $("roomReference").src = "/" + room.photo;
      $("roomReference").alt = room.label + " stock reference from this listing";
    } else $("roomReference").removeAttribute("src");
    stage.setAttribute("aria-label",room.label + " model. Use the arrow keys to rotate and plus or minus to zoom.");
    renderModel(scene,model);
    reset();
  }
  function changeZoom(amount) {
    zoom = Math.min(2.4,Math.max(.65,zoom+amount));
    draw();
  }
  function rotate(dx,dy) {
    // Limit the view to the two open sides of the cutaway.
    yaw = Math.max(-15, Math.min(96,yaw+dx));
    tilt = Math.max(10, Math.min(80,tilt+dy));
    plan = false;
    draw();
  }
  $("tourPrev").onclick = () => show(index-1);
  $("tourNext").onclick = () => show(index+1);
  $("roomSelect").onchange = e => show(rooms.findIndex(r => r.id === e.target.value));
  $("tourPlus").onclick = () => changeZoom(.16);
  $("tourMinus").onclick = () => changeZoom(-.16);
  $("tourPlan").onclick = () => { plan = !plan; draw(); };
  $("tourReset").onclick = reset;
  $("tourPhoto").onclick = () => $("referenceDialog").showModal();
  $("tourCopy").onclick = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      $("tourCopy").textContent = "Copied";
      setTimeout(() => { $("tourCopy").textContent = "Copy link"; },2000);
    } catch {
      $("shareURL").value = location.href;
      $("shareDialog").showModal();
      $("shareURL").select();
    }
  };
  let pointer;
  stage.onpointerdown = e => {
    if (!e.isPrimary) return;
    stage.setPointerCapture(e.pointerId);
    pointer = e;
  };
  stage.onpointermove = e => {
    if (!pointer || e.pointerId !== pointer.pointerId) return;
    rotate((pointer.clientX-e.clientX)*.35, (pointer.clientY-e.clientY)*.29);
    pointer=e;
  };
  stage.onlostpointercapture = () => { pointer=null; };
  stage.onkeydown = e => {
    const keys = {ArrowLeft:()=>rotate(-8,0),ArrowRight:()=>rotate(8,0),ArrowUp:()=>rotate(0,6),ArrowDown:()=>rotate(0,-6),
      "+":()=>changeZoom(.15),"=":()=>changeZoom(.15),"-":()=>changeZoom(-.15), Home:reset};
    if (Object.hasOwn(keys,e.key)) { e.preventDefault(); keys[e.key](); }
  };
  tour.hidden = false;
  show(index);
  new ResizeObserver(draw).observe(stage);
}
