import {designFor} from "./interior-design.js?v=decor1";
import {finishFor} from "./room-finishes.js?v=roommatch2";

// Dimensions are design estimates in centimeters, never measured from an exterior.
// Allocate an area budget to the entire room list, reserving space for circulation.
const sizes = {
  living:[27,1.26], kitchen:[17,1.23], dining:[15,1.15], bedroom:[12,1.06],
  bathroom:[6,1.1], powder:[3,0.84], office:[12,1.17], theater:[29,1.15],
  garage:[38,1.12], cellar:[15,1.2], lounge:[23,1.3], parlor:[17,1.18], ballroom:[63,1.38],
};
function weight(home,r) {
  if (r.type === "bedroom" && (r.index === 1 || (home.id === "sr-002" && r.index === 2))) return 18;
  if (r.type === "bathroom" && r.index === 1) return 8;
  if (r.type === "garage" && home.id === "sr-017") return 55;
  return sizes[r.type][0];
}

export function modelFor(home, room) {
  const seed = [...home.id].reduce((n,c) => n + c.charCodeAt(0), 0);
  const type = room.type;
  const sum = home.rooms.reduce((n,r) => n + (r.type === "garage" ? 0 : weight(home,r)), 0);
  const scale = type === "garage" ? 1 : Math.min(1.78, home.sqft * .092903 * .79 / sum);
  const area = weight(home,room) * scale;
  const aspect = sizes[type][1] + ((seed + room.index * 3) % 7 - 3) * .035;
  const width = Math.round(100 * Math.sqrt(area * aspect));
  const depth = Math.round(100 * Math.sqrt(area / aspect));
  const height = home.sqft > 4200 ? 315 : home.style === "loft" ? 300 : 263;
  const style=finishFor(home,room);
  const design=designFor(home,room);
  const {wall:baseWall,wood,walnut,accent:baseAccent,linen:baseLinen}=design;
  const wall=style.wall || baseWall,accent=style.reference && style.accent || baseAccent;
  const linen=style.linen || style.rug || baseLinen;
  const wet = type === "bathroom" || type === "powder";
  const dark = type === "theater" || type === "cellar" || type === "lounge";
  const floor = (wet && !style.vanity ? null : style.floor) || (wet ? "#c1c6c4" : type === "garage" ? "#a6abae" : dark ? "#795340" : wood);
  const paint = dark ? "#3d414d" : wall;
  const cabinetry=style.lower || design.cabinetry;
  const pieces = [];
  const left = -width/2, back = -depth/2, right = -left, front = -back;
  const white = "#fbf9ef", iron = "#293339", brass = "#caa466", pale = "#dfdbd1";
  // Positions describe the footprint center and bottom edge, Y up.
  function box(x,y,z,w,h,d,color,detail="") {
    pieces.push({x,y,z,w,h,d,color,detail});
  }
  function table(x,z,w,d,h,color,detail) {
    box(x,h-6,z,w,6,d,color,detail);
    if(detail==="coffee-table" && style.bookcases) {
      for(const dx of [-1,1]) for(const dz of [-1,1]) box(x+dx*25,0,z+dz*25,3,h-6,3,iron);
      return;
    }
    if(detail==="coffee-table" && (style.round || design.table==="drum")) {
      box(x,0,z,47,h-6,47,walnut,"pedestal");
      return;
    }
    if(detail==="coffee-table" && design.table==="plinth") {
      box(x,0,z,w-16,h-6,d-14,walnut,"plinth");
      return;
    }
    if(detail==="coffee-table" && design.table==="trestle") {
      for(const sign of [-1,1]) box(x+sign*w*.32,0,z,6,h-6,d-10,walnut);
      return;
    }
    for (const dx of [-1,1]) for (const dz of [-1,1]) box(x+dx*(w/2-7),0,z+dz*(d/2-7),6,h-6,6,walnut);
  }
  function chair(x,z,face) {
    table(x,z,44,44,46,linen);
    box(x,43,z+face*20,44,44,6,accent);
  }
  function rug(x,z,w,d) {
    box(x,0,z,w,1.6,d,linen,"woven");
    for (const side of [-1,1]) box(x+side*(w/2-9),1.6,z,design.edging==="wide"?5:2,.4,d-10,accent);
  }
  function sofa(x,z,w,face) {
    box(x,5,z,w,28,83,style.sofa || linen,"sofa");
    box(x,31,z+face*36,w,50,17,style.sofa || pale);
    for (const side of [-1,1]) {
      box(x+side*(w/2-9),24,z,18,38,83,style.sofa || pale);
      box(x+side*(w-36)/4,33,z-face*8,(w-40)/2,12,61,style.sofa || white);
      box(x+side*(w/2-42),45,z+face*16,37,33,16,side===1 || style.reference ? accent : design.secondary,"cushion");
    }
  }
  function plant(x,z,y=0,k=1) {
    box(x,y,z,32*k,38*k,32*k,pale,"planter");
    box(x,y+38*k,z,5*k,59*k,5*k,walnut,"stem");
    for (let i=0; i<6; i++) {
      box(x+Math.sin(i*2.4)*14*k,y+(51+i*9)*k,z+Math.cos(i*2.4)*14*k,23*k,32*k,22*k,["#46634c","#6c8e59","#365845"][i%3],"leaf");
    }
  }
  function artwork(x,y,w) {
    box(x,y,back+3,w,79,5,walnut);
    box(x,y+4,back+6,w-8,71,2,white);
    box(x,y+18,back+7.5,w-26,43,1,accent,"art");
  }
  function lamp(x,z,h) {
    box(x,h,z,22,3,22,brass);
    box(x,h+3,z,5,25,5,brass);
    box(x,h+28,z,27,21,27,"#fff1bf");
  }
  if (type==="living" || type==="parlor" || type==="lounge") {
    const wide = style.compact ? 169 : Math.min(style.woodCeiling ? 340 : 279,width*.55);
    rug(0,2,width*.71,depth*.6);
    if(style.feature==="hearth" || style.sideSofa) {
      for(const side of (style.sideSofa ? [style.sideSofa] : [-1,1])) {
        const x=side*width*.245;
        box(x,4,0,84,29,194,style.sofa,"sofa");
        box(x+side*32,28,0,18,55,194,style.sofa);
        for(const end of [-1,1]) {
          box(x-side*8,33,end*43,62,14,83,style.sofa);
          box(x,26,end*89,84,36,16,style.sofa);
          box(x+side*9,47,end*54,16,33,37,accent,"cushion");
        }
      }
      if(style.bookcases) {
        sofa(-width*.1,back+54,Math.min(width*.36,234),-1);
      } else if(style.sideSofa) {
        const side=-style.sideSofa;
        const x=side*width*.235;
        for(const z of [-73,73]) {
          box(x,7,z,73,36,72,style.prints?white:style.rug,"armchair");
          box(x+side*31,40,z,12,45,72,style.prints?white:style.rug);
          for(const end of [-1,1]) box(x,42,z+end*34,72,17,5,style.prints?iron:style.sofa);
        }
      }
    } else sofa(0,back+62,wide,-1);
    if(style.chaise && !style.sideSofa) {
      const cx=-wide/2+47;
      box(cx,5,back+139,92,28,74,style.sofa,"chaise");
      box(cx,33,back+139,92,12,74,style.sofa);
    }
    if(["hearth","fireplace"].includes(style.feature)) {
      const x=style.feature==="hearth"?0:width*.306;
      box(x,0,back+19,119,144,38,"#e8dfd0","mantel");
      box(x,6,back+39,85,73,3,"#202022","firebox");
      box(x,112,back+24,132,10,47,"#faf5eb");
      box(x,144,back+5,85,62,7,"#a48e77");
    } else if(style.feature==="media") {
      const x=style.bookcases ? right-116 : width*.33;
      box(x,0,back+20,137,52,40,style.cabinet || "#343434","media-base");
      box(x,67,back+5,130,76,7,"#171c22","screen");
    } else if(style.prints) {
      box(0,0,back+23,184,73,42,"#ece2d3","console");
      box(0,73,back+23,190,4,46,walnut);
      for(let row=0;row<4;row++) for(let col=0;col<4;col++) {
        const x=(col-1.5)*39, y=88+row*39;
        box(x,y,back+3,37,37,4,iron);
        box(x,y+2,back+6,33,33,2,white);
        box(x,y+10,back+8,17,17,1,iron,"print");
      }
    } else if(style.feature==="gallery") {
      for(const row of [0,1]) for(const col of [-1,0,1]) {
        box(col*47,112+row*47,back+3,40,40,5,"#4c413a");
        box(col*47,115+row*47,back+6,34,34,2,white);
        box(col*47,122+row*47,back+8,24,24,1,row?accent:"#93897d","print");
      }
    } else if(!style.clerestory && !style.bay && style.feature!=="corner" && style.feature!=="tufted") {
      artwork(0,124,Math.min(style.feature==="panorama"?236:156,wide*.92));
    }
    if(style.woodCeiling && width>=490) {
      // Match the low built-in and dark display beside the corner glazing.
      const span=width*.24;
      const x=right-span/2-9;
      box(x,0,back+20,span,58,38,"#43464b","console");
      box(x,58,back+20,span+2,3,40,white,"counter");
      box(x,126,back+6,span*.82,span*.46,7,"#181d23","screen");
      for(let i=-1;i<=1;i++) box(x+i*span/3,4,back+40,span/3-1,53,2,"#343941","door");
      for(let i=0;i<3;i++) box(x-span*.28,61+i*4,back+23,24-i*2,4,17,i===1?design.accent:white,"book");
      plant(x+span*.27,back+23,61,.36);
      if(depth>400) box(wide/2+30,0,back+147,57,43,57,linen,"ottoman");
    }
    if(style.woodCeiling) {
      const span=wide*.52;
      box(0,35,0,span,3,62,"#d3a46d","coffee-table");
      for(const side of [-1,1]) {
        for(const end of [-1,1]) box(side*(span/2-3),0,end*28,2,35,2,iron);
        box(side*(span/2-3),0,0,2,2,58,iron);
      }
    } else if(style.round) table(0,0,82,82,38,style.table || (style.prints ? "#d8b587" : walnut),"coffee-table");
    else table(0,0,wide*.52,62,38,style.table || (design.table==="plinth"?white:walnut),"coffee-table");
    box(-16,38,0,29,4,19,design.secondary,"book");
    box(-14,42,0,25,3,18,white,"book");
    if(!(style.woodCeiling && width>=490) && style.feature!=="fireplace" && style.feature!=="hearth" && style.feature!=="media") plant(right-44,back+47);
    if(style.feature==="plants" || style.feature==="gallery") plant(left+92,back+56,0,1.32);
    if(!style.reference && (type==="parlor" || type==="lounge")) sofa(0,front-58,wide,1);
    else if(!style.reference && style.feature!=="hearth") {
      for (const side of [-1,1]) {
        const x = side*width*.27;
        box(x,8,front-76,72,33,70,accent);
        box(x,41,front-47,72,41,14,accent);
        box(x,44,front-60,45,24,11,linen);
      }
    }
    if(!style.sideSofa && !["corner","hearth","paired-lamps"].includes(style.feature)) {
      table(left+47,back+64,48,48,51,walnut);
      lamp(left+47,back+64,51);
    }
    if(style.clerestory) {
      for(const side of [-1,1]) box(side*29,0,68,48,42,44,style.accent,"pouf");
    }
    if(style.feature==="paired-lamps") {
      for(const side of [-1,1]) {
        const x=side*(wide/2+39);
        box(x,0,back+50,36,3,36,iron,"lamp-base");
        box(x,3,back+50,3,125,3,iron);
        box(x,128,back+50,39,28,39,"#fff1bf");
        box(x,0,back+157,48,45,48,white,"ottoman");
      }
    }
  } else if (type==="bedroom") {
    const bedW = Math.min(width*.54,room.index===1 ? 188 : room.index%2 === 0 ? 137 : 112);
    const length = Math.min(depth-45,208);
    const z = back+length/2+16;
    rug(0,z+28,bedW+62,length-8);
    box(0,0,back+8,bedW+14,114,14,style.bed || walnut,"headboard");
    box(0,10,z,bedW+6,27,length,walnut,"bed-base");
    box(0,37,z,bedW,19,length,white);
    box(0,56,z+26,bedW+3,9,length-52,linen,"duvet");
    box(0,65,z+length*.33,bedW+5,5,39,accent,"runner");
    for (const side of [-1,1]) {
      box(side*bedW*.235,56,back+44,bedW*.43,14,39,pale,"pillow");
      const x=side*(bedW/2+28);
      box(x,0,back+36,40,49,42,style.nightstand || walnut,"nightstand");
      lamp(x,back+36,49);
    }
    if(!style.bed) artwork(0,138,Math.min(width*.48,bedW*1.05));
    if (depth>315 && style.feature!=="panel") {
      if(style.bench || (!style.reference && design.table==="trestle" && depth>355)) {
        const benchZ=z+length/2+33;
        table(0,benchZ,bedW*.86,44,36,style.bed || walnut);
        box(0,36,benchZ,bedW*.86,10,44,style.bed || design.accent,"bench");
      } else box(0,0,front-31,bedW*.86,52,46,walnut);
    }
    if(!style.bed) plant(left+34,front-40,0,.74);
  } else if (type==="kitchen") {
    const run = width-92, start=left+(style.fridgeLeft || style.oakTower?80:12);
    const fridge=style.fridgeLeft ? left+42 : right-42;
    if(style.oakTower || style.wallOven) {
      const tower=style.oakTower?left+41:right-41;
      box(tower,0,back+36,72,224,70,style.oakTower?cabinetry:white,"tower");
      for(const y of (style.wallOven?[32,104]:[92])) {
        box(tower,y,back+72,65,59,3,"#9ea8ae","appliance");
        box(tower,y+6,back+74,54,38,2,iron,"screen");
        box(tower,y+45,back+77,51,3,4,"#939fa4");
      }
    } else {
      box(fridge,0,back+39,73,197,74,"#9ea8ae");
      box(fridge,68,back+77,72,3,2,iron);
      box(fridge-27,98,back+79,3,61,4,iron);
    }
    box(start+run/2,0,back+34,run,89,65,cabinetry);
    box(start+run/2,89,back+36,run+4,5,71,style.counter || white,"counter");
    for(let i=0;i<5;i++) {
      const x=start+(i+.5)*run/5;
      box(x,8,back+67,run/5-2,79,2,i===3 ? iron : cabinetry,"cabinet");
      box(x,73,back+69,18,3,3,brass);
      if(style.shelves) {
        for(const y of [152,191]) box(x,y,back+18,run/5,4,34,"#f2e6d6","shelf");
      } else box(x,150,back+21,run/5-2,68,39,i===3 ? "#939fa4" : style.upper || pale);
    }
    if(!style.tile && !style.shelves) box(start+run*.7,94,back+39,run*.18,2,47,iron,"cooktop");
    box(start+run*.25,94,back+39,run*.21,2,41,"#79929a");
    box(start+run*.25,94,back+14,4,32,4,iron);
    box(start+run*.25,122,back+23,4,4,22,iron);
    if(style.microwave) {
      box(start+run*.7,150,back+42,run*.18,40,6,iron,"screen");
      box(start+run*.76,154,back+47,3,31,4,"#9ea8ae");
    }
    const island = style.oakTower ? width*.54 : Math.min(214,width*.52);
    const z = style.oakTower ? -55 : front-(style.reference ? Math.min(164,depth-175) : 119);
    box(0,0,z,island,88,66,style.island || cabinetry);
    box(0,88,z+5,island+8,6,86,style.counter || white,"counter");
    if(style.stool) {
      const count=style.stools || 2;
      for(let i=0;i<count;i++) {
        const x=((i+.5)/count-.5)*island;
        box(x,0,z+72,34,63,34,style.stool,"stool");
        box(x,63,z+72,37,6,37,style.stool,"seat");
      }
    } else for(const dx of [-1,1]) chair(dx*island*.26,z+72,1);
    if(style.shelves || style.tile) box(0,94,z+5,81,2,49,iron,"cooktop");
    else if(!style.oakTower) plant(-island*.32,z,94,.34);
  } else if (wet) {
    const vanity = Math.min(122,width*.48);
    const x = left+vanity/2+7;
    box(x,0,back+29,vanity,80,54,style.vanity || design.cabinetry);
    box(x,80,back+30,vanity+4,6,58,white);
    box(x,86,back+33,Math.min(45,vanity-6),6,30,"#ccdadd");
    box(x,86,back+9,4,26,4,style.metal || design.metal);
    box(x,109,back+16,4,3,16,style.metal || brass);
    box(x,124,back+3,vanity-8,78,4,"#a0b8be","glass");
    // Leave a clear door approach in the shortest bathrooms.
    const fixtureX=right-(type==="bathroom" && depth<246 ? 87 : 35);
    box(fixtureX,0,back+20,42,77,32,pale);
    box(fixtureX,0,back+49,39,44,49,white);
    box(fixtureX,44,back+49,38,4,43,"#ebede8");
    if (type==="bathroom") {
      const tub = Math.min(width-24,173);
      box(0,0,front-46,tub,54,80,white,"tub");
      box(0,54,front-46,tub-14,1,66,"#b0d4d7","water");
      box(tub/2-5,53,front-46,6,17,7,style.metal || brass);
      rug(0,0,89,40);
    }
  } else if (type==="theater") {
    box(0,65,back+6,width*.78,171,10,iron);
    box(0,72,back+12,width*.75,157,3,"#7997ad","art");
    for(const side of [-1,1]) box(side*width*.43,0,back+32,30,112,36,"#25252c");
    rug(0,0,width*.78,depth*.86);
    for(const row of [0,1]) for(const i of [-1,0,1]) {
      const x=i*width*.25,z=depth*(row*.31-.04);
      box(x,0,z,95,45,85,"#834137");
      box(x,45,z+38,95,60,18,"#703735","recliner");
      for(const side of [-1,1]) box(x+side*42,44,z,12,21,73,"#552738");
    }
  } else if (type==="cellar") {
    for(const dx of [-1,1]) {
      const x=dx*(width*.24);
      box(x,0,back+20,width*.45,224,38,"#53342c");
      for(let i=0;i<7;i++) {
        const y=15+i*29;
        box(x,y,back+23,width*.45,5,44,wood);
        for(let j=-2;j<=2;j++) {
          const bx=x+j*width*.078;
          box(bx,y+5,back+40,12,12,12,(i+j)%2?"#425743":"#693040","bottle");
          box(bx,y+8,back+49,6,6,7,brass,"neck");
        }
      }
    }
    table(0,20,width*.41,69,91,walnut);
    chair(-52,85,1); chair(52,85,1);
  } else if (type==="office" || type==="dining") {
    const office=type==="office";
    const z=office ? back+68 : 0;
    rug(0,10,width*.72,depth*.65);
    table(0,z,width*.55,90,76,style.table || walnut);
    if(office) {
      chair(0,z+76,1);
      box(0,76,z,7,24,6,iron);
      box(0,94,z,82,47,5,iron);
      box(0,97,z+3,76,41,2,"#477496","art");
      box(0,76,z+31,41,3,15,pale);
      lamp(-width*.205,z,76);
    } else {
      for(const dx of [-1,0,1]) for(const side of [-1,1]) chair(dx*width*.18,side*72,side);
      if(!style.reference) artwork(0,112,139);
      plant(0,0,76,.34);
    }
    plant(right-37,back+38);
  } else if (type==="garage") {
    const doors=home.id==="sr-017" ? 3 : 2;
    for(let i=0;i<doors;i++) {
      const x=(i-(doors-1)/2)*width/doors;
      for(let j=0;j<6;j++) box(x,j*36,back+5,width/doors-20,34,9,"#859399");
      box(x,155,back+10,width/doors-55,19,3,iron);
    }
    table(right-44,37,74,216,94,walnut);
    box(right-44,94,37,53,26,78,accent);
  } else if (type==="ballroom") {
    for (const dx of [-1,0,1]) {
      artwork(dx*width*.3,104,174);
      table(dx*width*.3,back+79,117,98,83,white);
      plant(dx*width*.3,back+79,83,.5);
    }
    rug(0,40,width*.77,depth*.55);
  }
  return {width,depth,height,paint,floor,accent,style,design,wet,windows:!(dark || type==="garage"),pieces};
}
