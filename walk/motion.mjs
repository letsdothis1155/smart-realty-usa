// All positions use the same floor-centred centimetres as room-model.js.
export function canStand(model, x, z, radius = 14) {
  if (Math.abs(x)+radius > model.width/2 || Math.abs(z)+radius > model.depth/2) return false;
  return !model.pieces.some(p => p.y+p.h>4 && p.y<180 &&
    Math.abs(x-p.x)<p.w/2+radius && Math.abs(z-p.z)<p.d/2+radius);
}

export function startingView(model) {
  const {width,depth,wet} = model;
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
