import { buildHall } from "./hall.js?v=doors1";
import { bedding, blade, cushion } from "./fabrics.js?v=twilight1";
import { lightingFor } from "./lighting.mjs?v=twilight1";
import * as T from "./three/three.module.min.js";
import { RoundedBoxGeometry } from "./three/RoundedBoxGeometry.js";

// Centimetres throughout. Only the active room owns geometry and materials.
export function createRenderer(canvas, redraw) {
  const renderer = new T.WebGLRenderer({canvas,antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.06;
  const camera=new T.PerspectiveCamera(69,1,2,9000);
  const loader=new T.TextureLoader();
  const textures=new Map();
  let scene, photo, room, materials, geometries, lights, hall, door;
  let evening=false;
  let pending=[];
  const skyColor=new T.Color();
  // Unloaded maps sample as black. Show the base materials until their images
  // arrive, tracking only meshes from the current room during navigation.
  function prepareMaps() {
    pending=[];
    for(const mat of materials.values()) {
      for(const key of ["map","normalMap"]) {
        const map=mat[key];
        if(!map || map.image) continue;
        pending.push({mat,key,map,color:mat.color.clone()});
        mat[key]=null;
        if(map===oak) mat.color.multiply(new T.Color("#bd9571"));
        if(map===wallArt) mat.color.set("#8c9da8");
      }
    }
  }
  function updateMaps() {
    if(pending.length) pending=pending.filter(({mat,key,map,color})=>{
      if(!map.image) return true;
      mat[key]=map;
      if(key==="map") mat.color.copy(color);
      mat.needsUpdate=true;
      return false;
    });
    scene.environment=daylight.image ? daylight : null;
    skyColor.set(evening ? "#354564" : "#c4d9ed");
    scene.background=photo?.image ? photo : scene.environment || skyColor;
  }
  function texture(path, color=true) {
    if (!textures.has(path)) {
      const map=loader.load(path.split("?")[0],redraw);
      if (color) map.colorSpace=T.SRGBColorSpace;
      map.wrapS=map.wrapT=T.RepeatWrapping;
      map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
      textures.set(path,map);
    }
    return textures.get(path);
  }
  const daylight=texture("./panoramas/kiara_1_dawn.jpg");
  daylight.mapping=T.EquirectangularReflectionMapping;
  const wallArt=texture("./panoramas/kiara_1_dawn.jpg?art");
  wallArt.repeat.set(.4,.35);
  wallArt.offset.set(.05,.36);
  const oak=texture("./materials/oak.jpg");
  const oakNormal=texture("./materials/oak-normal.jpg",false);
  const weave=texture("./materials/weave-normal.jpg",false);
  const plaster=texture("./materials/plaster-normal.jpg",false);
  weave.repeat.set(2,2);
  plaster.repeat.set(2,2);
  const shade=document.createElement("canvas");
  shade.width=shade.height=128;
  const brush=shade.getContext("2d");
  const penumbra=brush.createRadialGradient(64,64,0,64,64,64);
  penumbra.addColorStop(0,"#000a");
  penumbra.addColorStop(.48,"#0006");
  penumbra.addColorStop(1,"#0000");
  brush.fillStyle=penumbra;
  brush.fillRect(0,0,128,128);
  const fade=new T.CanvasTexture(shade);

  // One seamless woven motif shared by every rug. Tile it in centimetres.
  const clothTile=document.createElement("canvas");
  clothTile.width=clothTile.height=256;
  const weaveBrush=clothTile.getContext("2d");
  weaveBrush.fillStyle="#faf8f4";
  weaveBrush.fillRect(0,0,256,256);
  weaveBrush.translate(128,128);
  weaveBrush.rotate(Math.PI/4);
  for(const side of [48,116,136,175]) {
    weaveBrush.strokeStyle=side===136?"#b3a99d":"#d1c9c0";
    weaveBrush.lineWidth=side===136?9:4;
    weaveBrush.strokeRect(-side/2,-side/2,side,side);
  }
  weaveBrush.resetTransform();
  weaveBrush.fillStyle="#6c584824";
  for(let i=0;i<256;i+=4) weaveBrush.fillRect(0,i,256,1);
  const pattern=new T.CanvasTexture(clothTile);
  pattern.wrapS=pattern.wrapT=T.RepeatWrapping;
  pattern.colorSpace=T.SRGBColorSpace;
  pattern.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());

  function resize() {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    camera.fov=Math.max(56,Math.min(88,76-(camera.aspect-1)*15));
    camera.updateProjectionMatrix();
    redraw();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();
  function finish(color,kind="matte") {
    const key=kind+color;
    if (!materials.has(key)) {
      const properties={color,roughness:.7,envMapIntensity:.36};
      if (kind==="oak") Object.assign(properties,{map:oak,normalMap:oakNormal,roughness:.48});
      if (kind==="stone") Object.assign(properties,{map:texture("./materials/marble.jpg"),
        normalMap:texture("./materials/marble-normal.jpg",false),roughness:.26});
      if (kind==="wall") Object.assign(properties,{normalMap:plaster,normalScale:new T.Vector2(.12,.12),roughness:.96});
      if (kind==="cloth") Object.assign(properties,{normalMap:weave,normalScale:new T.Vector2(.21,.21),roughness:.94});
      if (kind==="rug") Object.assign(properties,{map:pattern,normalMap:weave,normalScale:new T.Vector2(.32,.32),roughness:1});
      if (kind==="metal") Object.assign(properties,{roughness:.22,metalness:.74,envMapIntensity:1.45});
      if (kind==="shine") Object.assign(properties,{roughness:.09,metalness:.63,envMapIntensity:1.4});
      if (kind==="glow") Object.assign(properties,{emissive:color,emissiveIntensity:1.65});
      const mat=new T.MeshStandardMaterial(properties);
      mat.userData.reflection=mat.envMapIntensity;
      materials.set(key,mat);
    }
    return materials.get(key);
  }
  function place(geometry,material,x,y,z,shadow=true) {
    geometries.add(geometry);
    const mesh=new T.Mesh(geometry,material);
    mesh.position.set(x,y,z);
    mesh.castShadow=shadow;
    mesh.receiveShadow=true;
    room.add(mesh);
    return mesh;
  }
  // Lower face is at y. Round the actual mesh, keeping the model's footprint.
  function block(x,y,z,w,h,d,color,kind,radius=0) {
    const shape=radius ? new RoundedBoxGeometry(w,h,d,2,Math.min(w/2,h/2,d/2,radius)) : new T.BoxGeometry(w,h,d);
    return place(shape,finish(color,kind),x,y+h/2,z);
  }
  function cylinder(x,y,z,top,bottom,h,color,kind) {
    return place(new T.CylinderGeometry(top,bottom,h,32),finish(color,kind),x,y+h/2,z);
  }
  function shadow(x,z,w,d,height) {
    if (!materials.has("shadow")) materials.set("shadow",new T.MeshBasicMaterial({
      map:fade,transparent:true,depthWrite:false,opacity:.62,toneMapped:false
    }));
    const contact=place(new T.PlaneGeometry(w*1.65+20,d*1.65+18),materials.get("shadow"),x,height,z,false);
    contact.rotation.x=-Math.PI/2;
  }
  function setEvening(enabled) {
    evening=enabled;
    hall.setEvening(enabled);
    const {model,type,ambient,sun,fill,lamp,accents,bulbs}=lights;
    const level=lightingFor(model,type,evening);
    ambient.intensity=level.ambient;
    ambient.color.setHex(evening?0xaac1ff:0xfffaf2);
    sun.color.setHex(evening?0x97abff:0xffe0b4);
    sun.intensity=level.sun;
    fill.intensity=level.fill+level.screen;
    fill.color.setHex(evening?0x769bff:0xd5eaff);
    lamp.intensity=level.pendant;
    for(const bulb of bulbs) bulb.intensity=level.table;
    for(const accent of accents) accent.intensity=level.wall;
    for(const mat of materials.values()) {
      if(mat.userData.reflection) mat.envMapIntensity=mat.userData.reflection*level.environment;
    }
    if(!photo) scene.backgroundIntensity=level.sky;
    redraw();
  }

  // Fade indirect light near wall junctions, skirting boards and ceilings.
  function surface(x,y,z,w,h,d,color,kind) {
    const geometry=new T.BoxGeometry(w,h,d,Math.ceil(w/22),Math.ceil(h/22),Math.ceil(d/22));
    const pos=geometry.attributes.position, colors=[];
    const {width,depth,height}=lights.model;
    for(let i=0;i<pos.count;i++) {
      const X=width/2-Math.abs(pos.getX(i)+x);
      const Y=pos.getY(i)+y+h/2;
      const Z=depth/2-Math.abs(pos.getZ(i)+z);
      const edges=[X,Math.min(Y,height-Y),Z].sort((a,b)=>a-b);
      const tone=1-.42*Math.exp(-edges[1]/23)-.12*Math.exp(-edges[2]/42);
      colors.push(tone,tone,tone);
    }
    geometry.setAttribute("color",new T.Float32BufferAttribute(colors,3));
    const material=finish(color,kind).clone();
    material.vertexColors=true;
    materials.set(geometry,material);
    return place(geometry,material,x,y+h/2,z);
  }

  function architecture(m,type) {
    const {width:w,depth:d,height:h,paint,windows,wet}=m;
    const wx=w/2,dz=d/2;
    const trim=windows?"#fff8eb":"#4d4950";
    const floor=surface(0,-8,0,w,8,d,wet?"#fcfaf7":windows?"#ffefdf":m.floor,wet?"stone":"oak");
    floor.castShadow=false;
    // Tile in physical units on the floor's horizontal faces.
    const uv=floor.geometry.attributes.uv;
    for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*w/290,uv.getY(i)*d/290);
    surface(0,h,0,w,6,d,trim,"wall").castShadow=false;
    for(const dir of [-1,1]) {
      surface(0,0,dir*(dz+4),w+16,h,8,paint,wet?"stone":"wall");
      block(0,0,dir*(dz-1),w,10,2,trim);
      block(0,h-7,dir*(dz-2),w,7,4,trim);
      if(dir<0) block(dir*(wx-1),0,0,2,10,d,trim);
      block(dir*(wx-2),h-7,0,4,7,d,trim);
    }
    // The shared hall supplies this wall up to its ceiling, including the opening.
    surface(wx+4,260,0,8,h-260,d,paint,"wall");
    for(const side of [-1,1]) {
      const edge=door.z+side*door.span/2;
      block(wx-1,0,(edge+side*dz)/2,2,10,Math.abs(side*dz-edge),trim);
    }
    if (windows) {
      const opening=d*.57, sill=wet?158:35, top=h-28;
      const frame="#433f39";
      surface(-wx-4,0,0,8,sill,d,paint,"wall");
      surface(-wx-4,top,0,8,h-top,d,paint,"wall");
      for(const side of [-1,1]) {
        surface(-wx-4,sill,side*(d+opening)/4,8,top-sill,(d-opening)/2,paint,"wall");
        block(-wx,sill,side*opening/2,10,top-sill,6,frame);
      }
      block(-wx,sill,0,17,5,opening+14,trim);
      block(-wx,top-5,0,10,5,opening,frame);
      block(-wx,sill+(top-sill)*.72,0,7,4,opening,frame);
      for(let i=1;i<3;i++) block(-wx,sill,opening*(i/3-.5),8,top-sill,4,frame);
      if (!wet && d>250) {
        const rod=cylinder(-wx+13,(h+top)/2,0,1.5,1.5,opening+67,"#ab845b","metal");
        rod.rotation.x=Math.PI/2;
        rod.position.y=h-15;
        for(const side of [-1,1]) {
          const cloth=new T.PlaneGeometry(47,h-20,60,8);
          const pos=cloth.attributes.position;
          for(let i=0;i<pos.count;i++) pos.setZ(i,Math.sin(pos.getX(i)*.7)*4.4+Math.sin(pos.getY(i)*.03)*1.2);
          cloth.computeVertexNormals();
          const curtain=place(cloth,finish("#eee3cf","cloth"),-wx+13,h/2-6,side*(opening/2+7));
          curtain.material.side=T.DoubleSide;
          curtain.rotation.y=Math.PI/2;
        }
      }
    } else surface(-wx-4,0,0,8,h,d,paint,"wall");
    for(const x of [-w*.28,w*.28]) for(const z of [-d*.29,d*.29]) {
      cylinder(x,h-2,z,8,8,2,"#b9aa92","metal");
      cylinder(x,h-2.3,z,6,6,1,"#fff1d0","glow");
    }
    if (!wet && type!=="garage" && type!=="theater") {
      const z=type==="kitchen"?dz-115:0;
      const drop=Math.max(38,h-224);
      for (const x of type==="kitchen"?[-w*.135,w*.135]:[0]) {
        cylinder(x,h-drop,z,.6,.6,drop,"#373230","metal");
        cylinder(x,h-drop-14,z,6,20,15,"#b69060","metal");
        cylinder(x,h-drop-15,z,18,18,1,"#ffefd0","glow");
      }
    }
    const ambient=new T.HemisphereLight(0xfff8ed,0xefd2b1);
    scene.add(ambient);
    const sun=new T.DirectionalLight();
    const spread=Math.max(w,d,h);
    sun.position.set(-spread,h*.6+spread*.23,spread*.24);
    sun.target.position.set(0,65,0);
    sun.castShadow=windows;
    Object.assign(sun.shadow.camera,{left:-spread*.8,right:spread*.8,top:spread*.8,bottom:-spread*.8,near:1,far:spread*3});
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.mapSize.setScalar(innerWidth<700?1024:2048);
    sun.shadow.bias=-.00015;
    sun.shadow.normalBias=.55;
    scene.add(sun,sun.target);
    const lamp=new T.PointLight(0xffd29a,0,spread*1.7,2);
    lamp.position.set(0,h-50,0);
    const fill=new T.PointLight(0xe2f4ff,0,spread*1.5,2);
    fill.position.set(-wx+23,h*.62,0);
    if(type==="theater") fill.position.set(0,150,-dz+44);
    scene.add(lamp,fill);
    Object.assign(lights,{ambient,sun,fill,lamp});
    for(const dir of [-1,1]) {
      const wash=new T.PointLight(0xffbb72,0,Math.min(330,d*.75),2);
      wash.position.set(dir*w*.31,h-48,-dz+76);
      lights.accents.push(wash);
      scene.add(wash);
    }
  }

  function furnish(m,type) {
    // Accent panels, shallow coves and lighting sit inside the wall trim.
    if (["living","bedroom","parlor","lounge","theater"].includes(type)) {
      const dark=type==="theater";
      const span=Math.min(95,m.width*.145);
      for(const side of [-1,1]) {
        const x=side*(m.width/2-span/2);
        const back=-m.depth/2;
        block(x,10,back+.7,span,m.height-17,1.4,dark?"#29272c":"#6c4f3b");
        for(let i=0;i<span/5-1;i++) {
          block(x+side*(i*5+3-span/2),10,back+2,3.5,m.height-17,2.5,dark?"#464047":"#dbaf84",dark?"cloth":"oak");
        }
        block(x-side*(span/2-1),10,back+2,1.5,m.height-17,1.5,"#ffcd92","glow");
        if(dark) {
          const sconce=new T.PointLight(0xffcd92,0,310,2);
          sconce.position.set(side*(m.width/2-50),138,0);
          lights.accents.push(sconce);
          scene.add(sconce);
          for (const z of [-.32,0,.32]) {
            if(side===1 && Math.abs(z*m.depth-door.z)<m.depth*.12+door.span/2+6) continue;
            block(side*(m.width/2-3),48,z*m.depth,5,m.height-92,m.depth*.24,"#39333d","cloth",2.4);
            block(side*(m.width/2-6),100,z*m.depth,2,72,4,"#ffd29f","glow");
          }
        }
      }
    }
    const rugs=m.pieces.filter(p=>p.detail==="woven");
    const soft=["parlor","lounge","living","bedroom","theater"].includes(type);
    for (const p of m.pieces) {
      const {x,y,z,w,h,d,color,detail}=p;
      if(y<12 && h>9 && w>=5 && d>=5) {
        const onRug=rugs.some(r=>Math.abs(x-r.x)<r.w/2&&Math.abs(z-r.z)<r.d/2);
        shadow(x,z,w,d,onRug?1.95:.24);
      }
      if(detail==="coffee-table") shadow(x,z,w,d,1.88);
      if(detail==="woven") {
        const rug=block(x,y,z,w,h,d,color,"rug",.65);
        const uv=rug.geometry.attributes.uv;
        for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*w/54,uv.getY(i)*d/54);
        continue;
      }
      if (detail==="stem" || detail==="leaf") continue;
      if (detail==="planter") {
        cylinder(x,y,z,w*.5,w*.36,h,color);
        cylinder(x,y+h-3,z,w*.52,w*.52,3,color);
        cylinder(x,y+h,z,w*.45,w*.45,.5,"#442e1c");
        const k=h/38;
        cylinder(x,y+h,z,.6*k,2*k,46*k,"#495637");
        for(let i=0;i<18;i++) {
          const green=finish(["#577143","#6f8c4d","#365339","#557457"][i%4]);
          green.side=T.DoubleSide;
          const leaf=place(blade(k*(34+7*Math.sin(i*1.3)),k*(12+i%5),.16+i*.048),
            green,x,y+h+k*(5+i*2.36),z);
          leaf.rotation.y=i*2.4;
        }
        continue;
      }
      if(detail==="pillow" || detail==="cushion") {
        const bed=detail==="pillow";
        const face=bed?1:-Math.sign(z);
        const pillow=place(cushion(w,bed?d:h,bed?h:d),finish(color,"cloth"),
          x,y+(bed?18:16),bed?z-10:z);
        pillow.rotation.set(-.36*face,Math.sign(x)*-.08,Math.sign(x)*-.09);
        const small=place(cushion(bed?w*.72:30,bed?26:28,13),
          finish(bed?m.accent:"#dfc293","cloth"),x*(bed ? .8 : .78),y+13,z+face*(bed?12:10));
        small.rotation.set(-.31*face,0,Math.sign(x)*.09);
        continue;
      }
      if(detail==="recliner") {
        block(x,y,z,w,h,d,color,"cloth",8);
        block(x,y+h-17,z-1,w*.78,28,23,"#924d45","cloth",10);
        block(x,y,z-12,w-28,38,12,color,"cloth",6);
        block(x,y,z-44,w-26,9,60,"#96473f","cloth",4);
        for(const side of [-1,1]) {
          cylinder(x+side*42,65,z-60,5,5,1,"#bda680","metal");
          cylinder(x+side*42,66,z-60,4,4,.3,"#17151a");
        }
        continue;
      }
      if(detail==="headboard") {
        const base=m.pieces.find(part=>part.detail==="bed-base");
        if(base) block(base.x,0,base.z,base.w-12,11,base.d-12,"#51392c","oak");
        block(x,y,z,w,h,d,color,"oak",2);
        const count=Math.ceil(w/24);
        for(let i=0;i<count;i++) {
          block(x-w/2+(i+.5)*w/count,49,z+8,w/count-.45,h-52,8,"#bfab96","cloth",4);
        }
        continue;
      }
      if(detail==="duvet" || detail==="runner") {
        const cloth=finish(color,"cloth");
        cloth.side=T.DoubleSide;
        place(bedding(p),cloth,x,y+h,z);
        if(detail==="duvet") block(x,y,z,w-4,h-2,d-4,color,"cloth",3);
        continue;
      }
      if(detail==="nightstand") {
        for(const level of [6,27]) {
          block(x,level,z+d/2,w-3,19,3,"#d9b68e","oak",1);
          block(x,level+10,z+d/2+2,13,1.5,3,"#d4a366","metal",.7);
        }
      }
      if(detail==="sofa") {
        block(x,0,z,w-15,6,d-10,"#593c2c","oak");
        for(const side of [-1,1]) {
          const face=-Math.sign(z);
          const back=place(cushion((w-36)/2,42,14),finish("#faf3e5","cloth"),
            x+side*(w-36)/4,64,z-face*19);
          back.rotation.x=-.18*face;
        }
      }
      if(detail==="coffee-table") {
        const cx=x+w*.24;
        const profile=[[.1,0],[6,0],[8,5],[7.5,10],[4,15],[3.6,20],[3,20],[3,15],[.1,14]];
        place(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),28),
          finish("#dad1bc","stone"),cx,y+h,z+2);
        for(let i=0;i<7;i++) {
          const tip=new T.Vector3(Math.sin(i*2.4)*12,31+Math.sin(i*4)*6,Math.cos(i*2.4)*12);
          const start=new T.Vector3(0,17,0);
          const stem=cylinder(cx,y+h,z+2,.21,.21,tip.distanceTo(start),"#576342");
          stem.position.addVectors(tip,start).multiplyScalar(.5).add(new T.Vector3(cx,y+h,z+2));
          stem.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),tip.clone().sub(start).normalize());
          const leaf=place(blade(12,6,.8),finish("#647a51","cloth"),cx+tip.x,y+h+tip.y,z+2+tip.z);
          leaf.material.side=T.DoubleSide;
          leaf.rotation.y=i*2.4;
        }
      }
      if(detail==="cabinet") {
        if(color==="#293339") {
          block(x,17,z+1,w-11,47,2,"#182029","shine",1);
          block(x,65,z+3,w-8,3,4,"#b5afa3","metal",1);
          for(const offset of [-.34,-.22,.22,.34]) {
            const knob=cylinder(x+w*offset,77,z+3,3,3,3,"#b5afa3","metal");
            knob.rotation.x=Math.PI/2;
          }
        } else {
          block(x,y+6,z+1,w-11,h-12,1.2,"#ebd2ae","oak",.5);
        }
      }
      if(detail==="cooktop") {
        for(const dx of [-1,1]) for(const dz of [-1,1]) {
          const ring=place(new T.TorusGeometry(dx===dz?8:6,.36,6,32),
            finish("#b3aaa0","metal"),x+dx*w*.25,y+h+.32,z+dz*11);
          ring.rotation.x=Math.PI/2;
        }
      }
      if (detail==="art") {
        const mat=type==="theater" || type==="office"
          ? new T.MeshBasicMaterial({map:wallArt,toneMapped:false})
          : new T.MeshStandardMaterial({map:wallArt,roughness:.86,envMapIntensity:.15});
        materials.set(p,mat);
        place(new T.PlaneGeometry(w,h),mat,x,y+h/2,z+d/2);
        continue;
      }
      const brass=color==="#caa466";
      if (color==="#fff1bf") {
        cylinder(x,y,z,10,15,h,color,"glow");
        const bulb=new T.PointLight(0xffbd77,1250,110,2);
        bulb.position.set(x,y+h/2,z);
        lights.bulbs.push(bulb);
        scene.add(bulb);
        continue;
      }
      if (brass && w===d) {
        cylinder(x,y,z,w/2,w/2,h,color,"metal");
        continue;
      }
      // Table and chair legs can be just as narrow as a bottle neck.
      if(detail==="bottle" || detail==="neck") {
        const bottle=cylinder(x,y,z,w/2,w/2,d,color,brass?"metal":"shine");
        bottle.rotation.x=Math.PI/2;
        bottle.position.y=y+h/2;
        continue;
      }
      const wood=["#915b3f","#674636","#805537","#76503a","#53342c"].includes(color);
      const fabric=(soft && !wood && y<116 && w>9 && d>=10 && h<=60);
      const counter=(type==="kitchen" || m.wet) && w>48 && h<=7 && d>32 && color==="#fbf9ef";
      const appliance=brass||["#9ea8ae","#939fa4","#293339"].includes(color);
      const material=detail==="glass"?"shine":appliance?"metal":counter?"stone":fabric?"cloth":wood?"oak":"matte";
      block(x,y,z,w,h,d,color,material,fabric?Math.min(8,h*.41):m.wet?4:1.1);
      if(type==="kitchen" && h===89) {
        block(x,94,z-29,w,56,3,"#ece7dc","stone");
        block(x,148,z,w,1.5,4,"#ffd297","glow");
        for(const dir of [-1,1]) {
          const strip=new T.PointLight(0xffd594,0,142,2);
          strip.position.set(x+dir*w*.26,134,z+4);
          lights.bulbs.push(strip);
          scene.add(strip);
        }
        const cupX=x+w*.39;
        for (let i=0;i<3;i++) {
          cylinder(cupX-14*i,94,z+1,5,6,24-4*i,"#e3ddcc","matte");
          cylinder(cupX-14*i,118-4*i,z+1,6,6,2,"#bd9564","oak");
        }
      }
      if(type==="kitchen" && h===88) {
        for (let i=0;i<Math.floor(w/4);i++) block(x-w/2+2+i*4,5,z+d/2,2,82,2,color,"matte",.8);
        const bowlX=x+w*.24;
        cylinder(bowlX,94,z,17,8,9,"#faf3e2");
        for(let i=0;i<5;i++) {
          place(new T.SphereGeometry(4.3,16,10),finish(i%2?"#b54121":"#c7af38"),bowlX+Math.cos(i*1.26)*8,103,z+Math.sin(i*1.26)*8);
        }
      }
      if(type==="kitchen" && h===68) {
        block(x,y+6,z+d/2+1,w-9,h-12,2,color,"matte",1);
        block(x,y+3,z+d/2+2,16,1.5,2,"#b68e60","metal");
      }
      if(type==="theater" && h===112) {
        for(const dy of [21,54,87]) {
          const speaker=cylinder(x,dy,z+19,10,10,3,"#12161e","metal");
          speaker.rotation.x=Math.PI/2;
        }
      }
    }
  }
  function clear() {
    if (!scene) return;
    photo?.dispose();
    hall?.dispose();
    scene.traverse(obj=>obj.shadow?.dispose());
    for (const item of geometries) item.dispose();
    for (const mat of materials.values()) {
      mat.dispose();
    }
    scene.clear();
  }
  function build(m,type,plan,index) {
    clear();
    scene=new T.Scene();
    room=new T.Group();
    scene.add(room);
    materials=new Map();
    geometries=new Set();
    scene.backgroundBlurriness=.008;
    lights={model:m,type,bulbs:[],accents:[]};
    photo=null;
    door=plan.doors[index];
    hall=buildHall(plan,index,{oak,pattern,wallArt,materials});
    room.add(hall.group);
    architecture(m,type);
    furnish(m,type);
    prepareMaps();
    renderer.shadowMap.needsUpdate=true;
    setEvening(evening);
  }
  function panorama(src,failed) {
    if (photo) photo.dispose();
    photo=null;
    room.visible=!src;
    if(src) {
      photo=loader.load(src,redraw,undefined,failed);
      photo.colorSpace=T.SRGBColorSpace;
      photo.mapping=T.EquirectangularReflectionMapping;
    }
    scene.backgroundBlurriness=photo?0:.008;
    scene.backgroundIntensity=photo?1:lightingFor(lights.model,lights.type,evening).sky;
    redraw();
  }
  function draw(view) {
    if (!scene) return;
    updateMaps();
    camera.position.set(view.x,view.eye,view.z);
    camera.rotation.set(view.pitch,view.yaw,0,"YXZ");
    renderer.toneMapping=photo?T.NoToneMapping:T.ACESFilmicToneMapping;
    renderer.render(scene,camera);
  }
  return {build,draw,panorama,setEvening};
}
