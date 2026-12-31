import {weaveTile,printArt} from "./decor.js?v=decor1";
import { buildHall } from "./hall.js?v=doors1";
import { bedding, blade, cushion, sofaThrow } from "./fabrics.js?v=decor1";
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
  let scene, room, materials, geometries, lights, hall, door;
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
      if(key==="map" && !mat.userData.glazing) mat.color.copy(color);
      mat.needsUpdate=true;
      return false;
    });
    scene.environment=daylight.image ? daylight : null;
    skyColor.set(evening ? "#354564" : "#c4d9ed");
    scene.background=scene.environment || skyColor;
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

  const print=document.createElement("canvas");
  print.width=512;
  print.height=192;
  const artwork=new T.CanvasTexture(print);
  artwork.colorSpace=T.SRGBColorSpace;
  const clothTile=document.createElement("canvas");
  clothTile.width=clothTile.height=256;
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
      if (kind==="quartz") Object.assign(properties,{normalMap:texture("./materials/marble-normal.jpg",false),roughness:.23});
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
      if(mat.userData.glazing) {
        if(evening) mat.color.set("#424f72");
        else mat.color.setScalar(mat.userData.day);
      }
      if(mat.userData.reflection) mat.envMapIntensity=mat.userData.reflection*level.environment;
    }
    scene.backgroundIntensity=level.sky;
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

  // All panes sample the same distant landscape by sightline. Even the
  // arched lights and corner panes stay continuous as the viewer moves.
  function glazing() {
    if(materials.has("glazing")) return materials.get("glazing");
    const {rotation}=lights.model.design;
    const s=lights.model.style;
    const landscape=s.beams || s.clerestory || s.feature==="garden-dining" || s.feature==="fireplace" ? "forest_grove" : lights.model.design.landscape;
    const city=landscape==="hotel_rooftop_balcony";
    const coast=landscape==="coastal_dusk_aerial";
    const grove=landscape==="forest_grove";
    const azimuth=rotation/(2*Math.PI);
    const center=city ? .80+.09*azimuth : coast ? .49+.17*azimuth :
      landscape==="meadow_2" ? .70+.23*azimuth : azimuth;
    const zoom=city ? .44 : grove ? .86 : .72;
    const mat=new T.MeshBasicMaterial({map:texture("./panoramas/"+landscape+".jpg?view")});
    mat.userData.glazing=true;
    mat.userData.day=city ? 1.9 : grove ? 2.3 : 1.75;
    mat.onBeforeCompile=shader=>{
      shader.uniforms.windowView={value:new T.Vector3(center,zoom,coast ? .06 : city ? .012 : .015)};
      shader.vertexShader="varying vec3 sightline;\n"+shader.vertexShader.replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nsightline=(modelMatrix*vec4(transformed,1.)).xyz-cameraPosition;");
      shader.fragmentShader="varying vec3 sightline; uniform vec3 windowView;\n"+shader.fragmentShader.replace(
        "#include <map_fragment>",`
          #ifdef USE_MAP
            vec3 ray=normalize(sightline);
            float u=atan(ray.z,-ray.x)*0.15915494;
            float v=asin(clamp(ray.y,-1.,1.))*0.31830989;
            vec2 panoUV=vec2(windowView.x,0.5-windowView.z)+windowView.y*vec2(u,v);
            diffuseColor.rgb*=texture2D(map,panoUV).rgb;
          #endif
        `);
    };
    materials.set("glazing",mat);
    return mat;
  }
  function garden(x,y,z,w,h,side=false) {
    const pane=place(new T.PlaneGeometry(w,h),glazing(),x,y,z,false);
    if(side) pane.rotation.y=Math.PI/2;
  }
  function photoDetails(m) {
    const {style:s,width:w,height:h,depth:d}=m;
    const back=-d/2;
    if(s.twinWindows || s.bay || s.clerestory || s.feature?.includes("dining")) {
      const frame=s.frame || "#fffaf2";
      const sill=s.clerestory ? 143 : 62;
      const top=s.clerestory ? 198 : h-29;
      const span=w*(s.clerestory ? .93 : s.twinWindows ? .18 : .54);
      for(const x of (s.twinWindows ? [-w*.23,w*.06] : [s.bay ? -w*.06 : 0])) {
        garden(x,(top+sill)/2,back+2,span,top-sill);
        for (const dy of [sill,top]) block(x,dy-3,back+6,span+12,7,11,frame);
        const count=s.twinWindows ? 2 : 4;
        for(let i=0;i<=count;i++) block(x+span*(i/count-.5),sill,back+6,6,top-sill,6,frame);
        if(!s.clerestory) {
          block(x,sill+(top-sill)*.68,back+6,span,4,5,frame);
          for (const side of [-1,1]) for(let i=0;i<5;i++) {
            cylinder(x+side*(span/2+5*i),18,back+12,4,5,top-9,i%2 ? "#d5d2cd" : "#ece8e1","cloth");
          }
        }
      }
    }
    if(s.bookcases) {
      for(const x of [w/2-203,w/2-29]) {
        block(x,0,back+19,36,207,34,"#2b292b");
        for(let i=0;i<5;i++){
          block(x,8+i*39,back+25,36,3,31,"#53494a");
          if(i%2) cylinder(x,11+i*39,back+32,6,10,14,"#f3efe4");
          else for(let j=0;j<5;j++) block(x-12+j*6,11+i*39,back+31,5,17+j*2,14,j%2?"#8f8375":"#e6ded0");
        }
      }
    }
    if(s.feature==="garden-dining") {
      for(const x of [-43,43]) {
        cylinder(x,181,0,1,1,h-181,"#393431");
        cylinder(x,146,0,11,13,36,"#eba14a","glow");
      }
    }
    if(s.clock) {
      const x=-w*.24;
      const dial=cylinder(x,152,back+5,26,26,6,"#b89768","metal");
      dial.rotation.x=Math.PI/2;
      const face=cylinder(x,153,back+9,24,24,4,"#f4e9d5");
      face.rotation.x=Math.PI/2;
      block(x,155,back+12,1,19,1,"#222222");
      block(x,155,back+12,26,1,1,"#222222");
    }
    if(s.stairs || s.feature==="loft-dining") {
      for(let i=0;i<12;i++) {
        const x=-w*.425+i*13;
        block(x,16+i*18,back+25,15,5,45,"#b78352","oak");
        block(x,21+i*18,back+48,2,Math.min(70,h-22-i*18),2,"#2d3032","metal");
      }
    }
    if(s.beams) {
      for(const t of [-.38,-.13,.13,.38]) block(w*t,h-17,0,18,17,d,"#ebcb9f","oak",1);
    }
    if(s.bench) {
      for(const side of [-1,1]) {
        for(let j=0;j<5;j++) cylinder(side*(w*.39+j*5),13,back+10,4,5,h-36,j%2?"#ab9b91":"#d9c6bb","cloth");
      }
    }
    if(s.feature==="hearth" || s.bench) {
      const arch=s.feature==="hearth";
      const width=Math.min(130,w*.196),r=width/2;
      const y=arch?42:79, rise=h-y-38-(arch?r:0);
      for(const sign of [-1,1]) {
        const x=sign*w*.305;
        garden(x,y+rise/2,back+3,width,rise);
        const trim=arch?"#312820":"#e4ddd3";
        for(const i of [-1,0,1]) block(x+i*r,y,back+6,4,rise,5,trim);
        for(const yy of [y,y+rise*.55,y+rise]) block(x,yy,back+6,width+3,4,5,trim);
        if(arch) {
          const half=new T.CircleGeometry(r,32,0,Math.PI);
          place(half,glazing(),x,y+rise,back+3,false);
          place(new T.TorusGeometry(r,2,8,40,Math.PI),finish(trim),x,y+rise,back+6);
          block(x,y+rise,back+6,4,r,4,trim);
        }
      }
    }
    if(s.feature==="corner" || (s.feature==="tufted" && !s.bed)) {
      const width=w*(s.feature==="tufted" ? .55 : .71);
      const left=s.feature==="tufted"?-width/2:-w/2+5;
      const frame=s.frame || "#292623";
      const top=h-14,low=13;
      garden(left+width/2,(top+low)/2,back+3,width,top-low);
      for(let i=0;i<=3;i++) block(left+i*width/3,low,back+6,7,top-low,6,frame);
      for(const y of [low,top-6,112]) block(left+width/2,y,back+6,width,6,6,frame);
    }
    if(s.feature==="walnut") {
      block(0,10,back+1,m.width*.68,h-18,2,"#efba8c","oak");
    }
    if(s.feature==="panel") {
      const span=m.width*.66;
      block(0,0,back+1,span,206,2,"#684531");
      for(let i=0;i<6;i++) block((i-2.5)*span/6,7,back+3,span/6-1,190,3,s.bed,"cloth",1);
    }
    if(s.feature==="slate") {
      // The glass shower sits below the high window across from the entry.
      const sx=-w/2+31, span=d*.62;
      const pane=new T.MeshPhysicalMaterial({color:0xc4d2db,transparent:true,opacity:.24,roughness:.1,depthWrite:false,side:T.DoubleSide});
      materials.set("shower",pane);
      const screen=place(new T.PlaneGeometry(span,168),pane,sx,84,0,false);
      screen.rotation.y=Math.PI/2;
      for(const z of [-span/2,0,span/2]) block(sx,0,z,2,168,2,"#676c70","metal");
      for(const y of [1,166]) block(sx,y,0,3,2,span,"#303437","metal");
      block(sx+1,66,11,3,37,3,"#232728","metal");
      block(sx-13,125,-span*.29,25,2,2,"#27282b","metal");
      cylinder(sx-6,122,-span*.29,11,11,3,"#303334","metal");
      for(const y of [104,140]) {
        block(-w*.19,y,d/2-10,w*.54,3,19,"#393838");
        for(let j=0;j<4;j++) cylinder(-w*.3+j*14,y+3,d/2-10,4,4,11+3*j,j%2?"#23232b":"#d1c7bb");
      }
      const glass=m.pieces.find(p=>p.detail==="glass");
      const light=place(new T.TorusGeometry(Math.min(36,glass.w*.47),1.3,8,60),
        finish("#ecf9ff","glow"),glass.x,163,back+7);
      light.castShadow=false;
      for(const level of [19,46]) {
        block(glass.x,level,back+56,glass.w+4,2,2,"#1a1d21");
        block(glass.x,level+5,back+57,22,1.5,3,"#aaa9a5","metal");
      }
      cylinder(glass.x+glass.w*.34,86,back+36,4,4,15,"#25292a");
      cylinder(glass.x+glass.w*.34,101,back+36,1.6,1.6,3,"#262827");
    }
  }

  function architecture(m,type) {
    const {width:w,depth:d,height:h,paint,windows,wet}=m;
    const wx=w/2,dz=d/2;
    const trim=windows?"#fff8eb":"#4d4950";
    const s=m.style;
    const tiled=wet || s.stone;
    const floor=surface(0,-8,0,w,8,d,s.stone?"#d5d0c9":s.floor || (wet?"#fcfaf7":windows?"#ffefdf":m.floor),
      s.stone?"wall":s.carpet?"cloth":tiled?"stone":"oak");
    floor.castShadow=false;
    // Tile in physical units on the floor's horizontal faces.
    const uv=floor.geometry.attributes.uv;
    for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*w/290,uv.getY(i)*d/290);
    surface(0,h,0,w,6,d,s.woodCeiling?"#ffe2b1":trim,s.woodCeiling?"oak":"wall").castShadow=false;
    for(const dir of [-1,1]) {
      surface(0,0,dir*(dz+4),w+16,h,8,paint,wet && !s.vanity?"stone":"wall");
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
      const wide=s.feature==="corner";
      const opening=d*(wide ? .96 : .57), sill=wet?158:wide?12:35, top=h-(wide?14:28);
      const frame=s.frame || m.design.walnut;
      garden(-wx-1,(top+sill)/2,0,opening,top-sill,true);
      surface(-wx-4,0,0,8,sill,d,paint,"wall");
      surface(-wx-4,top,0,8,h-top,d,paint,"wall");
      for(const side of [-1,1]) {
        surface(-wx-4,sill,side*(d+opening)/4,8,top-sill,(d-opening)/2,paint,"wall");
        block(-wx,sill,side*opening/2,10,top-sill,6,frame);
      }
      block(-wx,sill,0,17,5,opening+14,trim);
      block(-wx,top-5,0,10,5,opening,frame);
      block(-wx,wide?112:sill+(top-sill)*.72,0,7,4,opening,frame);
      for(let i=1;i<3;i++) block(-wx,sill,opening*(i/3-.5),8,top-sill,4,frame);
      if (!wet && d>250 && !wide) {
        const rod=cylinder(-wx+13,(h+top)/2,0,1.5,1.5,opening+67,"#ab845b","metal");
        rod.rotation.x=Math.PI/2;
        rod.position.y=h-15;
        for(const side of [-1,1]) {
          const cloth=new T.PlaneGeometry(47,h-20,60,8);
          const pos=cloth.attributes.position;
          for(let i=0;i<pos.count;i++) pos.setZ(i,Math.sin(pos.getX(i)*.7)*4.4+Math.sin(pos.getY(i)*.03)*1.2);
          cloth.computeVertexNormals();
          const curtain=place(cloth,finish(m.design.curtain,"cloth"),-wx+13,h/2-6,side*(opening/2+7));
          curtain.material.side=T.DoubleSide;
          curtain.rotation.y=Math.PI/2;
        }
      }
    } else surface(-wx-4,0,0,8,h,d,paint,"wall");
    for(const x of [-w*.28,w*.28]) for(const z of [-d*.29,d*.29]) {
      cylinder(x,h-2,z,8,8,2,"#b9aa92","metal");
      cylinder(x,h-2.3,z,6,6,1,"#fff1d0","glow");
    }
    if (!wet && type!=="garage" && type!=="theater" && !s.bed && s.lamps!==0 && s.feature!=="garden-dining") {
      const z=type==="kitchen" ? m.pieces.find(p=>p.h===88).z : 0;
      const drop=Math.max(38,h-(s.oakTower?189:224));
      const offsets=type!=="kitchen"?[0]:s.lamps===3?[-85,0,85]:[-w*.135,w*.135];
      for (const x of offsets) {
        cylinder(x,h-drop,z,.6,.6,drop,"#373230","metal");
        if(s.oakTower) {
          cylinder(x,h-drop-15,z,7,12,17,"#24262c","metal");
          cylinder(x,h-drop-16,z,11,11,1,"#fff0cb","glow");
        } else if(s.woodCeiling) {
          for(let i=0;i<5;i++) cylinder(x,h-drop-i*7,z,8+i*2,19+i*2,7,"#a67742","matte");
          cylinder(x,h-drop-29,z,19,19,1,"#ffeacc","glow");
        } else if(!s.globe && !s.pendant && m.design.lamp==="orbit") {
          const y=h-drop;
          const r=type==="kitchen"?21:43;
          cylinder(x,y-5,z,4,4,6,m.design.metal,"metal");
          for(const [dy,tint] of [[0,m.design.metal],[-1.6,"#ffebc9"]]) {
            const rim=place(new T.TorusGeometry(r,1.2,8,64),
              finish(tint,dy===0?"metal":"glow"),x,y+dy,z);
            rim.rotation.x=Math.PI/2;
          }
          for(let a=0;a<6;a++) {
            const stem=cylinder(x,y,z,.55,.55,r,m.design.metal,"metal");
            const end=new T.Vector3(Math.sin(a*Math.PI/3),0,Math.cos(a*Math.PI/3));
            stem.position.copy(end).multiplyScalar(r/2).add(new T.Vector3(x,y,z));
            stem.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),end);
          }
        } else if(!s.globe && !s.pendant && ["drum","linen"].includes(m.design.lamp)) {
          const wide=m.design.lamp==="drum";
          const r=type==="kitchen"?18:wide?31:26;
          const y=h-drop-18;
          cylinder(x,y,z,wide?r:r*.56,r,24,m.design.curtain,"cloth");
          cylinder(x,y-.5,z,r-.6,r-.6,1,"#ffedcf","glow");
          cylinder(x,y,z,r+.3,r+.3,1.1,m.design.metal,"metal");
          cylinder(x,y+24,z,3,3,4,m.design.metal,"metal");
        } else if(s.globe || (!s.pendant && m.design.lamp==="opal")) {
          cylinder(x,h-drop,z,5,5,9,m.design.metal,"metal");
          place(new T.SphereGeometry(15,24,16),finish("#fff3d5","glow"),x,h-drop-8,z);
        } else {
          cylinder(x,h-drop-14,z,6,20,15,s.pendant || m.design.metal,s.pendant?"matte":"metal");
          cylinder(x,h-drop-15,z,18,18,1,"#ffefd0","glow");
        }
      }
    }
    const ambient=new T.HemisphereLight(0xfff8ed,0xefd2b1);
    scene.add(ambient);
    const sun=new T.DirectionalLight();
    const spread=Math.max(w,d,h);
    sun.position.set(-spread,h*.52+spread*.23,spread*Math.tan(m.design.sunAngle));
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
    const s=m.style;
    photoDetails(m);
    const {wallDetail,panel}=m.design;
    if(!s.feature && type!=="theater" && ["living","bedroom","parlor","lounge","office","dining"].includes(type)
        && wallDetail!=="slats") {
      const back=-m.depth/2;
      const h=wallDetail==="wainscot"?107:m.height-17;
      const face=wallDetail==="molding"?m.paint:panel;
      block(0,10,back+.6,m.width,h,1.2,face,"wall");
      if(wallDetail==="wainscot") block(0,115,back+2,m.width,4,4,face);
      if(wallDetail!=="paint") {
        const count=wallDetail==="wainscot"?5:3;
        const span=m.width/count;
        for(let i=0;i<count;i++) {
          const x=(i+.5)*span-m.width/2;
          for(const side of [-1,1]) {
            block(x+side*(span/2-10),22,back+1.8,2.6,h-24,1.5,face,"matte",.6);
            block(x,side===1? h-4:21,back+1.8,span-18,2.6,1.5,face,"matte",.6);
          }
        }
      }
    } else if (!s.feature && ["living","bedroom","parlor","lounge","theater"].includes(type)) {
      const dark=type==="theater";
      const span=Math.min(95,m.width*.145);
      for(const side of [-1,1]) {
        const x=side*(m.width/2-span/2);
        const back=-m.depth/2;
        block(x,10,back+.7,span,m.height-17,1.4,dark?"#29272c":m.design.walnut);
        for(let i=0;i<span/5-1;i++) {
          block(x+side*(i*5+3-span/2),10,back+2,3.5,m.height-17,2.5,dark?"#464047":m.design.wood,dark?"cloth":"oak");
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
      if(detail==="woven" && s.bookcases) {
        block(x,y,z,w,h,d,"#ebe9e4","cloth",.65);
        continue;
      }
      if(detail==="woven") {
        const rug=block(x,y,z,w,h,d,color,"rug",.65);
        const repeat=m.design.repeat;
        if(m.design.edging==="double") for(const sign of [-1,1]) {
          block(x+sign*(w/2-14),1.65,z,1,.22,d-10,m.design.secondary,"cloth");
        }
        const uv=rug.geometry.attributes.uv;
        for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*w/repeat,uv.getY(i)*d/repeat);
        continue;
      }
      if (detail==="stem" || detail==="leaf") continue;
      if (detail==="planter") {
        cylinder(x,y,z,w*.5,w*.36,h,color);
        cylinder(x,y+h-3,z,w*.52,w*.52,3,color);
        cylinder(x,y+h,z,w*.45,w*.45,.5,"#442e1c");
        const k=h/38;
        const palm=m.design.scheme==="coast" || m.design.scheme==="desert";
        const angle=m.design.rotation+(x<0?1:0);
        const spread=palm?1.26:1+.15*Math.sin(angle);
        cylinder(x,y+h,z,.6*k,2*k,46*k,"#495637");
        for(let i=0;i<18;i++) {
          const green=finish(["#577143","#6f8c4d","#365339","#557457"][i%4]);
          green.side=T.DoubleSide;
          const leaf=place(blade(k*spread*(34+7*Math.sin(i*1.3)),k*(palm?7:12+i%5),.16+i*.048),
            green,x,y+h+k*(5+i*2.36),z);
          leaf.rotation.y=angle+i*2.4;
        }
        continue;
      }
      if(detail==="armchair") {
        block(x,y,z,w,h,d,color,"cloth",8);
        block(x,y+h-3,z,w-14,10,d-10,color,"cloth",4);
        block(x+Math.sign(x)*22,y+h+8,z,16,33,d-10,color,"cloth",7);
        continue;
      }
      if(detail==="cushion" && d>w) {
        const throwPillow=place(cushion(d,h,w),finish(color,"cloth"),x,y+h/2,z);
        throwPillow.rotation.set(0,Math.PI/2,Math.sign(x)*-.18);
        continue;
      }
      if(detail==="pouf") {
        block(x,y,z,w,h,d,color,"cloth",7);
        block(x,y+h-6,z,w+1,8,d+1,color,"cloth",3);
        continue;
      }
      if(detail==="pillow" || detail==="cushion") {
        const bed=detail==="pillow";
        const face=bed?1:-Math.sign(z);
        const pillow=place(cushion(w,bed?d:h,bed?h:d),finish(color,"cloth"),
          x,y+(bed?18:16),bed?z-10:z+face*16);
        pillow.rotation.set(-.36*face,Math.sign(x)*-.08,Math.sign(x)*-.09);
        const small=place(cushion(bed?w*.72:30,bed?26:28,13),
          finish(bed?m.accent:s.sofa?m.accent:m.design.secondary,"rug"),x*(bed ? .8 : .78),y+13,z+face*(bed?12:26));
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
        block(x,y,z,w,h,d,color,s.bed?"cloth":"oak",2);
        if(s.bed) {
          if(s.feature==="tufted") {
            for(let row=0;row<4;row++) for(let i=0;i<9;i++) {
              const cx=x+(i-4)*w/10+(row%2)*4;
              place(new T.SphereGeometry(1.5,10,8),finish("#af926c"),cx,64+row*14,z+8);
            }
          }
          continue;
        }
        const count=Math.ceil(w/24);
        for(let i=0;i<count;i++) {
          block(x-w/2+(i+.5)*w/count,49,z+8,w/count-.45,h-52,8,"#bfab96","cloth",4);
        }
        continue;
      }
      if(detail==="duvet" || detail==="runner") {
        const cloth=finish(color,detail==="runner"?"rug":"cloth");
        cloth.side=T.DoubleSide;
        place(bedding(p),cloth,x,y+h,z);
        if(detail==="duvet") block(x,y,z,w-4,h-2,d-4,color,"cloth",3);
        continue;
      }
      if(detail==="nightstand") {
        for(const level of [6,27]) {
          block(x,level,z+d/2,w-3,19,3,s.nightstand || "#d9b68e",s.nightstand?"matte":"oak",1);
          block(x,level+10,z+d/2+2,13,1.5,3,m.design.metal,"metal",.7);
        }
      }
      if(detail==="print") {
        const mat=new T.MeshStandardMaterial({map:artwork,roughness:.89,color:s.prints?"#716b63":"#ffffff"});
        materials.set(p,mat);
        const g=new T.PlaneGeometry(w,h);
        const uv=g.attributes.uv;
        for(let i=0;i<uv.count;i++) {
          uv.setXY(i,(Math.round(x/47)+1+uv.getX(i))/3,(y>150? .43 : .03)+uv.getY(i)*.54);
        }
        place(g,mat,x,y+h/2,z+d/2);
        continue;
      }
      if(detail==="ottoman") {
        shadow(x,z,w*1.18,d*1.18,2.05);
        cylinder(x,y,z,w*.45,w*.41,5,m.design.walnut,"oak");
        cylinder(x,y+4,z,w*.48,w*.48,h-8,color,"rug");
        const seat=place(new T.SphereGeometry(w*.5,36,20),finish(color,"rug"),x,y+h-5,z);
        seat.scale.y=.24;
        const piping=place(new T.TorusGeometry(w*.486,.65,8,40),finish(m.design.wood,"cloth"),x,y+h-6,z);
        piping.rotation.x=Math.PI/2;
        continue;
      }
      if(detail==="sofa") {
        shadow(x,z,w*1.13,d*1.33,2.02);
        block(x,0,z,w-15,6,d-10,"#593c2c","oak");
        if(d>w) {
          block(x,y,z,w,h,d,color,"cloth",7);
          continue;
        }
        const face=-Math.sign(z);
        if(face>0 && w>=175 && (s.woodCeiling || (!s.reference && m.design.edging!=="single"))) {
          const fabric=finish(s.woodCeiling ? "#f7eddf" : m.design.secondary,"rug");
          fabric.side=T.DoubleSide;
          place(sofaThrow(Math.min(59,w*.245)),fabric,w*.119,0,z);
        }
        if(s.feature==="tufted") {
          block(x,45,z-30,w-8,54,16,color,"cloth",7);
          for(let i=-6;i<=6;i++) for(const y of [61,79,91]) {
            place(new T.SphereGeometry(1.5,8,6),finish("#595550"),i*w/15,y,z-21);
          }
        } else for(const side of [-1,1]) {
          const back=place(cushion((w-36)/2,48,22),finish(s.sofa || "#faf3e5","cloth"),
            x+side*(w-36)/4,67,z-face*16);
          back.rotation.x=-.18*face;
        }
      }
      if(detail==="pedestal") {
        cylinder(x,y,z,w*.43,w*.5,h,m.design.wood,"oak");
        cylinder(x,y,z,w*.51,w*.51,2,m.design.metal,"metal");
        continue;
      }
      if(detail==="book") {
        block(x,y,z,w,h,d,color,"matte",.45);
        block(x,y+.6,z+.35,w-1,h-1.2,d,"#e6dabe","matte",.3);
        continue;
      }
      if(detail==="coffee-table") {
        const cx=x+w*.24;
        const profile=[[.1,0],[6,0],[8,5],[7.5,10],[4,15],[3.6,20],[3,20],[3,15],[.1,14]];
        place(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),28),
          finish(m.design.ceramic,"matte"),cx,y+h,z+2);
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
      if(detail==="coffee-table" && s.round) {
        cylinder(x,y,z,42,42,h,color,"oak");
        continue;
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
          if(!s.flat) block(x,y+6,z+1,w-11,h-12,1.2,s.lower || m.design.cabinetry,s.lower || color===m.design.accent?"matte":"oak",.5);
        }
      }
      if(detail==="stool") {
        for(const dx of [-1,1]) for(const dz of [-1,1]) cylinder(x+dx*11,0,z+dz*11,1.8,2.2,h,color);
        block(x,20,z+11,24,2,2,color);
        continue;
      }
      if(detail==="seat") {
        cylinder(x,y,z,18,18,h,color,"cloth");
        continue;
      }
      if(detail==="shelf") {
        const tint=x<0?s.cookware:"#ede1ce";
        if((x<0)===(y>175)) {
          for(let i=0;i<5;i++) cylinder(x,y+4+i*2,z,12,9,2,i%2===0?"#fef9ed":m.design.ceramic);
        } else {
          cylinder(x,y+4,z,12,10,12,tint);
          cylinder(x,y+16,z,9,12,2,tint);
          cylinder(x,y+18,z,2,2,2,m.design.metal,"metal");
        }
      }
      if(detail==="glass" && s.vanity) {
        const mirror=cylinder(x,y,z,Math.min(36,w*.47),Math.min(36,w*.47),d,color,"shine");
        mirror.rotation.x=Math.PI/2;
        mirror.position.y=y+h/2;
        continue;
      }
      if(detail==="tub") {
        const outline=[[.01,0],[.72,0],[.82,4],[.96,28],[1,51],[.99,54],[.93,54],[.88,28],[.72,12],[.01,12]];
        const basin=place(new T.LatheGeometry(outline.map(([r,level])=>new T.Vector2(r,level)),64),finish(color),x,y,z);
        basin.scale.set(w/2,1,d/2);
        continue;
      }
      if(detail==="water") {
        const water=cylinder(x,y-14,z,1,1,1,color);
        water.scale.set(w*.45,1,d*.45);
        continue;
      }
      if(detail==="cooktop") {
        if(s.cookware) {
          const cx=x-w*.23;
          cylinder(cx,96,z,14,13,16,s.cookware);
          cylinder(cx,112,z,10,14,3,s.cookware);
          cylinder(cx,115,z,3,3,3,"#292728","metal");
          block(cx,107,z,35,2,4,s.cookware,"matte",.9);
          if(s.tile) {
            cylinder(x+20,96,z,15,14,13,"#ece8de");
            cylinder(x+20,109,z,11,15,3,"#ece8de");
            cylinder(x+20,112,z,3,3,4,"#989187","metal");
            block(x+20,105,z,37,2,3,"#ece8de","matte",.9);
          }
        }
        for(const dx of [-1,1]) for(const dz of [-1,1]) {
          const ring=place(new T.TorusGeometry(dx===dz?8:6,.36,6,32),
            finish("#b3aaa0","metal"),x+dx*w*.25,y+h+.32,z+dz*11);
          ring.rotation.x=Math.PI/2;
        }
      }
      if (detail==="art" && s.art) {
        block(x,y,z,w,h,d,s.art,"wall");
        continue;
      }
      if (detail==="art") {
        const mat=type==="theater" || type==="office"
          ? new T.MeshBasicMaterial({map:wallArt,toneMapped:false})
          : new T.MeshStandardMaterial({map:artwork,roughness:.86,envMapIntensity:.15});
        materials.set(p,mat);
        place(new T.PlaneGeometry(w,h),mat,x,y+h/2,z+d/2);
        continue;
      }
      const brass=color==="#caa466" || color===m.design.metal;
      if (color==="#fff1bf") {
        const base=place(new T.SphereGeometry(10,24,16),finish(m.design.ceramic,"matte"),x,y-15,z);
        base.scale.y=1.27;
        cylinder(x,y,z,12,15,h,s.bench?"#9d8c7d":"#fff1d6","cloth");
        cylinder(x,y-.4,z,14.5,14.5,1,color,"glow");
        cylinder(x,y+h,z,12,12.3,.7,m.design.metal,"metal");
        const bulb=new T.PointLight(0xffbd77,1250,110,2);
        bulb.position.set(x,y+h/2,z);
        lights.bulbs.push(bulb);
        scene.add(bulb);
        continue;
      }
      if (brass && w===d) {
        cylinder(x,y,z,w/2,w/2,h,m.design.metal,"metal");
        continue;
      }
      // Table and chair legs can be just as narrow as a bottle neck.
      if(detail==="bottle" || detail==="neck") {
        const bottle=cylinder(x,y,z,w/2,w/2,d,color,brass?"metal":"shine");
        bottle.rotation.x=Math.PI/2;
        bottle.position.y=y+h/2;
        continue;
      }
      const wood=[m.design.wood,m.design.walnut,"#53342c"].includes(color);
      const fabric=(soft && !wood && y<116 && w>9 && d>=10 && h<=60);
      const counter=detail==="counter" || (type==="kitchen" || m.wet) && w>48 && h<=7 && d>32 && color==="#fbf9ef";
      const appliance=brass||["#9ea8ae","#939fa4","#293339"].includes(color);
      const material=detail==="screen" || detail==="glass"?"shine":appliance?"metal":counter?(s.lower?"quartz":"stone"):fabric?"cloth":wood?"oak":"matte";
      block(x,y,z,w,h,d,color==="#caa466"?m.design.metal:color,material,fabric?Math.min(8,h*.41):m.wet?4:1.1);
      if(type==="kitchen" && h===89) {
        if(s.tile) {
          garden(x-w*.26,124,z-24,w*.29,57);
          for(const side of [-1,1]) block(x-w*.26+side*w*.145,94,z-21,4,57,5,"#f8f8f2");
        }
        block(x,94,z-29,w,56,3,s.splash || "#ece7dc",s.splash?"matte":"stone");
        if(s.tile) for(let dy=1;dy<6;dy++) block(x,94+dy*9,z-27,w,.55,1,"#bfb8b2");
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
        if(!s.island) for (let i=0;i<Math.floor(w/4);i++) block(x-w/2+2+i*4,5,z+d/2,2,82,2,color,"matte",.8);
        if(s.oakTower || s.shelves || s.tile) continue;
        const bowlX=x+w*.24;
        cylinder(bowlX,94,z,17,8,9,"#faf3e2");
        for(let i=0;i<5;i++) {
          place(new T.SphereGeometry(4.3,16,10),finish(i%2?"#b54121":"#c7af38"),bowlX+Math.cos(i*1.26)*8,103,z+Math.sin(i*1.26)*8);
        }
      }
      if(type==="kitchen" && h===68 && !s.flat) {
        block(x,y+6,z+d/2+1,w-9,h-12,2,color,"matte",1);
        block(x,y+3,z+d/2+2,16,1.5,2,m.design.metal,"metal");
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
    door=plan.doors[index];
    printArt(print,m.design);
    artwork.needsUpdate=true;
    weaveTile(clothTile,m.design);
    pattern.needsUpdate=true;
    hall=buildHall(plan,index,{oak,pattern,wallArt,materials});
    room.add(hall.group);
    architecture(m,type);
    furnish(m,type);
    prepareMaps();
    renderer.shadowMap.needsUpdate=true;
    setEvening(evening);
  }
  function draw(view) {
    if (!scene) return;
    updateMaps();
    camera.position.set(view.x,view.eye,view.z);
    camera.rotation.set(view.pitch,view.yaw,0,"YXZ");
    // Preserve the photo composition on wide screens and allow extra
    // vertical space for portrait screens and walking through doors.
    const base=Math.max(56,Math.min(88,76-(camera.aspect-1)*15));
    const fov=view.fov && view.x<door.edge ? Math.min(91,view.fov+Math.max(0,1.7-camera.aspect)*29) : base;
    if (camera.fov!==fov) {
      camera.fov=fov;
      camera.updateProjectionMatrix();
    }
    renderer.render(scene,camera);
  }
  return {build,draw,setEvening};
}
