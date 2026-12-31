"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const vm = require("node:vm");

const root = path.join(__dirname,"../..");
const ctx = { window:{} };
for (const file of ["listings","demo-homes","demo-search"]) {
  vm.runInNewContext(fs.readFileSync(path.join(root,"js",file+".js"),"utf8"),ctx);
}
const homes = Array.from(ctx.window.SRU_PROPERTIES);
const search = ctx.window.SRUSearch;
const results = q => search.filterListings(homes,search.parseQuery(q));

test("all states and DC are searchable by name and code without unrelated results", () => {
  assert.equal(Object.keys(search.states).length,51);
  assert.equal(new Set(homes.map(p=>p.id)).size,homes.length);
  assert.equal(results("").length,homes.length);
  for (const [code,name] of Object.entries(search.states)) {
    const expected = homes.filter(p => p.state===code).map(p=>p.id);
    assert.ok(expected.length,code);
    for (const q of [code,name,code.toLowerCase()]) assert.deepEqual(results(q).map(p=>p.id),expected,q);
  }
});

test("city, ZIP, title and combined filters work on the sample inventory", () => {
  for (const home of homes) {
    for (const q of [home.location,home.title,home.city+", "+home.state]) assert.ok(results(q).includes(home),q);
    const zip=home.location.match(/\d{5}/)?.[0];
    if (zip) assert.ok(results(zip).includes(home),zip);
  }
  assert.equal(results("00000").length,0);
  assert.equal(results("Portland, KY").length,0);
  assert.deepEqual(results("Portland, ME").map(p=>p.state),["ME"]);
  assert.deepEqual(results("3 bedroom houses under 250k near Greensboro").map(p=>p.city),["Greensboro"]);
  assert.equal(results("in Los Angeles").length,1);
  assert.ok(results("NYC").length);
});

test("a room search only offers homes with that space and can be combined with location", () => {
  for (const name of search.roomNames) {
    const expected = homes.filter(p => p.rooms.some(r => r.type === name.toLowerCase() || (name === "Home office" && r.type === "office") || r.label.replace(/ \d+$/, "") === name));
    assert.deepEqual(results(name).map(p=>p.id),expected.map(p=>p.id),name);
  }
  assert.deepEqual(results("California homes with a wine cellar").map(p=>p.id),["sr-003"]);
  assert.deepEqual(results("Office loft in Austin").map(p=>p.id),["sr-011"]);
  assert.equal(results("home theater in Maine").length,0);
  assert.equal(search.matchingRoom(results("theater in Las Vegas")[0],"theater").id,"theater");
});

test("each tour has the listing's bed and bath counts, valid photos and a working return URL", () => {
  for (const home of homes) {
    const count = type => home.rooms.filter(r=>r.type===type).length;
    assert.equal(count("bedroom"),home.beds);
    assert.equal(count("bathroom")+count("powder")*.5,home.baths);
    assert.equal(new Set(home.rooms.map(r=>r.id)).size,home.rooms.length);
    assert.equal(home.status,"demo");
    const link = new URL(search.roomSimulatorHref(home,{from:"/?q=KY#listings"}),"https://example.org");
    assert.equal(link.searchParams.get("listing"),home.id);
    assert.equal(link.searchParams.get("from"),"/?q=KY#listings");
    for (const img of home.images) assert.ok(fs.existsSync(path.join(root,img)),img);
    for (const room of home.rooms) if (room.photo) assert.ok(home.images.includes(room.photo));
  }
  const has = (id,room) => homes.find(p=>p.id===id).rooms.some(r=>r.id===room);
  assert.ok(has("sr-003","cellar") && !has("sr-003","theater"));
  assert.ok(has("sr-001","theater") && !has("sr-001","cellar"));
  assert.ok(has("sr-011","office") && has("sr-019","parlor"));
});

test("every piece fits the estimated shell and rooms use different geometry", async () => {
  const {modelFor}=await import("../../js/room-model.js");
  const shapes = new Map();
  for (const home of homes) {
    let floorArea = 0;
    for (const room of home.rooms) {
      const {width,depth,height,pieces}=modelFor(home,room);
      assert.ok(pieces.length>0,room.type);
      shapes.set(room.type,JSON.stringify(pieces));
      if (room.type!=="garage") floorArea+=width*depth;
      for (const p of pieces) {
        assert.ok(p.w>0 && p.h>0 && p.d>0);
        assert.ok(p.y>=0 && p.y+p.h<=height);
        assert.ok(Math.abs(p.x)*2+p.w<=width+.001,home.id+room.id);
        assert.ok(Math.abs(p.z)*2+p.d<=depth+.001,home.id+room.id);
      }
    }
    assert.ok(floorArea<=home.sqft*929.0304);
  }
  assert.ok(shapes.size>=12);
  assert.equal(new Set(shapes.values()).size,shapes.size);
});

test("every room has an unobstructed entry, with movement bounded by walls and furniture", async () => {
  const {modelFor}=await import("../../js/room-model.js");
  const {canStand,startingView,move}=await import("../../walk/motion.mjs");
  for (const home of homes) for (const room of home.rooms) {
    const model=modelFor(home,room);
    const view=startingView(model);
    assert.ok(canStand(model,view.x,view.z,view.radius),home.id+room.id);
    assert.ok(!canStand(model,model.width/2,0));
    const initial = {...view};
    let travelled=0;
    for (const [f,r] of [[1,0],[0,1],[-1,0],[0,-1]]) {
      for (let i=0;i<75;i++) {
        move(model,view,f,r,.05);
        travelled=Math.max(travelled,Math.hypot(initial.x-view.x,initial.z-view.z));
        assert.ok(canStand(model,view.x,view.z,view.radius),room.id);
      }
    }
    assert.ok(travelled>1,home.id+room.id);
  }
});

test("cellar furniture retains all twelve legs and each bottle has a matching neck", async () => {
  const {modelFor}=await import("../../js/room-model.js");
  const villa=homes.find(p=>p.id==="sr-003");
  const { pieces }=modelFor(villa,villa.rooms.find(r=>r.type==="cellar"));
  const bottles=pieces.filter(p=>p.detail==="bottle");
  const necks=pieces.filter(p=>p.detail==="neck");
  assert.equal(bottles.length,70);
  assert.equal(necks.length,bottles.length);
  assert.equal(pieces.filter(p=>p.y===0 && p.w===6 && p.d===6 && !p.detail).length,12);
  for(const p of bottles) {
    assert.ok(necks.some(n=>p.x===n.x && p.y+p.h/2===n.y+n.h/2 && n.z>p.z));
  }
  const theaters=results("home theater");
  assert.equal(new Set(theaters.map(p=>p.image)).size,theaters.length);
});

test("light presets follow the windows and fixtures in every walkthrough", async () => {
  const {lightingFor}=await import("../../walk/lighting.mjs");
  const {modelFor}=await import("../../js/room-model.js");
  for(const home of homes) for(const room of home.rooms) {
    const model=modelFor(home,room);
    const day=lightingFor(model,room.type,false);
    const night=lightingFor(model,room.type,true);
    for(const level of [day,night]) {
      assert.ok(Object.values(level).every(n=>Number.isFinite(n) && n>=0));
      assert.equal(level.sun>0,model.windows);
      assert.equal(level.fill>0,model.windows);
      assert.equal(level.screen>0,room.type==="theater");
    }
    assert.ok(day.ambient>night.ambient && day.sky>night.sky);
    assert.ok(night.table>day.table && night.wall>day.wall);
  }
});

test("each bed has fitted bedding and each sofa has its own cushions", async () => {
  const {modelFor}=await import("../../js/room-model.js");
  const {bedding,cushion,blade}=await import("../../walk/fabrics.js");
  const samples=new Map();
  for(const home of homes) for(const room of home.rooms) {
    const {pieces}=modelFor(home,room);
    const parts=name=>pieces.filter(p=>p.detail===name);
    if(room.type==="bedroom") {
      const [bed]=parts("bed-base");
      assert.equal(parts("pillow").length,2);
      for(const name of ["duvet","runner"]) {
        assert.equal(parts(name).length,1);
        const [layer]=parts(name);
        assert.ok(Math.abs(layer.w-bed.w)<=4);
        assert.ok(Math.abs(layer.z-bed.z)+layer.d/2<=bed.d/2+.001);
        samples.set(name+layer.w,layer);
      }
    }
    if(["living","lounge","parlor"].includes(room.type)) {
      assert.ok(parts("sofa").length>0);
      assert.equal(parts("cushion").length,2*parts("sofa").length);
    }
  }
  const meshes=[cushion(37,33,16),blade(40,13,.64),...Array.from(samples.values(),bedding)];
  for(const mesh of meshes) {
    for(const key of ["position","normal","uv"]) assert.ok(mesh.attributes[key].array.every(Number.isFinite));
    mesh.computeBoundingBox();
    assert.ok(!mesh.boundingBox.isEmpty());
    mesh.dispose();
  }
});

test("opening the walkthrough file launches the live room without forwarding local paths", () => {
  const html=fs.readFileSync(path.join(root,"walk/index.html"),"utf8");
  const boot=html.match(/<script id="boot">([\s\S]*?)<\/script>/)[1];
  const script=new vm.Script(boot);
  function launch(search) {
    let target;
    const elements={loading:{},resume:{}};
    const location={protocol:"file:",pathname:"/private/local/walk/index.html",search,
      replace(url){ target=url; }};
    script.runInNewContext({location,URLSearchParams,document:{getElementById:id=>elements[id]}});
    assert.equal(elements.resume.href,target);
    assert.equal(elements.resume.hidden,false);
    return target;
  }
  const base="https://smartrealty.us/walk/?listing=";
  assert.equal(launch(""),base+"sr-001");
  assert.equal(launch("?listing=bad/path&room=//elsewhere"),base+"sr-001");
  for(const home of homes) {
    const room=home.rooms.at(-1).id;
    const search="listing="+home.id+"&room="+room;
    assert.equal(launch("?"+search+"&from=private&extra=unused"),"https://smartrealty.us/walk/?"+search);
  }
});

test("guided walks reach adjoining rooms and return without cutting through furniture", async () => {
  const {modelFor}=await import("../../js/room-model.js");
  const {floorPlan,startingView,routeTo,advance,canStand}=await import("../../walk/motion.mjs");
  for(const home of homes) {
    const plan=floorPlan(home.rooms.map(r=>modelFor(home,r)));
    for(const [i,d] of plan.doors.entries()) {
      const name=home.id+"/"+home.rooms[i].id;
      assert.ok(d.span>=80,name);
      for(const target of [i-1,i+1]) {
        if(!plan.doors[target]) continue;
        let current=i;
        const view=startingView(d.model);
        for(const dest of [target,i]) {
          const route=routeTo(plan,current,view,dest);
          assert.ok(route?.length,name);
          let inHall=false;
          for(let frame=0;route.length && frame<1500;frame++) {
            current=advance(plan,current,view,route,.05);
            const room=plan.doors[current];
            if(view.x>room.edge) inHall=true;
            if(view.x<=room.edge-view.radius) assert.ok(canStand(room.model,view.x,view.z,view.radius),name);
          }
          assert.equal(current,dest,name);
          assert.equal(route.length,0,name);
          assert.ok(inHall,name);
          assert.ok(Math.abs(view.x-plan.doors[dest].edge+46)<.1,name);
          assert.ok(Math.abs(view.z-plan.doors[dest].z)<.1,name);
        }
      }
    }
  }
});

test("manual movement crosses a doorway in both directions but stops at solid walls", async () => {
  const {modelFor}=await import("../../js/room-model.js");
  const {floorPlan,walk,toHall,passage}=await import("../../walk/motion.mjs");
  for(const home of homes) {
    const plan=floorPlan(home.rooms.map(r=>modelFor(home,r)));
    const a=plan.doors[0];
    const view={x:a.edge-46,z:a.z,radius:14,yaw:-Math.PI/2};
    for(const z of [a.z-a.span/2,a.z+a.span/2]) {
      assert.equal(passage(plan,0,{x:a.edge,z}),-1);
    }
    let index=0;
    for(const dest of [1,0]) {
      for(let i=0;i<42;i++) {
        const before=toHall(plan,index,view);
        index=walk(plan,index,view,1,0,.05);
        const after=toHall(plan,index,view);
        assert.ok(Math.hypot(after.x-before.x,after.z-before.z)<7.26);
      }
      assert.equal(index,dest,home.id);
      view.yaw+=Math.PI;
    }
  }
});

test("the live map places each visitor inside the correct room and keeps hallway bearings", async () => {
  const {modelFor}=await import("../../js/room-model.js");
  const {floorPlan,startingView,fromHall}=await import("../../walk/motion.mjs");
  const {mapLayout}=await import("../../walk/floor-map.js");
  for(const home of homes) {
    const plan=floorPlan(home.rooms.map(r=>modelFor(home,r)));
    const layout=mapLayout(plan);
    for(const [i,door] of plan.doors.entries()) {
      const room=layout.rooms[i];
      const pos=layout.position(i,startingView(door.model));
      assert.ok(pos.x>=room.x && pos.x<=room.x+room.w && pos.y>=room.y && pos.y<=room.y+room.h);
      assert.ok(room.x>=0 && room.x+room.w<=320 && room.y+room.h<=layout.height);
      assert.ok(room.door>room.y && room.door<room.y+room.h);
      const point=fromHall(plan,i,{x:0,z:door.center});
      const atDoor=layout.position(i,{...point,yaw:door.dir>0?0:Math.PI});
      assert.ok(Math.abs(atDoor.x-160)<.01 && Math.abs(atDoor.y-room.door)<.01);
      assert.ok(Math.abs(atDoor.angle)<.01);
      if(i>1) assert.ok(room.y>=layout.rooms[i-2].y+layout.rooms[i-2].h);
    }
  }
});

test("room finishes follow the listing's own photos and never label an unpictured room as photographed", async () => {
  const {modelFor}=await import("../../js/room-model.js");
  const seen=new Map();
  for(const home of homes) for(const room of home.rooms) {
    const {style}=modelFor(home,room);
    assert.equal(style.reference || "",room.photo,home.id+" "+room.id);
    if(!room.photo) continue;
    assert.ok(home.images.includes(style.reference));
    if(seen.has(room.photo)) assert.deepEqual(style,seen.get(room.photo));
    seen.set(room.photo,style);
  }
  const gallery=n=>seen.get("images/gallery/g-"+String(n).padStart(2,"0")+".jpg");
  assert.equal(gallery(1).chaise,true);
  assert.equal(gallery(6).feature,"hearth");
  assert.equal(gallery(9).feature,"slate");
  assert.equal(gallery(17).shelves,true);
  assert.equal(gallery(19).bench,true);
  assert.equal(gallery(21).fridgeLeft,true);
  assert.equal(gallery(24).feature,"panel");
  assert.equal(new Set(Array.from(seen.values(),style=>JSON.stringify({...style,reference:null}))).size,seen.size);
});

test("the demo homes have distinct, repeatable interiors and coordinated rooms",async()=>{
  const {modelFor}=await import("../../js/room-model.js");
  const details=new Set(), furniture=new Set(), landscapes=new Set();
  for(const home of homes) {
    const living=home.rooms.find(r=>r.type==="living");
    const {design:d,pieces}=modelFor(home,living);
    // Compare visible choices, excluding identifiers, orientation and dimensions.
    const key=[d.scheme,d.metal,d.lamp,d.table,d.textile,d.edging,d.ceramic,d.curtain].join("|");
    assert.ok(!details.has(key),home.id);
    details.add(key);
    furniture.add(JSON.stringify(pieces));
    landscapes.add(d.landscape);
    assert.deepEqual(modelFor(home,living).design,d);
    for(const room of home.rooms) {
      const m=modelFor(home,room);
      assert.equal(m.design.landscape,d.landscape);
      assert.equal(m.design.scheme,d.scheme);
      assert.equal(m.design.metal,d.metal);
      assert.equal(m.design.rotation,d.rotation);
      for(const p of m.pieces) assert.match(p.color,/^#[0-9a-f]{6}$/i,home.id+" "+room.id);
    }
  }
  assert.equal(furniture.size,homes.length);
  assert.equal(landscapes.size,5);
  for(const file of landscapes) assert.ok(fs.existsSync(path.join(root,"walk","panoramas",file+".jpg")));
});

test("sofa throws reach from the seat over the leading edge without hitting the floor",async()=>{
  const {sofaThrow}=await import("../../walk/fabrics.js");
  for(const w of [43,51,59]) {
    const mesh=sofaThrow(w);
    mesh.computeBoundingBox();
    const {min,max}=mesh.boundingBox;
    assert.ok(max.y>=45 && min.y>0 && min.y<14 && max.z>42);
    for(const key of ["position","normal","uv"]) assert.ok(mesh.attributes[key].array.every(Number.isFinite));
  }
});

test("every gallery interior opens a single room with a photo-specific, walkable camera", async()=>{
  const {modelFor}=await import("../../js/room-model.js");
  const {startingView,canStand}=await import("../../walk/motion.mjs");
  const outdoor=new Set(["g-05.jpg","g-10.jpg","g-14.jpg"]);
  for(const home of homes) {
    const refs=home.rooms.filter(room=>room.photo);
    assert.ok(refs.length,home.id);
    assert.equal(new Set(refs.map(r=>r.photo)).size,refs.length);
    for(const path of home.images) {
      if(path===home.image || outdoor.has(path.split("/").pop())) continue;
      assert.ok(refs.some(r=>r.photo===path),home.id+" "+path);
    }
    for(const room of refs) {
      const model=modelFor(home,room);
      const view=startingView(model);
      assert.ok(view.fov>=40 && view.fov<=75,home.id+" "+room.id);
      assert.ok(canStand(model,view.x,view.z,view.radius));
    }
  }
});

test("the gallery wall, facing seating and kitchen fixtures follow the selected reference", async()=>{
  const {modelFor}=await import("../../js/room-model.js");
  const parts=(id,room,detail)=>{
    const home=homes.find(h=>h.id===id);
    return modelFor(home,home.rooms.find(r=>r.id===room)).pieces.filter(p=>p.detail===detail);
  };
  assert.equal(parts("sr-013","living","print").length,16);
  assert.equal(parts("sr-003","living","sofa").length,2);
  assert.equal(parts("sr-013","living","armchair").length,2);
  assert.ok(parts("sr-003","living","sofa")[0].x<0);
  assert.equal(parts("sr-019","kitchen","stool").length,4);
  assert.equal(parts("sr-002","kitchen","appliance").length,2);
  assert.equal(parts("sr-001","kitchen","cooktop")[0].z,parts("sr-001","kitchen","counter").at(-1).z);
});
