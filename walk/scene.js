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
  const camera=new T.PerspectiveCamera(69,1,2,6000);
  const loader=new T.TextureLoader();
  const textures=new Map();
  let scene, photo, sky, room, materials, geometries;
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
      if (kind==="metal") Object.assign(properties,{roughness:.22,metalness:.74,envMapIntensity:1.45});
      if (kind==="shine") Object.assign(properties,{roughness:.09,metalness:.63,envMapIntensity:1.4});
      if (kind==="glow") Object.assign(properties,{emissive:color,emissiveIntensity:1.65});
      materials.set(key,new T.MeshStandardMaterial(properties));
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
      map:fade,transparent:true,depthWrite:false,opacity:.6,toneMapped:false
    }));
    const contact=place(new T.PlaneGeometry(w*1.55+24,d*1.6+22),materials.get("shadow"),x,height,z,false);
    contact.rotation.x=-Math.PI/2;
  }
  function architecture(m,type) {
    const {width:w,depth:d,height:h,paint,windows,wet}=m;
    const wx=w/2,dz=d/2;
    const trim=windows?"#fff8eb":"#4d4950";
    const floor=block(0,-8,0,w,8,d,wet?"#fcfaf7":windows?"#ffefdf":m.floor,wet?"stone":"oak");
    floor.castShadow=false;
    // Tile in physical units on the floor's horizontal faces.
    const uv=floor.geometry.attributes.uv;
    for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*w/290,uv.getY(i)*d/290);
    block(0,h,0,w,6,d,trim,"wall").castShadow=false;
    for(const dir of [-1,1]) {
      block(0,0,dir*(dz+4),w+16,h,8,paint,wet?"stone":"wall");
      block(0,0,dir*(dz-1),w,10,2,trim);
      block(0,h-7,dir*(dz-2),w,7,4,trim);
      block(dir*(wx-1),0,0,2,10,d,trim);
      block(dir*(wx-2),h-7,0,4,7,d,trim);
    }
    block(wx+4,0,0,8,h,d,paint,"wall");
    if (windows) {
      const opening=d*.57, sill=wet?158:35, top=h-28;
      const frame="#433f39";
      block(-wx-4,0,0,8,sill,d,paint,"wall");
      block(-wx-4,top,0,8,h-top,d,paint,"wall");
      for(const side of [-1,1]) {
        block(-wx-4,sill,side*(d+opening)/4,8,top-sill,(d-opening)/2,paint,"wall");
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
    } else block(-wx-4,0,0,8,h,d,paint,"wall");
    // The closed door is a visual reference. Navigation is via the room picker.
    const door=Math.min(92,w*.5);
    block(0,0,dz-2,door+12,221,4,trim);
    block(0,0,dz-4,door,214,4,"#eadbc7","oak");
    for (let i=0;i<4;i++) block(0,12+50*i,dz-6,door-17,42,2,"#e3d5bf","oak",1);
    block(door*.36,98,dz-11,13,3,6,"#ac8553","metal",1);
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
    const ambient=new T.HemisphereLight(0xfff8ed,0xefd2b1,windows?1.6:.84);
    scene.add(ambient);
    const sun=new T.DirectionalLight(0xffe1b1,windows?3.4:1.28);
    const spread=Math.max(w,d,h);
    sun.position.set(windows?-spread:65,h*.88+spread*.38,spread*.36);
    sun.target.position.set(0,65,0);
    sun.castShadow=true;
    Object.assign(sun.shadow.camera,{left:-spread*.8,right:spread*.8,top:spread*.8,bottom:-spread*.8,near:1,far:spread*3});
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.mapSize.setScalar(innerWidth<700?1024:2048);
    sun.shadow.bias=-.00015;
    sun.shadow.normalBias=.55;
    scene.add(sun,sun.target);
    const lamp=new T.PointLight(0xffddb0,windows?22000:type==="cellar"?77000:49000,spread*1.7,2);
    lamp.position.set(0,h-43,0);
    scene.add(lamp);
    if(windows) {
      const fill=new T.PointLight(0xe2f4ff,49000,spread*1.5,2);
      fill.position.set(-wx+23,h*.62,0);
      scene.add(fill);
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
          for (const z of [-.32,0,.32]) {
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
      if(y<12 && h>9 && w>12) {
        const onRug=rugs.some(r=>Math.abs(x-r.x)<r.w/2&&Math.abs(z-r.z)<r.d/2);
        shadow(x,z,w,d,onRug?1.76:.18);
      }
      if (detail==="leaf") {
        const leaf=place(new T.SphereGeometry(1,14,10),finish(color),x,y+h/2,z);
        leaf.scale.set(w*.39,h*.72,d*.08);
        leaf.rotation.set(.4,y*1.17,.55);
        continue;
      }
      if (Math.abs(w-d)<.01 && Math.abs(h/w-38/32)<.001) {
        cylinder(x,y,z,w*.5,w*.36,h,color);
        cylinder(x,y+h,z,w*.45,w*.45,.5,"#442e1c");
        continue;
      }
      if (detail==="art") {
        const mat=new T.MeshBasicMaterial({map:wallArt,toneMapped:false});
        materials.set(p,mat);
        place(new T.PlaneGeometry(w,h),mat,x,y+h/2,z+d/2);
        continue;
      }
      const brass=color==="#caa466";
      if (color==="#fff1bf") {
        cylinder(x,y,z,10,15,h,color,"glow");
        const bulb=new T.PointLight(0xffbd77,1250,110,2);
        bulb.position.set(x,y+h/2,z);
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
      const fabric=detail==="woven" || (soft && !wood && y<116 && w>9 && d>=10 && h<=60);
      const counter=(type==="kitchen" || m.wet) && w>48 && h<=7 && d>32 && color==="#fbf9ef";
      const appliance=brass||["#9ea8ae","#939fa4","#293339"].includes(color);
      const material=detail==="glass"?"shine":appliance?"metal":counter?"stone":fabric?"cloth":wood?"oak":"matte";
      const mesh=block(x,y,z,w,h,d,color,material,fabric?Math.min(8,h*.41):m.wet?4:1.1);
      if(fabric && w===37 && h===33) mesh.rotation.set(-.28,0,Math.sign(x)*-.14);
      if(type==="kitchen" && h===89) {
        block(x,94,z-31,w,56,3,"#ece7dc","stone");
        block(x,148,z-10,w,1.5,4,"#ffd297","glow");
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
    scene.traverse(obj=>obj.shadow?.dispose());
    for (const item of geometries) item.dispose();
    for (const mat of materials.values()) {
      mat.dispose();
    }
    scene.clear();
  }
  function build(m,type) {
    clear();
    scene=new T.Scene();
    room=new T.Group();
    scene.add(room);
    materials=new Map();
    geometries=new Set();
    scene.environment=daylight;
    sky=daylight;
    scene.background=sky;
    scene.backgroundIntensity=2.5;
    scene.backgroundBlurriness=.045;
    photo=null;
    architecture(m,type);
    furnish(m,type);
    renderer.shadowMap.needsUpdate=true;
    redraw();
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
    scene.backgroundBlurriness=photo?0:.045;
    scene.background=photo||sky;
    scene.backgroundIntensity=photo?1:2.5;
    redraw();
  }
  function draw(view) {
    if (!scene) return;
    camera.position.set(view.x,view.eye,view.z);
    camera.rotation.set(view.pitch,view.yaw,0,"YXZ");
    renderer.toneMapping=photo?T.NoToneMapping:T.ACESFilmicToneMapping;
    renderer.render(scene,camera);
  }
  return {build,draw,panorama};
}
