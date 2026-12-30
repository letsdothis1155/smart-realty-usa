// Values use the walkthrough's centimetre scale. Windowless spaces rely on fixtures.
export function lightingFor(model,type,evening) {
  const {windows,width,depth}=model;
  const scale=Math.min(1.5,Math.max(.55,width*depth/245000));
  const activity=type==="theater" ? .52 : type==="cellar" ? 1.18 : 1;
  return {
    sky:evening ? .14 : 1.65,
    ambient:evening ? (windows ? .33 : .48) : (windows ? 1.04 : .87),
    sun:windows ? (evening ? .13 : 3.9) : 0,
    fill:windows ? (evening ? 9400 : 81000) : 0,
    screen:type==="theater" ? 100000 : 0,
    pendant:(evening ? 74000 : windows ? 20500 : 58000)*scale*activity,
    table:evening?5600:1450,
    wall:(evening?14500:windows?2300:8200)*activity,
    environment:evening ? .28 : windows ? 1 : .52
  };
}
