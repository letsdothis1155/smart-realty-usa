// Hand-matched to the demo gallery. These describe visible finishes and
// furniture cues only. All dimensions still come from the estimated model.
const living=(sofa,accent,rug,feature,options={})=>({
  wall:"#f4f1ea",floor:"#d3ad80",sofa,accent,rug,feature,...options
});
const kitchen=(lower,splash,island,options={})=>({
  lower,splash,island,wall:"#f5f3ef",upper:"#faf9f6",floor:"#e4d4bf",
  stool:"#282930",pendant:"#303234",...options
});
const finishes={
  "g-02":{feature:"loft-dining",wall:"#f5f5f1",floor:"#c4b2a6",accent:"#373b40",rug:"#d1c9bf",table:"#413832",frame:"#22252b"},
  "g-12":{feature:"garden-dining",wall:"#e7dcca",floor:"#c89766",accent:"#5f493b",rug:"#c39e76",table:"#704934",frame:"#fff7e9"},
  "g-01":living("#c08c64","#f1e6d4","#c2bbb0","corner",{chaise:true,frame:"#211e1c",floor:"#bfb8ad",stone:true,woodCeiling:true}),
  "g-03":living("#979da0","#34383b","#a59e96","media",{wall:"#dfe2e4",floor:"#88654e",frame:"#e9e8e6",table:"#26272a",sideSofa:-1,twinWindows:true,bookcases:true,round:true}),
  "g-04":living("#e2e1df","#aaa9a6","#ecebe6","fireplace",{frame:"#ffffff",floor:"#aa8262",table:"#faf8ef",bay:true}),
  "g-06":living("#eee5d7","#cab097","#ddd3c7","hearth",{beams:true,frame:"#272527"}),
  "g-07":living("#aeaba2","#ab6339","#c6bba1","panorama",{wall:"#dcd1bd",frame:"#523522",clerestory:true,table:"#a96939"}),
  "g-08":living("#e8dfd1","#bcab97","#c8b89b","gallery",{chaise:true,frame:"#fbf9f4",round:true,clock:true}),
  "g-11":living("#c9b99f","#1d8d92","#ded7c9","corner",{frame:"#f7f1e6",floor:"#eadfc9",sideSofa:-1,stone:true}),
  "g-13":living("#baaaa1","#ddd1c6","#beb5ab","landscape",{wall:"#f3ebdf",floor:"#c49665",sideSofa:1}),
  "g-15":living("#e8e1cc","#087887","#d7d5cc","paired-lamps",{floor:"#edcea2",art:"#79bdc4"}),
  "g-20":living("#a42535","#cb4351","#e9ddc8","studio",{floor:"#eccda8",frame:"#ffffff",bay:true,compact:true}),
  "g-22":living("#a5a3a3","#00868d","#868787","tufted",{frame:"#ffffff",wall:"#ebe9e4"}),
  "mansion-5":living("#e9e7e3","#b88b53","#a5a29f","walnut",{chaise:true,round:true,sideSofa:-1,frame:"#242429",floor:"#ead7bd"}),
  "listing-11":living("#aab4c5","#314464","#e8e4dc","corner",{frame:"#232a30",floor:"#e6c79c",stairs:true}),
  "listing-12":living("#aba99b","#788657","#d8cfb9","plants",{round:true,compact:true,frame:"#f5efd9"}),
  "listing-13":living("#b98152","#3a3127","#e2d8c7","gallery",{floor:"#cfb088",frame:"#e0c795",sideSofa:1,prints:true,round:true}),
  "listing-21":living("#093d6c","#e7dfcb","#e5d5b7","media",{frame:"#fffbf1",floor:"#d7aa71",cabinet:"#f8f4ee",sideSofa:-1,bay:true}),
  "g-16":kitchen("#eeeee9","#e9e9e4","#f9f7f3",{tile:true,stool:"#c6ac81",cookware:"#699d92"}),
  "g-17":kitchen("#faf8f4","#f6f3ed","#f6f3ed",{shelves:true,cookware:"#b52020",floor:"#dec095"}),
  "g-18":kitchen("#efefec","#777575","#e5e4de",{wall:"#b0afb3",cookware:"#dc6929",counter:"#aba9a6",flat:true,wallOven:true,lamps:0}),
  "g-21":kitchen("#f5f4f0","#29292d","#fffefd",{floor:"#bc9171",fridgeLeft:true,flat:true,microwave:true}),
  "g-23":kitchen("#faf5e9","#998575","#ebeadf",{stool:"#373e41",pendant:"#efddbc",floor:"#e1ba90",globe:true}),
  "listing-19":kitchen("#bb885b","#ebe5d8","#f6f2ed",{upper:"#fafafa",counter:"#fffdf9",oakTower:true,floor:"#dfb081",stool:"#c49b70",stools:4,lamps:3,flat:true}),
  "g-19":{feature:"tufted",wall:"#d5c3ab",floor:"#bfb5ae",carpet:true,bed:"#e5decf",linen:"#d9d6ce",accent:"#84736c",nightstand:"#423833",bench:true,frame:"#faf4e8"},
  "g-24":{feature:"panel",wall:"#f5ecde",floor:"#d5a578",bed:"#f7f2eb",linen:"#faf6ef",accent:"#d3b89c",nightstand:"#a5774c",frame:"#fff6ec"},
  "g-09":{feature:"slate",wall:"#888789",floor:"#58575b",vanity:"#393b40",metal:"#212328",frame:"#24262b"}
};

export function finishFor(home,room) {
  const profile=r=>r?.photo && finishes[r.photo.split("/").pop().replace(/\.jpg$/,"")];
  const exact=profile(room);
  if(exact) return {...exact,reference:room.photo};
  const similar=profile(home.rooms.find(r=>r.type===room.type && r.photo));
  if(similar) return {...similar};
  const family=profile(home.rooms.find(r=>r.type==="living")) || profile(home.rooms.find(r=>r.photo));
  if(!family || ["cellar","theater","lounge","garage"].includes(room.type)) return {};
  return {floor:family.floor,wall:family.wall,accent:family.accent,frame:family.frame};
}
