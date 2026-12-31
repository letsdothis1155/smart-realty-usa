import "/js/listings.js";
import "/js/demo-homes.js";
import {modelFor} from "/js/room-model.js?v=twilight1";
import {startingView,move} from "./motion.mjs";

const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const home = window.SRU_PROPERTIES.find(p => p.id===(params.get("listing")||"sr-001"));
const photos = {living:"wooden_lounge",kitchen:"kiara_interior",bedroom:"lythwood_room",
  bathroom:"modern_bathroom",parlor:"reading_room",lounge:"lythwood_lounge"};
const label = "Drag to look around · WASD or arrows to move";
const pad = document.querySelector(".pad");
const canvas = $("view");
const keys = new Set();
let engine, index, model, view, last, frame, dragging, panorama, source;
const clamp = angle => Math.min(1.43,Math.max(-1.43,angle));
function schedule() {
  if (!frame) frame=requestAnimationFrame(draw);
}
function draw(time) {
  frame=0;
  if(!engine || !view || !$("fallback").hidden) return;
  const elapsed=Math.min(.05,(time-(last||time-16))/1000);
  last=time;
  const held = (...names) => +names.some(n=>keys.has(n));
  const forward=held("KeyW","ArrowUp")-held("KeyS","ArrowDown");
  const right=held("KeyD","ArrowRight")-held("KeyA","ArrowLeft");
  if(panorama) {
    view.yaw-=right*elapsed*1.3;
    view.pitch=clamp(view.pitch+forward*elapsed);
  } else move(model,view,forward,right,elapsed);
  try { engine.draw(view); $("status").hidden=true; }
  catch { fallback(); return; }
  if(keys.size) schedule();
}
function fallback() {
  $("status").hidden=true;
  $("fallback").hidden=false;
  keys.clear();
  canvas.setAttribute("inert","");
  $("hint").hidden=true;
  document.querySelector(".top").hidden=true;
  pad.hidden=true;
  document.querySelector(".tools").hidden=true;
  const stock=home.rooms[index].photo;
  $("fallbackImage").style.backgroundImage=stock?'url("/'+stock+'")':"none";
  $("fallbackMessage").textContent=(stock?"Sample photo. ":"")+"Explore this room in the interactive model.";
}
function reset() {
  view=panorama?{x:0,eye:0,z:0,pitch:-.03,yaw:0}:startingView(model);
  schedule();
}
function changePhoto(enabled) {
  panorama=enabled;
  $("mode").textContent=enabled?"360° inspiration":"Illustrative 3D";
  $("size").textContent=enabled?"Stock photo · Separate space":
    "Est. "+Math.round(model.width/30.48)+" × "+Math.round(model.depth/30.48)+" ft";
  $("photo").textContent=enabled?"Walk in 3D":"360° photo";
  $("photo").hidden=!source;
  $("hint").textContent=enabled?"Drag or use arrows to look around":matchMedia("(pointer:coarse), (max-width:680px)").matches?"Drag to look · Hold arrows to walk":label;
  $("evening").hidden=enabled;
  pad.hidden=enabled;
  if(enabled) $("status").hidden=false;
  engine.panorama(enabled?source:null,()=>{
    if (panorama) {
      changePhoto(false);
      $("hint").textContent="Photo unavailable. You can still walk through the room.";
    }
  });
  reset();
}
function select(n) {
  index=(n+home.rooms.length)%home.rooms.length;
  const room=home.rooms[index];
  $("room").value=room.id;
  $("count").textContent="Room "+(index+1)+" of "+home.rooms.length;
  document.title=room.label+" · "+home.title+" | Smart Realty";
  const link=new URLSearchParams({listing:home.id,room:room.id});
  history.replaceState(null,"","?"+link);
  $("home").href="/showcase/?"+link+"#rooms";
  $("model").href=$("retry").href="/tour/?"+link+"&from="+encodeURIComponent(location.pathname+location.search);
  source=photos[room.type]?"./panoramas/"+photos[room.type]+".jpg":null;
  model=modelFor(home,room);
  if (!engine || !$("fallback").hidden) return fallback();
  keys.clear();
  try {
    engine.build(model,room.type);
    changePhoto(false);
  } catch { fallback(); }
}
function controls() {
  $("prev").onclick=()=>select(index-1);
  $("next").onclick=()=>select(index+1);
  $("room").onchange=()=>select($("room").selectedIndex);
  $("photo").onclick=()=>changePhoto(!panorama);
  $("evening").onclick=()=>{
    const button=$("evening");
    const enabled=button.getAttribute("aria-pressed")!=="true";
    button.setAttribute("aria-pressed",String(enabled));
    button.title=enabled?"Restore daytime lighting":"Switch to evening light";
    engine.setEvening(enabled);
  };
  $("reset").onclick=reset;
  if (document.fullscreenEnabled) {
    $("full").hidden=false;
    $("full").onclick=async()=>{
      if(document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    };
    document.addEventListener("fullscreenchange",()=>$("full").setAttribute("aria-label",document.fullscreenElement?"Exit full screen":"Full screen"));
  }
  canvas.addEventListener("webglcontextlost",fallback);
  canvas.onpointerdown=e=>{
    if (dragging || !view || !$("fallback").hidden) return;
    dragging={id:e.pointerId,x:e.clientX,y:e.clientY};
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(dragging?.id!==e.pointerId) return;
    const scale=2.25/Math.max(390,Math.min(canvas.clientWidth,canvas.clientHeight));
    view.yaw+=(e.clientX-dragging.x)*scale;
    view.pitch=clamp(view.pitch+(e.clientY-dragging.y)*scale);
    dragging.x=e.clientX;
    dragging.y=e.clientY;
    schedule();
  };
  canvas.onlostpointercapture=()=>{dragging=null;};
  for (const button of pad.children) {
    const code=button.dataset.key;
    button.onpointerdown=e=>{
      button.setPointerCapture(e.pointerId);
      keys.add(code);
      schedule();
    };
    button.onlostpointercapture=()=>keys.delete(code);
    button.onclick=e=>{
      if(e.detail===0 || !keys.has(code)) {
        move(model,view,Number(code==="KeyW")-Number(code==="KeyS"),Number(code==="KeyD")-Number(code==="KeyA"),.05);
        schedule();
      }
    };
    button.oncontextmenu=e=>e.preventDefault();
  }
  addEventListener("keydown",e=>{
    if(!$("fallback").hidden || e.target.tagName==="SELECT" || e.metaKey || e.ctrlKey || e.altKey) return;
    if(!["KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.code)) return;
    e.preventDefault();
    keys.add(e.code);
    schedule();
  });
  addEventListener("keyup",e=>keys.delete(e.code));
  addEventListener("blur",()=>keys.clear());
}
export async function start() {
  if(!home?.rooms?.length) {
    document.querySelector("header").removeAttribute("inert");
    $("title").textContent="Sample home unavailable";
    $("status").hidden=true;
    $("fallback").hidden=false;
    $("fallbackTitle").textContent="This demo home is unavailable.";
    $("fallbackMessage").textContent="Choose a property to start a new walkthrough.";
    $("retry").textContent="Browse homes";
    document.querySelector("footer").hidden=true;
    return;
  }
  $("title").textContent=home.title;
  $("market").textContent=home.location+" · Demo home";
  for (const room of home.rooms) $("room").add(new Option(room.label,room.id));
  try {
    const {createRenderer}=await import("./scene.js?v=twilight2");
    engine=createRenderer(canvas,schedule);
  } catch { engine=null; }
  select(Math.max(0,home.rooms.findIndex(r=>r.id===params.get("room"))));
  controls();
  if($("fallback").hidden) {
    canvas.removeAttribute("inert");
    document.querySelector(".top").hidden=$("hint").hidden=false;
  }
  for(const element of document.querySelectorAll("header,footer")) element.removeAttribute("inert");
  $("loading").textContent="Preparing your room…";
  $("backup").hidden=$("resume").hidden=true;
}
