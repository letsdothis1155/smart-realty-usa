import * as T from "./three/three.module.min.js";

// Flatten the perimeter like a sewn seam, leaving a plump centre and pinched corners.
export function cushion(width,height,depth) {
  const mesh=new T.BoxGeometry(2,2,2,24,18,4);
  const pos=mesh.attributes.position;
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const edge=Math.max(Math.abs(x),Math.abs(y));
    const fullness=Math.sqrt((1-x*x)*(1-y*y));
    const crease=.06*Math.sin(13*x+5*y)*edge**4;
    pos.setXYZ(i,
      width*.5*x*(1-.06*y*y),
      height*.5*(y*(1-.06*x*x)+.035*x*x),
      depth*.5*z*(.13+.92*fullness+crease));
  }
  mesh.computeVertexNormals();
  return mesh;
}

// A continuous sheet rolls over the mattress edges. The throw follows the
// same folds in room coordinates so the two layers stay together on every bed.
export function bedding({w,d,z,detail}) {
  const runner=detail==="runner";
  const mesh=new T.PlaneGeometry(2,2,84,runner?18:66);
  const pos=mesh.attributes.position;
  const edge=.78;
  for(let i=0;i<pos.count;i++) {
    const u=pos.getX(i),v=-pos.getY(i);
    const side=Math.max(0,(Math.abs(u)-edge)/(1-edge));
    const end=runner?0:Math.max(0,(v-edge)/(1-edge));
    const roll=t=>Math.sin(t*Math.PI/2);
    const x=Math.min(1,Math.abs(u)/edge)*(w*.5-3);
    const along=runner?v*d/2:Math.min(d-5,(v+1)*(d-5)/(1+edge))-d/2;
    const folds=Math.sin(.21*x+.08*(along+z))+Math.sin(.11*x-.16*(along+z))*.55;
    const hem=runner?0:3.8*Math.exp(-(((v+.88)*14)**2));
    const drop=Math.max(side**1.5*(runner?39:33),end**1.5*32);
    pos.setXYZ(i,Math.sign(u)*(x+(7+folds)*roll(side)),
      folds*(.56+side)+hem-drop,along+(10+folds)*roll(end));
  }
  mesh.computeVertexNormals();
  return mesh;
}

// Taper and curl each blade around its midrib, rooted at the planter stem.
export function blade(length,width,tilt) {
  const mesh=new T.PlaneGeometry(2,1,6,16);
  const pos=mesh.attributes.position;
  for(let i=0;i<pos.count;i++) {
    const u=pos.getX(i),t=pos.getY(i)+.5;
    const spread=Math.sin(t*Math.PI)**.8;
    pos.setXYZ(i,u*width*.5*spread,
      length*t*(tilt+.78-.86*t)-Math.abs(u)*spread*width*.25,
      length*t*(1.08-tilt*.53));
  }
  mesh.computeVertexNormals();
  return mesh;
}

// A folded throw runs across the seat, rolls over its leading edge and
// hangs free of the sofa base. Crosswise pleats continue around the bend.
export function sofaThrow(span) {
  const mesh=new T.PlaneGeometry(2,2,44,52);
  const pos=mesh.attributes.position;
  for(let i=0;i<pos.count;i++) {
    const u=pos.getX(i);
    const t=(1-pos.getY(i))*.5;
    const angle=Math.max(0,Math.min(1,(t-.49)/.15))*Math.PI/2;
    const fold=1.3+Math.sin(u*11+t*2)*.99+Math.sin(u*22-t)*.52;
    const x=u*span*.5+2*Math.sin(t*5);
    const y=45.4-6*(1-Math.cos(angle))+fold*Math.cos(angle)-
      Math.max(0,t-.64)*(88+6*Math.sin(u*3));
    const z=4+Math.min(t,.49)*66+(8+fold)*Math.sin(angle);
    pos.setXYZ(i,x,y,z);
  }
  mesh.computeVertexNormals();
  return mesh;
}
