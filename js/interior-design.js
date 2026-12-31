// Whole-home finishes are stable across visits, sorting and room changes.
// The reference profile in room-finishes still owns all photographed details.
const schemes = {
  desert: ["#f2e9dc","#b37850","#7a4a30","#edd6bb","#b35e3a","#78784a","#9c654b","#dfab63"],
  coast:  ["#f2f3ed","#d9b687","#846449","#d6e3df","#397982","#54839a","#a67149","#6b918c"],
  lodge:  ["#e8e1d6","#bb9167","#6b4633","#d4bea0","#365447","#8a4133","#86744c","#414d56"],
  loft:   ["#e1dfdc","#ad8159","#5f4231","#ccbfb2","#2d4655","#a44b2a","#626c57","#345f61"],
  manor:  ["#f3eee5","#bc986e","#634637","#d4c2af","#2a4d4d","#825164","#486489","#906f41"],
  garden: ["#f6f2e8","#c39a70","#81583d","#e7d5c1","#628065","#5b7598","#a86a60","#757f58"],
  modern: ["#ecebea","#c4a47e","#624331","#cfc9bf","#434f50","#34566c","#906039","#424955"]
};
const originalHomes=[
  "modern","modern","desert","modern","manor","manor","desert","manor",
  "garden","desert","garden","coast","coast","garden","lodge","coast",
  "lodge","loft","manor","loft","loft","desert","manor","manor"
];
const byStyle={lodge:"lodge",villa:"desert",condo:"modern",ranch:"garden",
  house:"modern",porch:"garden",town:"manor",loft:"loft"};
const scenery={
  forest:"forest_grove",meadow:"meadow_2",skyline:"hotel_rooftop_balcony",
  shore:"coastal_dusk_aerial",ridge:"kiara_1_dawn"
};
function outlook(home,scheme) {
  if(scheme==="coast" || home.state==="HI" ||
    (home.style==="condo" && ["FL","CA","VA"].includes(home.state))) return "shore";
  if(home.style==="condo" || scheme==="loft" || home.id==="sr-023") return "skyline";
  if(scheme==="lodge") return "forest";
  if(["sr-001","sr-008","sr-009"].includes(home.id)) return "meadow";
  if(["NV","AZ","NM","UT"].includes(home.state)) return "ridge";
  return "meadow";
}
function numberFor(key) {
  let n=2166136261;
  for(const c of key) n=Math.imul(n^c.charCodeAt(0),16777619);
  return n>>>0;
}
export function designFor(home,room) {
  const scheme=originalHomes[Number(home.id.slice(3))-1] || byStyle[home.style] || "modern";
  const view=outlook(home,scheme);
  const n=numberFor(home.id);
  const [wall,wood,walnut,linen,...colors]=schemes[scheme];
  const pick=(options,shift)=>options[(n>>>shift)%options.length];
  const guest=room.index>1 ? room.index-1 : 0;
  const accent=colors[(n+guest)%4];
  const lamp=pick({
    modern:["orbit","drum","opal"],desert:["linen","drum","opal"],garden:["linen","opal","drum"],
    coast:["linen","opal","orbit"],manor:["drum","orbit","opal"],loft:["orbit","cone","drum"],
    lodge:["cone","linen","drum"]
  }[scheme],5);
  return {
    scheme,wall,wood,walnut,linen,accent,lamp,
    secondary:colors[(n+guest+1)%4],
    metal:pick(["#bc935a","#373538","#b98156","#97886f"],3),
    curtain:pick([linen,"#faf5ed","#e8dfce","#d1c6b5"],13),
    textile:["stripe","lozenge","plaid","arch","border"][(guest+(n>>>9))%5],
    edging:pick(["single","double","wide"],17),
    table:pick(["trestle","drum","plinth","legs"],11),
    cabinetry:pick([walnut,accent,"#e8dfd1",wood],7),
    wallDetail:pick(["molding","slats","paint","wainscot"],15),
    panel:pick([accent,walnut,linen,wall],21),
    ceramic:pick(["#e9dfc8",accent,wood,"#3b3937"],24),
    landscape:scenery[view],
    rotation:((n>>>12)%360)*Math.PI/180,
    // Change the size of the weave in physical units, even on similar rugs.
    repeat:32+((n>>>18)%23),
    sunAngle:((n>>>6)%75-37)*Math.PI/180
  };
}
