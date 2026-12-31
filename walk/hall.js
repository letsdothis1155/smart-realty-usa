import * as T from "./three/three.module.min.js";

// The hall stays fixed in the floor plan. Keep the detailed room at the
// renderer origin and move the hall into that room's coordinate system.
export function buildHall(plan,index,{oak:floorMap,pattern,wallArt,materials}) {
  const hall=new T.Group();
  const active=plan.doors[index];
  const {lane,wall,end}=plan;
  hall.position.set(active.edge+wall+lane,0,active.z-active.dir*active.center);
  hall.rotation.y=active.dir<0?Math.PI:0;
  const boxes=[],signs=[],surfaces=[];
  function surface(x,y,z,w,h,rotation,map,tile,color="#ffffff") {
    const geo=new T.PlaneGeometry(w,h);
    if(tile) {
      const uv=geo.attributes.uv;
      for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*w/tile,uv.getY(i)*h/tile);
    }
    const mat=new T.MeshBasicMaterial({map,color,toneMapped:false,transparent:true});
    const panel=new T.Mesh(geo,mat);
    panel.position.set(x,y,z);
    if(rotation===0) panel.rotation.x=-Math.PI/2;
    else panel.rotation.y=rotation;
    materials.set(geo,mat);
    hall.add(panel);
    surfaces.push(panel);
  }
  function box(x,y,z,w,h,d,color) {
    if(w>0 && h>0 && d>0) boxes.push({x,y:y+h/2,z,w,h,d,color});
  }
  function plaque(x,z,dir,label) {
    const canvas=document.createElement("canvas");
    canvas.width=512;
    canvas.height=96;
    const ctx=canvas.getContext("2d");
    ctx.fillStyle="#0a2028";
    ctx.fillRect(0,0,512,96);
    ctx.strokeStyle="#6bdec6";
    ctx.lineWidth=4;
    ctx.strokeRect(3,3,506,90);
    ctx.fillStyle="#ebfffa";
    ctx.font="600 44px system-ui";
    ctx.textAlign="center";
    ctx.textBaseline="middle";
    ctx.fillText(label,256,46,470);
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;
    const sign=new T.Mesh(new T.PlaneGeometry(101,19),new T.MeshBasicMaterial({map,toneMapped:false}));
    sign.position.set(x,231,z);
    sign.rotation.y=dir*Math.PI/2;
    hall.add(sign);
    signs.push(sign);
  }
  const wallColor="#e1d8c9",oak="#8f6041",trim="#4b352b";
  box(0,-6,end/2,2*lane,6,end,"#ba9067");
  box(0,0,end/2,105,.5,end,"#375058");
  box(0,260,end/2,2*lane,8,end,"#f4eadb");
  surface(0,.12,end/2,2*lane,end,0,floorMap,285,"#f1d5bd");
  surface(0,.56,end/2,104,end,0,pattern,48,"#465e62");
  for(let z=96;z<end-70;z+=225) {
    box(0,257,z,29,3,29,trim);
    box(0,256,z,24,1,24,"#fff5d8");
    box(0,252,z+66,lane*2,8,7,oak);
  }
  for(const sign of [-1,1]) {
    box(sign*46,.5,end/2,1.7,.1,end,"#dfc198");
    box(sign*(lane-10),258,end/2,4,2,end,"#fff0bd");
    const z=sign===1?end+4:-4;
    box(0,0,z,2*lane,260,8,wallColor);
    for(let i=-9;i<=9;i++) box(i*6,8,z-sign*6,4,248,4,oak);
    box(0,96,z-sign*9,78,89,3,trim);
    box(0,100,z-sign*11,70,81,2,"#769995");
    box(0,100,z-sign*13,70,26,2,"#21434b");
  }
  // Use the catalog geometry behind every opening, batched into one draw
  // call. The full materials and fixtures appear as the viewer crosses in.
  function preview(door) {
    const {model:m,dir,center,z}=door;
    const {width:w,depth:d,height:h}=m;
    const x=-dir*(lane+wall+w/2),base=center-dir*z;
    box(x,-5,base,w,5,d,m.floor);
    if(!m.wet) surface(x,.08,base,w,d,0,floorMap,290,m.windows?"#ffe9cf":m.floor);
    box(x,h,base,w,4,d,m.paint);
    box(x-dir*(w/2+3),0,base,6,h,d,m.paint);
    for(const side of [-1,1]) box(x,0,base+side*(d/2+3),w,h,6,m.paint);
    if(m.windows) {
      const sill=m.wet?158:35;
      box(x-dir*(w/2-2),sill,base,5,h-sill-28,d*.57,"#b6d4e6");
      surface(x-dir*(w/2-4.6),(sill+h-28)/2,base,d*.57,h-sill-28,dir*Math.PI/2,wallArt);
      for(const f of [-1,-.33,.33,1]) box(x-dir*(w/2-5),sill,base+f*d*.285,2,h-sill-28,4,trim);
    }
    for(const p of m.pieces) {
      box(x+dir*p.x,p.y,base+dir*p.z,p.w,p.h,p.d,p.color);
      if(p.detail==="woven") surface(x+dir*p.x,p.y+p.h+.08,base+dir*p.z,p.w,p.d,0,pattern,54,p.color);
    }
  }
  for(const dir of [-1,1]) {
    const x=-dir*lane;
    function panel(a,b) {
      const z=(a+b)/2;
      box(x-dir*wall/2,0,z,wall,260,b-a,wallColor);
      box(x+dir,0,z,2,12,b-a,trim);
      box(x+dir,250,z,2,10,b-a,oak);
      if(b-a>275) {
        for(const side of [-1,1]) {
          const spot=z+side*(b-a)*.235;
          box(x+dir*2,101,spot,4,75,90,trim);
          box(x+dir*4,105,spot,2,67,82,"#f0e5d5");
          surface(x+dir*5.4,138,spot,68,46,dir*Math.PI/2,wallArt);
        }
      }
      if(b-a>140) {
        box(x+dir*2,108,z,5,65,12,trim);
        box(x+dir*5,112,z,3,57,6,"#ffe4ac");
      }
    }
    let cursor=0;
    for(const door of plan.doors.filter(d=>d.dir===dir)) {
      const {center:c,span}=door;
      panel(cursor,c-span/2);
      cursor=c+span/2;
      if(door!==active) preview(door);
      box(x-dir*wall/2,-4,c,wall,4,span,oak);
      box(x-dir*wall/2,214,c,wall,46,span,wallColor);
      for(const side of [-1,1]) {
        const z=c+side*(span/2+3);
        box(x-dir*wall/2,0,z,wall+6,216,6,trim);
        box(x-dir*wall/2,0,z-side*3,wall+7,214,1.5,"#8af3da");
      }
      box(x-dir*wall/2,214,c,wall+6,6,span+12,trim);
      box(x-dir*wall/2,0,c,wall,.8,span,"#8af3da");
      plaque(x+dir*4,c,dir,door.model.label);
      if(door===active) plaque(x-dir*(wall+4),c,-dir,"Hallway");
    }
    panel(cursor,end);
  }
  // Soft gradients on long runs keep the hall readable without many lights.
  const geo=new T.BoxGeometry();
  const {position,normal}=geo.attributes,colors=[];
  for(let i=0;i<position.count;i++) {
    const value=normal.getY()>0 ? .99 : normal.getY()<0 ? .68 :
      (.75+position.getY(i)*.34)*(normal.getX(i)?1:.83);
    colors.push(value,value,value);
  }
  geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  const material=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const mesh=new T.InstancedMesh(geo,material,boxes.length);
  const matrix=new T.Matrix4();
  boxes.forEach(({x,y,z,w,h,d,color},i)=>{
    mesh.setMatrixAt(i,matrix.makeScale(w,h,d).setPosition(x,y,z));
    mesh.setColorAt(i,new T.Color(color));
  });
  hall.add(mesh);
  return {
    group:hall,
    setEvening(enabled) {
      material.color.set(enabled?"#d1af96":"#ffffff");
      for(const panel of surfaces) panel.material.opacity=enabled ? .62 : 1;
    },
    dispose() {
      mesh.dispose();
      geo.dispose();
      material.dispose();
      for(const panel of surfaces) panel.geometry.dispose();
      for(const sign of signs) {
        sign.geometry.dispose();
        sign.material.map.dispose();
        sign.material.dispose();
      }
    }
  };
}
