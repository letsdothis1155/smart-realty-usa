// All positions use the same floor-centred centimetres as room-model.js.
export function canStand(model, x, z, radius = 14) {
  if (Math.abs(x)+radius > model.width/2 || Math.abs(z)+radius > model.depth/2) return false;
  return !model.pieces.some(p => p.y+p.h>4 && p.y<180 &&
    Math.abs(x-p.x)<p.w/2+radius && Math.abs(z-p.z)<p.d/2+radius);
}

export function startingView(model) {
  const {width,depth,wet} = model;
  // Match the angle and height of the listing photo without spawning
  // inside furniture. Distances are in centimetres from the back wall.
  const s=model.style;
  if(s?.reference) {
    const rear=-depth/2, front=depth/2;
    const views=[];
    function frame(x,z,tx,tz,eye=128,pitch=-.14,fov=49) {
      views.push({x,z,yaw:Math.atan2(x-tx,z-tz),pitch,eye,fov,radius:14});
    }
    if(wet) frame(width*.4,0,-width*.39,0,134,-.14,58);
    else if(s.bed) {
      if(s.bench) frame(98,rear+Math.min(424,depth-20),0,rear+94,133,-.22,48);
      else frame(-width*.355,rear+Math.min(depth-20,352),5,rear+92,113,-.105,50);
    } else if(s.lower) {
      const x=s.oakTower ? 0 : s.globe ? -width*.31 : s.microwave ? -width*.23 : 0;
      frame(x,front-17,0,rear+68,s.oakTower?124:146,s.oakTower?-.015:-.073,s.oakTower?61:49);
      frame(width*.32,front-22,0,rear+85,145,-.12,51);
    } else if(s.sideSofa || s.feature==="hearth") {
      frame(s.prints ? -34 : 0,Math.min(250,front-20),0,-55,117,-.095,56);
    } else if(s.feature?.includes("dining")) {
      frame(width*.235,front-20,0,0,126,-.16,58);
    } else {
      const offset=s.woodCeiling ? -.21 : s.feature==="landscape" ? -.23 : s.feature==="plants" ? .22 : 0;
      const distance=s.compact || s.feature==="tufted" ? 314 : s.woodCeiling ? 421 : 417;
      frame(width*offset,rear+Math.min(depth-20,distance),0,rear+87,115,-.11,50);
      frame(0,front-20,0,rear+88,119,-.13,46);
    }
    for(const view of views) {
      const {x,z,yaw}=view;
      if(canStand(model,x,z) && (canStand(model,x-24*Math.sin(yaw),z-24*Math.cos(yaw)) ||
        canStand(model,x+24,z) || canStand(model,x-24,z))) return view;
    }
  }
  // Prefer a diagonal view with some walking space in front of the camera.
  for (const radius of [14,10,7]) {
    let best;
    for (let z=depth/2-radius-4; z>-depth/2+radius; z-=8) {
      for (let x=-width/2+radius+4; x<width/2-radius; x+=8) {
        if (!canStand(model,x,z,radius)) continue;
        const targetZ = -depth*.24;
        const yaw = Math.atan2(x,z-targetZ);
        const clear = canStand(model,x-Math.sin(yaw)*28,z-Math.cos(yaw)*28,radius);
        const score = z-Math.abs(x-width*.32)*.43+(clear?42:0);
        if (!best || best.score<score) best = {x,z,yaw,radius,score,
          pitch:wet?-.35:-.205, eye:wet?147:154};
      }
      if (best && z+42 < best.score) break;
    }
    if (best) return best;
  }
  throw new Error("This layout has no open viewpoint.");
}

export function move(model, view, forward, right, seconds) {
  const speed = Math.min(.06,seconds)*145/Math.max(1,Math.hypot(forward,right));
  const cos = Math.cos(view.yaw), sin = Math.sin(view.yaw);
  const x = view.x+(right*cos-forward*sin)*speed;
  const z = view.z-(right*sin+forward*cos)*speed;
  if (canStand(model,x,view.z,view.radius)) view.x=x;
  if (canStand(model,view.x,z,view.radius)) view.z=z;
}

// Each room opens through its +X wall. Opposite rooms rotate 180° so both
// doors in a pair share the same centre line across the hall.
export function floorPlan(models) {
  const lane=102, wall=8;
  const doors=models.map((model,i)=>{
    const edge=model.width/2;
    const approach=model.pieces.filter(p=>p.y+p.h>4 && p.y<215 && p.x+p.w/2>edge-64);
    let best;
    for(let z=Math.ceil(-model.depth/2+40);z<=model.depth/2-40;z++) {
      let half=Math.min(54,model.depth/2-Math.abs(z)-6);
      for(const p of approach) half=Math.min(half,Math.abs(z-p.z)-p.d/2-2);
      const score=half-Math.abs(z-model.depth*.13)*.08;
      if(!best || score>best.score) best={z,half,score};
    }
    const {z,half}=best;
    return {model,edge,z,span:2*half,dir:i%2?-1:1,center:0};
  });
  let end=0;
  for(let i=0;i<doors.length;i+=2) {
    const pair=doors.slice(i,i+2);
    const extent=sign=>Math.max(...pair.map(d=>d.model.depth/2+sign*d.dir*d.z));
    const center=end+extent(1)+16;
    for(const d of pair) d.center=center;
    end=center+extent(-1)+16;
  }
  return {doors,lane,wall,end};
}

export function toHall(plan,index,point) {
  const d=plan.doors[index];
  return {x:d.dir*(point.x-d.edge-plan.wall-plan.lane),z:d.center+d.dir*(point.z-d.z)};
}

export function fromHall(plan,index,point) {
  const d=plan.doors[index];
  return {x:d.edge+plan.wall+plan.lane+d.dir*point.x,z:d.z+d.dir*(point.z-d.center)};
}

// Test the corridor and the full depth of each jamb before changing rooms.
// Coordinates remain local to the last room until the inner sill is crossed.
export function passage(plan,index,point,radius=14) {
  const d=plan.doors[index];
  if(point.x<=d.edge-radius) return canStand(d.model,point.x,point.z,radius)?index:-1;
  const global=toHall(plan,index,point);
  if(global.z<radius || global.z>plan.end-radius) return -1;
  if(Math.abs(global.x)<=plan.lane-radius) return index;
  const next=plan.doors.findIndex(door=>door.dir*global.x<0 &&
    Math.abs(global.z-door.center)<=door.span/2-radius);
  if(next<0) return -1;
  if(Math.abs(global.x)<=plan.lane+plan.wall) return index;
  const local=fromHall(plan,next,global);
  const target=plan.doors[next];
  return canStand(target.model,Math.min(local.x,target.edge-radius),local.z,radius)?next:-1;
}

export function walk(plan,index,view,forward,right,seconds) {
  const speed=Math.min(.06,seconds)*145/Math.max(1,Math.hypot(forward,right));
  const cos=Math.cos(view.yaw),sin=Math.sin(view.yaw);
  const x=view.x+(right*cos-forward*sin)*speed;
  const z=view.z-(right*sin+forward*cos)*speed;
  if(passage(plan,index,{x:view.x,z},view.radius)>=0) view.z=z;
  const next=passage(plan,index,{x,z:view.z},view.radius);
  if(next<0) return index;
  view.x=x;
  if(next!==index) {
    Object.assign(view,fromHall(plan,next,toHall(plan,index,view)));
    if(plan.doors[index].dir!==plan.doors[next].dir) view.yaw+=Math.PI;
  }
  return next;
}

// Find a route around the furniture on a small grid, then remove intermediate
// steps only when the whole straight segment clears every obstacle.
function approachDoor(model,start,goal) {
  const valid=p=>canStand(model,p.x,p.z,start.radius);
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  function clear(a,b) {
    // Intersect the entire segment with each expanded footprint. Sampling
    // misses corners on diagonal approaches at some walking speeds.
    if(!valid(b)) return false;
    return !model.pieces.some(p=>{
      if(p.y+p.h<=4 || p.y>=180) return false;
      let enter=0,exit=1;
      for(const axis of ["x","z"]) {
        const margin=(axis==="x"?p.w:p.d)/2+start.radius+.01;
        const delta=b[axis]-a[axis], offset=p[axis]-a[axis];
        if(!delta) {
          if(Math.abs(offset)>=margin) return false;
          continue;
        }
        const t0=(offset-margin)/delta,t1=(offset+margin)/delta;
        enter=Math.max(enter,Math.min(t0,t1));
        exit=Math.min(exit,Math.max(t0,t1));
        if(exit<=enter) return false;
      }
      return true;
    });
  }
  if(clear(start,goal)) return [goal];
  const queue=[start],seen=new Set();
  for(let n=0;n<queue.length;n++) {
    let p=queue[n];
    if(dist(p,goal)<18 && clear(p,goal)) {
      const path=[goal];
      while(p.prev) {
        if(!clear(p.prev,path[0])) path.unshift(p);
        p=p.prev;
      }
      return path;
    }
    for(const [dx,dz] of [[8,0],[0,8],[-8,0],[0,-8]]) {
      const q={x:p.x+dx,z:p.z+dz,prev:p};
      const k=Math.round(q.x)+","+Math.round(q.z);
      if(!seen.has(k) && valid(q)) { seen.add(k);queue.push(q); }
    }
  }
  return null;
}

export function routeTo(plan,index,start,destination) {
  const d=plan.doors[index],target=plan.doors[destination];
  const points=[];
  if(start.x<=d.edge-start.radius) {
    const approach=approachDoor(d.model,start,{x:d.edge-24,z:d.z});
    if(!approach) return null;
    for(const p of approach) points.push(toHall(plan,index,p));
  }
  const current=points.at(-1) || toHall(plan,index,start);
  if(Math.abs(current.z-target.center)>1) {
    points.push({x:0,z:current.z},{x:0,z:target.center});
  }
  points.push(toHall(plan,destination,{x:target.edge-46,z:target.z}));
  return points;
}

// Drive the guide in hall coordinates so the camera keeps its heading when
// its local axes flip. The same wall checks apply to manual and guided steps.
export function advance(plan,index,view,route,seconds) {
  const goal=route[0];
  const door=plan.doors[index];
  const here=toHall(plan,index,view);
  const dx=goal.x-here.x,dz=goal.z-here.z;
  const distance=Math.hypot(dx,dz);
  // At the end of a guided walk, turn toward the furnished end of the room.
  // Manual walking retains the visitor's heading.
  const arriving=distance<.1 && route.length===1;
  if(distance<.1 && !arriving) { route.shift(); return index; }
  const heading=arriving ? Math.atan2(view.x,view.z+door.model.depth*.35)
    : Math.atan2(-door.dir*dx,-door.dir*dz);
  const delta=heading-view.yaw;
  const turn=Math.atan2(Math.sin(delta),Math.cos(delta));
  const dt=Math.min(.06,seconds);
  view.yaw+=Math.sign(turn)*Math.min(Math.abs(turn),dt*4.5);
  const pitch=arriving ? (door.model.wet ? -.32 : -.21) : -.115;
  view.pitch+=(pitch-view.pitch)*Math.min(1,dt*6);
  if(arriving) {
    if(Math.abs(turn)<.02 && Math.abs(pitch-view.pitch)<.01) route.shift();
    return index;
  }
  if(Math.abs(turn)>.38) return index;
  const f=Math.min(1,dt*195/distance);
  const local=fromHall(plan,index,{x:here.x+dx*f,z:here.z+dz*f});
  const next=passage(plan,index,local,view.radius);
  if(next<0) { route.length=0; return index; }
  if(f===1 && route.length>1) route.shift();
  Object.assign(view,fromHall(plan,next,toHall(plan,index,local)));
  if(door.dir!==plan.doors[next].dir) view.yaw+=Math.PI;
  return next;
}
