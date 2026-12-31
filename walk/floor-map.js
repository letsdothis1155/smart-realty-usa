import {toHall} from "./motion.mjs?v=map1";

// Project both rooms and visitors from the hallway's coordinate system.
// Keep the aisle and small rooms legible on a phone. This is a diagram.
export function mapLayout(plan) {
  const sx=132/Math.max(...plan.doors.map(d=>d.model.width));
  const sy=Math.max(.185,sx);
  const edge=plan.lane+plan.wall;
  const height=plan.end*sy+24;
  function project({x,z}) {
    const distance=Math.abs(x);
    const offset=distance<=edge ? 18*distance/edge : 18+(distance-edge)*sx;
    return {x:160+Math.sign(x)*offset,y:12+z*sy};
  }
  const rooms=plan.doors.map(({model,dir,center,z,span})=>{
    const w=model.width*sx,h=model.depth*sy;
    const x=dir===1?142-w:178;
    const y=12+(center-dir*z-model.depth/2)*sy;
    return {x,y,w,h,door:12+center*sy,gap:span*sy};
  });
  function position(index,view) {
    const dir=plan.doors[index].dir;
    const angle=Math.atan2(-dir*Math.sin(view.yaw),dir*Math.cos(view.yaw))*180/Math.PI;
    return {...project(toHall(plan,index,view)),angle};
  }
  return {project,position,rooms,height,sx,sy};
}

export function createMap(plan,choose) {
  const el=id=>document.getElementById(id);
  const dock=el("mapDock"),toggle=el("mapToggle"),panel=el("floorMap");
  const scroll=el("mapScroll"),board=el("mapPlan"),card=el("referenceCard");
  const ref=el("referenceToggle");
  const layout=mapLayout(plan);
  const {rooms,height,sx,sy}=layout;
  board.style.aspectRatio="320/"+height;
  function svg(parent,name,attrs) {
    const item=document.createElementNS("http://www.w3.org/2000/svg",name);
    for(const [key,v] of Object.entries(attrs)) item.setAttribute(key,v);
    parent.append(item);
    return item;
  }
  const drawing=svg(board,"svg",{viewBox:"0 0 320 "+height,"aria-hidden":true});
  svg(drawing,"rect",{x:142,y:12,width:36,height:height-24,fill:"#20394a",stroke:"#698190"});
  svg(drawing,"path",{d:"M160 19 V"+(height-19),stroke:"#698190","stroke-dasharray":"3 5"});
  const buttons=rooms.map(({x,y,w,h,door,gap},i)=>{
    const {model,dir}=plan.doors[i];
    const group=svg(drawing,"g",{class:"mapRoom"});
    svg(group,"rect",{x,y,width:w,height:h,rx:2});
    for(const p of model.pieces) {
      if(p.w<16 || p.d<16 || p.y>=110 || p.detail==="woven") continue;
      svg(group,"rect",{x:x+w/2+(p.x*dir-p.w/2)*sx,y:y+h/2+(p.z*dir-p.d/2)*sy,
        width:p.w*sx,height:p.d*sy,rx:1.2,fill:"#93aec2","fill-opacity":.21});
    }
    svg(group,"rect",{x:(dir===1?142:178)-2,y:door-gap/2,width:4,height:gap,fill:"#20394a"});
    const button=document.createElement("button");
    button.type="button";
    button.className="roomTarget";
    const text=document.createElement("span");
    text.textContent=model.label;
    button.append(text);
    button.setAttribute("aria-label","Map · Walk to "+model.label);
    button.style.left=dir===1?"2%":"56%";
    button.style.top=y/height*100+"%";
    button.style.height=h/height*100+"%";
    button.onclick=()=>{ choose(i); center(); };
    board.append(button);
    return {button,group};
  });
  const overlay=svg(board,"svg",{viewBox:"0 0 320 "+height,"aria-hidden":true,class:"mapOverlay"});
  const path=svg(overlay,"polyline",{id:"mapRoute",stroke:"#ffd080","stroke-width":3,
    "stroke-dasharray":"5 4","stroke-linecap":"round",fill:"none"});
  const pointer=svg(overlay,"g",{id:"mapMarker"});
  svg(pointer,"circle",{r:11,fill:"#73ffe0","fill-opacity":.3});
  svg(pointer,"path",{d:"M0 -10 L7 8 L0 5 L-7 8 Z",fill:"#71ffdd",stroke:"#062337","stroke-width":1.6});
  let last,previousKey,source;
  new ResizeObserver(center).observe(scroll);
  function center() {
    if(!last || panel.hidden) return;
    scroll.scrollTop=board.offsetHeight*last.y/height-scroll.clientHeight/2;
  }
  function showMap(open) {
    showPhoto(false);
    panel.hidden=!open;
    toggle.setAttribute("aria-expanded",String(open));
    if(open) {
      render();
      center();
    }
  }
  function showPhoto(open) {
    card.hidden=!open;
    ref.setAttribute("aria-expanded",String(open));
    if(open) {
      panel.hidden=true;
      toggle.setAttribute("aria-expanded","false");
      el("referenceImage").src="/"+source;
    }
  }
  toggle.onclick=()=>showMap(panel.hidden);
  ref.onclick=()=>showPhoto(card.hidden);
  el("mapClose").onclick=()=>{showMap(false);toggle.focus();};
  el("mapLocate").onclick=center;
  el("mapStop").onclick=()=>choose(null);
  function render() {
    if(!state || panel.hidden || dock.hidden) return;
    const {index,view,route,goal}=state;
    const here=layout.position(index,view);
    const hall=view.x>plan.doors[index].edge;
    const active=hall?-1:index;
    const target=route?goal:-1;
    const key=active+"/"+target;
    if(key!==previousKey) {
      const label=hall?"Hallway":plan.doors[index].model.label;
      el("mapHere").textContent=label;
      el("mapNote").textContent=route?"To "+plan.doors[goal].model.label:"Tap a room to walk there";
      el("mapStop").hidden=!route;
      panel.classList.toggle("following",Boolean(route));
      buttons.forEach(({button,group},i)=>{
        group.classList.toggle("here",i===active);
        group.classList.toggle("target",i===target);
        button.classList.toggle("target",i===target);
        if(i===active) button.setAttribute("aria-current","location");
        else button.removeAttribute("aria-current");
      });
      previousKey=key;
    }
    pointer.setAttribute("transform","translate("+here.x+" "+here.y+") rotate("+here.angle+")");
    path.setAttribute("points",route?[here,...route.map(layout.project)].map(p=>p.x+","+p.y).join(" "):"");
    if(!last || last.y!==here.y) {
      const y=here.y/height*board.offsetHeight-scroll.scrollTop;
      last=here;
      if(y<18 || y>scroll.clientHeight-18) center();
    }
  }
  let state;
  return {
    update(index,view,route,goal) {
      state={index,view,route,goal};
      render();
    },
    setRoom(room,hidden,inside) {
      dock.hidden=hidden;
      ref.hidden=!inside || !room.photo;
      if(ref.hidden || source!==room.photo) showPhoto(false);
      source=room.photo;
      if(source) {
        el("referenceImage").alt=room.label+" listing photo";
        el("referenceLabel").textContent=room.label;
      }
      if(!hidden) last=null;
    },
    key(event) {
      if(dock.hidden) return false;
      if(event.key==="Escape" && (!panel.hidden || !card.hidden)) {
        const focus=panel.hidden?ref:toggle;
        showMap(false);
        focus.focus();
        return true;
      }
      if(event.code==="KeyM" && !event.repeat) {
        showMap(panel.hidden);
        return true;
      }
      return false;
    }
  };
}
