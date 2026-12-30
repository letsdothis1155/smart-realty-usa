// Midnight Sprint driver. Positions in metres, +Y up, +Z forward.
// Rig IDs distinguish the torso, paired thighs, shins, sleeves and gloves.
window.makeSprintRoster=function(){
'use strict';
const TAU=2*Math.PI,{sin,cos,max,min,abs}=Math;
const inks=['#27e8ff','#ff425c','#ffb323','#ac85ff','#7cfa72','#f0f6ff'];
const tint=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
const suit=[.115,.15,.219],trim=[.24,.30,.39],rubber=[.033,.043,.078],alloy=[.79,.84,.94],white=[.92,.96,1];
const accent=[1,0,0],visor=[0,1,0],neon=[0,0,1],label=[1,1,0];
const body=[],gear=Array.from({length:6},()=>[]);
let vertices=body,bone=0;
const faces=Array.from({length:6},()=>[]),hats=[[],[],[],[]],shoes=[[],[],[]];
const skinRGB=[[.53,.30,.195],[.91,.668,.50],[.75,.47,.32],[.86,.56,.39],[.40,.224,.152],[.97,.758,.638]];
const layers=[[],[],[],[],[]];
const hairColor=[[.048,.034,.036],[.24,.105,.058],[.07,.045,.041],[.083,.064,.086],[.046,.027,.031],[.619,.216,.122]];
function tri(a,b,c,mat){
 const kind=mat===accent?1:mat===visor?2:mat===neon?3:mat===label?4:mat===suit?5:0;
 for(const p of [a,b,c])vertices.push(...p,...mat,bone,kind)
}
// Elliptical cross sections. Partial arcs fit the armor, stripes and visor to the shell.
function shell(rows,mat,a=-Math.PI,b=Math.PI,n=24){
 let prior;
 for(const [y,rx,rz,x=0,z=0] of rows){
  const row=[];
  for(let i=0;i<=n;i++){
   const t=a+(b-a)*i/n;
   row.push([x+rx*sin(t),y,z+rz*cos(t)]);
   if(prior&&i){
    tri(prior[i-1],prior[i],row[i],mat);
    tri(prior[i-1],row[i],row[i-1],mat)
   }
  }
  prior=row
 }
}
function box(x,y,z,w,h,d,mat){
 const p=Array.from({length:8},(_,i)=>[x+(i&1?w:-w)/2,y+(i&2?h:-h)/2,z+(i&4?d:-d)/2]);
 for(const [a,b,c,d] of [[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]]){
  tri(p[a],p[b],p[c],mat);tri(p[c],p[d],p[a],mat)
 }
}
function oval(x,y,z,w,h,d,mat,n=12){
 const r=[];
 for(let i=0;i<=6;i++){
  const a=Math.PI*i/6;
  r.push([y-h*cos(a),w*sin(a),d*sin(a),x,z])
 }
 shell(r,mat,-Math.PI,Math.PI,n)
}
shell([[.79,.09,.078],[.87,.183,.115],[1,.196,.125],[1.07,.166,.119],[1.23,.199,.125],[1.36,.229,.145],[1.45,.222,.131],[1.506,.142,.095],[1.512,0,0]],suit);
shell([[1.01,.188,.133],[1.049,.191,.135],[1.065,.175,.12]],rubber);
shell([[1.036,.192,.136],[1.045,.192,.136]],accent);
box(0,1.035,.137,.066,.047,.012,trim);
shell([[1.425,.231,.141],[1.471,.21,.128],[1.506,.14,.1]],accent);
shell([[1.405,.232,.148],[1.418,.234,.146]],white);
shell([[1.475,.125,.113],[1.54,.10,.094],[1.60,.093,.085]],rubber);
shell([[1.497,.128,.115],[1.514,.12,.11]],trim);
for(const s of [-1,1]){
 const stripes=[[1.065,.178,.119],[1.215,.204,.127],[1.35,.232,.149],[1.42,.231,.141]];
 shell(stripes,accent,s*1.01,s*1.39,5);
 shell(stripes,alloy,s*.89,s*.946,2);
 for(let j=0;j<4;j++)shell([[1.093+j*.029,.186+.004*j,.13],[1.111+j*.029,.187+.004*j,.13]],trim,s*1.73,s*2.37,5);
 box(s*.165,1.033,.066,.055,.076,.051,rubber);
 // Race number and sponsor panel are wrapped onto the suit.
 shell([[1.174,.199,.131],[1.36,.235,.15],[1.405,.232,.15]],label,(s>0?0:Math.PI)-.78,(s>0?0:Math.PI)+.78,16)
}
vertices=layers[1];
// Varsity jacket with ribbed waist, collar and piping.
shell([[.998,.201,.144],[1.073,.202,.144],[1.19,.217,.146],[1.366,.241,.152],[1.427,.234,.142]],suit);
shell([[1.004,.206,.145],[1.047,.208,.148]],rubber);
shell([[1.02,.21,.15],[1.027,.21,.15]],alloy);
box(0,1.108,.149,.008,.129,.006,alloy);
shell([[1.16,.22,.15],[1.36,.244,.158],[1.411,.24,.152]],label,-.78,.78,16);
shell([[1.16,.22,.15],[1.36,.244,.158],[1.411,.24,.152]],label,Math.PI-.78,Math.PI+.78,16);
for(const s of [-1,1]){
 bone=s*3;
 shell([[1.121,.061,.06,s*.292,-.042],[1.246,.08,.086,s*.272,-.018],[1.421,.093,.099,s*.243],[1.475,.075,.076,s*.232],[1.491,.012,.026,s*.224]],alloy,0,TAU,16);
 shell([[1.24,.084,.09,s*.275,-.018],[1.27,.085,.091,s*.273,-.016]],accent);
 bone=s*4;
 shell([[.888,.058,.062,s*.292,.031],[1.02,.071,.074,s*.292,-.02],[1.113,.062,.065,s*.292,-.04]],alloy,0,TAU,16);
}
bone=0;vertices=layers[2];
// Loose hoodie, hood, drawstrings and front pocket.
shell([[.959,.213,.151],[1.045,.222,.154],[1.339,.244,.162],[1.454,.242,.157],[1.495,.163,.124]],suit);
oval(0,1.435,-.136,.189,.115,.102,suit,18);
shell([[1.168,.235,.164],[1.38,.248,.167],[1.426,.246,.162]],label,-.78,.78,16);
shell([[.981,.217,.154],[1.014,.219,.155]],trim);
box(0,1.095,.158,.227,.094,.023,suit);
for(let s of [-1,1])box(s*.054,1.415,.163,.008,.158,.01,rubber);
vertices=layers[3];
// Pit crew safety vest, twin reflective bands, utility belt and radio.
const safety=[1,.405,.058];
shell([[.95,.214,.149],[1.09,.212,.157],[1.38,.251,.169],[1.482,.222,.146]],safety);
for(const y of [1.115,1.22])shell([[y,.24,.172],[y+.047,.248,.174]],alloy);
for(const s of [-1,1]){
 box(s*.133,1.357,.144,.043,.237,.021,alloy);
 box(s*.146,1.349,-.138,.043,.224,.018,alloy);
 box(s*.149,1.027,.12,.113,.105,.065,rubber)
}
box(.111,1.414,.174,.078,.123,.038,rubber);box(.13,1.505,.176,.008,.10,.008,rubber);
box(.11,1.428,.196,.061,.015,.005,neon);
shell([[1.032,.223,.163],[1.066,.228,.164]],rubber);
vertices=layers[4];
// Segmented luminous armor over a dark compression suit.
shell([[.994,.198,.15],[1.28,.236,.162],[1.42,.251,.155],[1.465,.233,.142]],rubber);
for(let j=0;j<4;j++){
 const y=1.044+j*.078;
 shell([[y,.23,.169],[y+.058,.24,.179]],trim);
 shell([[y+.056,.24,.18],[y+.066,.24,.18]],neon)
}
for(const s of [-1,1]){
 bone=s*3;oval(.251*s,1.41,0,.097,.09,.126,rubber);oval(.284*s,1.426,0,.074,.037,.121,neon);
 bone=s*2;box(.105*s,.326,.085,.043,.178,.012,neon);
}
bone=0;
box(0,1.362,.175,.105,.143,.038,rubber);box(0,1.36,.2,.033,.128,.014,neon);
// Heads use the same neck joint and hat line. Eye sockets, ears, jaw and hair are separate surfaces.
for(let j=0;j<6;j++){
 vertices=faces[j];
 const skin=skinRGB[j],hair=hairColor[j],lip=skin.map((v,i)=>v*[.81,.54,.59][i]);
 const taper=j%2?.91:1;
 shell([[1.515,.07,.067],[1.63,.065,.07]],skin);
 shell([[1.568,.027,.039,0,.053],[1.583,.053*taper,.064,0,.039],[1.604,.076*taper,.085,0,.023],[1.64,.089*taper,.103,0,.006],[1.656,.094*taper,.109],[1.72,.096*taper,.112],[1.789,.092,.103],[1.829,.06,.07],[1.842,0,0]],skin);
 shell([[1.648,.018,.01,0,.106],[1.66,.016,.019,0,.11],[1.701,.008,.009,0,.11]],skin,0,TAU,10);
 oval(0,1.631,.111,.024,.006,.004,lip);
 oval(0,1.634,.114,.024,.002,.002,rubber);
 for(const side of [-1,1]){
  const e=side*.037;
  oval(side*.094*taper,1.67,0,.014,.024,.016,skin);
  oval(side*.10*taper,1.657,.008,.006,.006,.006,alloy);
  oval(e,1.689,.10,.02,.01,.008,lip);oval(e,1.687,.101,.017,.006,.008,alloy);
  oval(e*.97,1.687,.109,.006,.006,.003,hair);
  oval(e*.91,1.689,.112,.0017,.0017,.0017,white,6);
  oval(e,1.703,.102,.023,.005,.007,hair);
  oval(side*.084,1.743,-.021,.023,.046,.057,hair);
 }
 shell([[1.618,.083,.108],[1.704,.099,.117],[1.778,.104,.119]],hair,1.47,TAU-1.47);
 shell([[1.74,.1,.114],[1.795,.106,.122],[1.839,.074,.083],[1.851,0,0]],hair);
 if(j===0){
  for(let i=0;i<14;i++)oval(.082*sin(i*TAU/14),1.776+.008*sin(i*5),.095*cos(i*TAU/14),.031,.038,.032,hair,8)
 }
 if(j===1){
  for(let s of [-1,1])oval(s*.093,1.638,-.062,.037,.15,.061,hair);
  oval(0,1.633,-.095,.095,.142,.055,hair)
 }
 if(j===3){
  oval(0,1.779,-.124,.083,.082,.084,hair);
  for(let s of [-1,1])oval(.076*s,1.683,.064,.013,.089,.018,hair)
 }
 if(j===4){
  for(let k=0;k<11;k++)oval(.084*sin(k*.571),1.752,.106*cos(k*.571),.023,.077,.027,hair,8);
  oval(0,1.577,.078,.049,.019,.03,hair)
 }
 if(j===5){
  oval(0,1.687,-.116,.122,.138,.067,hair);
  for(let s of [-1,1])oval(.097*s,1.648,0,.033,.12,.063,hair);
  for(let i=-2;i<=2;i++)oval(i*.03,1.741,.108,.022,.027,.011,hair,8)
 }
 if(j===2){
  shell([[1.56,.035,.053,0,.042],[1.589,.079,.087,0,.023],[1.617,.087,.101,0,.013]],hair);
  oval(0,1.642,.113,.032,.006,.003,hair)
 }
}
vertices=hats[1];
shell([[1.733,.115,.135],[1.811,.111,.129],[1.849,.08,.09],[1.865,.04,.044],[1.867,0,0]],rubber);
shell([[1.734,.118,.139],[1.744,.118,.139]],accent);
oval(0,1.736,.131,.115,.011,.081,accent,24);
oval(0,1.866,0,.012,.007,.012,accent);
box(0,1.787,.136,.037,.024,.004,white);
box(0,1.787,.14,.027,.006,.003,rubber);
vertices=hats[2];
shell([[1.721,.126,.142],[1.796,.123,.147],[1.855,.10,.119],[1.898,.04,.05],[1.901,0,0]],suit);
shell([[1.717,.127,.145],[1.769,.13,.15]],accent);
for(let i=0;i<48;i++)shell([[1.723,.128,.146],[1.764,.132,.151]],trim,i*TAU/48,i*TAU/48+.016,1);
box(.018,1.742,.152,.051,.028,.005,rubber);box(.018,1.742,.156,.035,.008,.005,white);
vertices=hats[3];
// Helmet, gasket, wraparound mirrored face shield, vents, pivot hardware.
shell([[1.509,.072,.081],[1.53,.121,.135,0,.015],[1.577,.139,.154,0,.021],[1.643,.15,.16],[1.731,.151,.163],[1.788,.137,.148],[1.839,.091,.114],[1.858,.045,.06],[1.865,0,0]],rubber,-Math.PI,Math.PI,44);
shell([[1.534,.128,.14,0,.018],[1.588,.144,.156,0,.021],[1.618,.151,.157,0,.013]],alloy);
shell([[1.54,.129,.148,0,.018],[1.555,.134,.147,0,.018]],accent);
shell([[1.61,.153,.167],[1.722,.155,.168],[1.757,.149,.164]],accent,1.24,TAU-1.24);
shell([[1.64,.156,.17],[1.658,.157,.17]],rubber,1.21,TAU-1.21);
shell([[1.744,.155,.17],[1.794,.139,.155],[1.837,.104,.12],[1.861,.058,.071],[1.871,0,0]],white,-Math.PI,Math.PI,40);
shell([[1.605,.157,.172,0,.009],[1.654,.161,.182],[1.742,.159,.174],[1.754,.156,.17]],rubber,-1.38,1.38,36);
shell([[1.621,.16,.181],[1.655,.164,.191],[1.712,.164,.185],[1.739,.16,.18]],visor,-1.28,1.28,48);
shell([[1.746,.16,.178],[1.763,.158,.175]],accent,-1.39,1.39,32);
for(const s of [-1,1]){
 shell([[1.758,.159,.171],[1.799,.143,.157],[1.843,.103,.119],[1.866,.055,.07],[1.873,0,0]],accent,s*.19,s*.62,7);
 shell([[1.756,.159,.17],[1.80,.143,.156],[1.843,.104,.12],[1.866,.055,.07],[1.872,0,0]],rubber,Math.PI+s*.22,Math.PI+s*.69,6);
 oval(.151*s,1.692,.032,.012,.039,.037,rubber);
 oval(.164*s,1.692,.032,.006,.024,.024,trim);
 oval(.17*s,1.692,.032,.003,.012,.012,accent);
 for(let j=0;j<3;j++)shell([[1.55+j*.016,.144,.16,0,.019],[1.56+j*.016,.145,.161,0,.019]],rubber,s*.33,s*.82,7);
}
box(0,1.58,.178,.06,.034,.012,rubber);
box(0,1.58,.186,.04,.008,.006,neon);
vertices=body;
for(const s of [-1,1]){
 const leg=s*.105,ax=s*.25;
 bone=s;
 shell([[.47,.069,.078,leg],[.535,.077,.08,leg],[.675,.089,.10,leg],[.84,.104,.117,leg],[.936,.088,.111,leg]],suit,0,TAU,15);
 shell([[.57,.081,.086,leg],[.811,.109,.121,leg]],accent,s*1.05,s*1.8,4);
 shell([[.748,.103,.117,leg],[.772,.106,.118,leg]],alloy,s*.19,s*1.7,6);
 bone=s*2;
 oval(leg,.492,0,.077,.082,.088,rubber);
 oval(leg,.498,.057,.067,.081,.04,trim);
 shell([[.113,.051,.061,leg],[.207,.053,.062,leg],[.365,.078,.079,leg],[.454,.069,.068,leg]],suit,0,TAU,14);
 shell([[.196,.061,.068,leg],[.351,.081,.083,leg],[.389,.079,.081,leg]],trim,-.95,.95,8);
 shell([[.39,.079,.083,leg],[.403,.077,.077,leg]],accent);
 vertices=shoes[0];
 shell([[.015,.07,.137,leg,.047],[.059,.07,.137,leg,.047],[.098,.063,.116,leg,.036],[.138,.058,.07,leg],[.208,.057,.067,leg]],rubber,0,TAU,16);
 shell([[.018,.071,.138,leg,.047],[.035,.071,.138,leg,.047]],alloy,0,TAU,16);
 shell([[.077,.069,.14,leg,.047],[.106,.064,.109,leg,.032]],accent,-1.45,1.45,10);
 for(const style of [1,2]){
  vertices=shoes[style];
  const upper=style===1?white:accent;
  shell([[.018,.074,.142,leg,.046],[.048,.076,.144,leg,.046],[.058,.075,.14,leg,.046]],alloy,0,TAU,16);
  shell([[.056,.075,.141,leg,.046],[.093,.073,.135,leg,.045],[.122,.064,.082,leg,.013],[.18,.06,.068,leg]],upper,0,TAU,16);
  shell([[.095,.075,.133,leg,.045],[.106,.072,.12,leg,.044]],style===1?rubber:white,s*.8,s*2.38,7);
  for(let j=0;j<4;j++)box(leg,.104+j*.009,.13-j*.015,.069,.008,.012,style===1?rubber:white);
  shell([[.151,.064,.072,leg],[.19,.063,.07,leg]],rubber)
 }
 vertices=body;
 bone=s*3;
 shell([[1.106,.054,.057,ax*1.17,-.042],[1.22,.064,.075,ax*1.12,-.024],[1.407,.078,.084,ax],[1.453,.072,.078,ax*.94],[1.482,.034,.048,ax*.9],[1.483,0,0,ax*.86]],suit,0,TAU,16);
 shell([[1.364,.081,.086,ax*1.03],[1.426,.082,.09,ax*.985],[1.472,.058,.063,ax*.92],[1.487,.015,.022,ax*.86]],accent);
 shell([[1.299,.075,.085,ax*1.07,-.011],[1.321,.079,.086,ax*1.05,-.009]],alloy);
 bone=s*4;
 const x=ax*1.17;
 oval(x,1.108,-.04,.057,.067,.061,rubber);
 shell([[.852,.044,.045,x,.038],[.917,.05,.053,x,.014],[1.023,.061,.068,x,-.023],[1.111,.056,.056,x,-.041]],suit,0,TAU,14);
 shell([[.916,.052,.058,x,.015],[.985,.06,.067,x,-.008],[1.04,.064,.067,x,-.023]],trim,-1.7,1.7,8);
 shell([[.854,.05,.05,x,.038],[.898,.051,.054,x,.022]],accent);
 oval(x,.798,.056,.051,.085,.059,rubber);
 oval(x-s*.04,.81,.092,.022,.047,.025,trim);
 for(let i=0;i<4;i++)box(x+s*.047,.797,.023*i+.018,.015,.046,.014,alloy)
}
bone=5;
for(let i=0;i<6;i++){
 vertices=gear[i]; const x=-.293,L=[.285,.44,.58,.475,.68,.38][i];
 box(x,.695,.067,.071,L,.087,rubber);
 box(x,.824,.029,.052,.07,.174,trim);
 box(x,.662,.092,.075,L*.71,.063,i?trim:alloy);
 box(x,.70,.129,.03,L*.48,.015,neon);
 for(let j=0;j<4;j++)box(x,.685+j*.032,.072,.085,.011,.055,accent);
 box(x,.70-L/2,.071,.091,.049,.099,trim);
 box(x,.675-L/2,.071,.064,.008,.066,neon);
 if(i===4){
  for(let s of [-1,1])box(x+s*.067,.554,.1,.046,.486,.033,accent);
  box(x,.643,.18,.066,.194,.067,trim);box(x,.544,.182,.044,.008,.046,neon)
 }
 if(i===5){
  oval(x,.602,.086,.113,.129,.11,neon,14);
  for(let j=0;j<3;j++)box(x,.527+j*.066,.09,.225,.021,.213,rubber)
 }
 if(i===2){
  box(x,.772,.075,.148,.128,.127,rubber);box(x,.595,.166,.062,.132,.067,accent);box(x,.551,.19,.047,.08,.05,trim);
  box(x,.42,.07,.109,.151,.099,trim);box(x,.385,.072,.113,.034,.102,neon)
 }
 if(i===3){
  for(let j=0;j<5;j++)box(x,.475+j*.062,.071,.211,.05,.195,j%2?accent:trim);
  box(x,.43,.071,.18,.06,.172,rubber);box(x,.39,.071,.14,.024,.13,neon)
 }
 if(i===1)for(let s of [-1,1]){
  box(x+s*.055,.618,.084,.032,.258,.058,rubber);
  box(x+s*.056,.508,.084,.038,.02,.06,neon)
 }
}

// Software z-buffer keeps the model available even when the car renderer
// owns the only usable WebGL context. Reuse buffers across all drivers.
const badge=document.createElement('canvas');badge.width=badge.height=256;
let lastCode='',pixels,buffer,depth;
function paintBadge(code){
 if(code===lastCode)return;
 const g=badge.getContext('2d');
 g.clearRect(0,0,256,256);g.textAlign='center';g.fillStyle='white';
 g.font='italic 900 38px Arial';g.fillText('SPEEDPARTS',128,63,221);
 g.fillRect(37,75,182,4);
 g.font='italic 900 154px Arial';g.fillText(code,123,211,180);
 pixels=g.getImageData(0,0,256,256).data;lastCode=code
}
const layouts=new Map();
let points=new Float32Array(0);
function render(out,{angle=0,move=0,step=0,fire=0,skin=0,code='07',tilt=0,gun=-1,idle=0,low=false,center=.95,height=1.99,face=0,hat=1,shoe=1,look=1}={}){
 const key=[face,hat,shoe,gun,look].join('-');
 if(!layouts.has(key)){
  if(layouts.size>12)layouts.delete(layouts.keys().next().value);
  layouts.set(key,new Float32Array(body.concat(layers[look],hat===3?[]:faces[face],hats[hat],shoes[shoe],gear[gun]||[])))
 }
 const mesh=layouts.get(key),ctx=out.getContext('2d'),w=out.width,h=out.height,k=h/height;
 if(points.length<mesh.length)points=new Float32Array(mesh.length);
 if(!buffer||buffer.width!==w||buffer.height!==h){
  buffer=ctx.createImageData(w,h);depth=new Float32Array(w*h)
 }
 const data=buffer.data;
 data.fill(0);depth.fill(-10);paintBadge(code);
 const c=cos(angle),s=sin(angle),ct=cos(tilt),st=sin(tilt),t=tint(inks[skin]);
 // Matrices per bone. Hips and shoulders swing opposite each other.
 for(let id=-4;id<=5;id++){
  const b=abs(id),side=Math.sign(id),sw=side*sin(step)*move,armed=gun>=0&&(id<0||id===5);
  const a=b===2?max(0,side*cos(step))*.94*move:b>=4?(armed?(low?-.35:-.48):-.23-.24*move):0;
  const q=b>=3?(armed?(low?-.42:-1.17-fire*.18):-sw*.51):b?sw*.62:0;
  const cy=b===2?.49:1.11,cz=b===2?0:-.04,oy=b>=3?1.402:.87;
  const u=cy-cy*cos(a)+cz*sin(a)-oy,v=cz-cy*sin(a)-cz*cos(a);
  const dy=oy+u*cos(q)-v*sin(q)-(b?0:.025*abs(sin(step))*move),dz=u*sin(q)+v*cos(q);
  const C=cos(a+q),S=sin(a+q);
  for(let i=0;i<mesh.length;i+=8){
   if(mesh[i+6]!==id)continue;
   let X=mesh[i],Y=mesh[i+1],Z=mesh[i+2];
   X+=min(1,max(0,(Y-.4)*1.8))*(move*.024*sin(step)+.012*sin(idle*.8));
   if(Y>1.46&&!b){
    const turn=.123*sin(idle*1.07)+.032*move*sin(step);
    const q=X;X=q*cos(turn)+Z*sin(turn);Z=Z*cos(turn)-q*sin(turn)
   }
   if(Y>1.2)Y+=.0045*sin(idle*1.94);
   if(!b&&Y>1.23&&Y<1.52)Z+=.005*sin(idle*1.94);
   if(!b&&Y>1.674&&Y<1.698&&Z>.103&&idle%4.1>3.95)Y=1.687+(Y-1.687)*.2;
   const y=Y*C-Z*S+dy-center,z=Y*S+Z*C+dz,D=z*c-X*s;
   points[i]=w*.5+(X*c+z*s)*k;
   points[i+1]=h*.5-(y*ct-D*st)*k;
   points[i+2]=D*ct+y*st;
  }
 }
 for(let i=0;i<mesh.length;i+=24){
  const x=points[i],y=points[i+1],z=points[i+2];
  const a=points[i+8]-x,b=points[i+9]-y,d=points[i+10]-z;
  const A=points[i+16]-x,B=points[i+17]-y,D=points[i+18]-z;
  const area=a*B-b*A;
  if(abs(area)<.002)continue;
  const x0=max(0,Math.ceil(x+min(0,a,A))),x1=min(w-1,Math.floor(x+max(0,a,A)));
  const y0=max(0,Math.ceil(y+min(0,b,B))),y1=min(h-1,Math.floor(y+max(0,b,B)));
  if(x0>x1||y0>y1)continue;
  let nx=(b*D-d*B)*k/area,ny=(a*D-d*A)*k/area;
  const nz=1/Math.sqrt(1+nx*nx+ny*ny);nx*=nz;ny*=nz;
  const m=mesh[i+7],diff=max(0,-.46*nx+.68*ny+.61*nz);
  const rim=(1-nz)**2.4,light=.48+diff*.79;
  const spec=hat===3&&mesh[i+1]>1.525?max(0,-.43*nx+.32*ny+.843*nz)**20*.67:0;
  let R=((m===1?t[0]:mesh[i+3])*light+rim*(nx<0?.93:.12)+spec)*255;
  let G=((m===1?t[1]:mesh[i+4])*(light+.046)+rim*(nx<0?.15:.65)+spec)*255;
  let L=((m===1?t[2]:mesh[i+5])*(light+.13)+rim*(nx<0?.28:1)+spec)*255;
  const top=mesh[i+1]>.95&&mesh[i+1]<1.5;
  if(m===5&&top&&look===1){R+=t[0]*96*light;G+=t[1]*96*light;L+=t[2]*96*light}
  if(m===5&&top&&look===2){R+=125*light;G+=120*light;L+=110*light}
  if(hat!==3&&mesh[i+1]>1.54&&m===0){R=mesh[i+3]*(.79+diff*.47)*255;G=mesh[i+4]*(.75+diff*.51)*255;L=mesh[i+5]*(.81+diff*.51)*255}
  if(m===3){R=t[0]*255+86;G=t[1]*255+86;L=t[2]*255+86}
  for(let Y=y0;Y<=y1;Y++){
   for(let X=x0;X<=x1;X++){
    const u=((X-x)*B-(Y-y)*A)/area,v=((Y-y)*a-(X-x)*b)/area;
    if(u<-.00001||v<-.00001||u+v>1.00001)continue;
    const idx=Y*w+X,l=idx*4,Z=z+u*d+v*D;
    if(Z<=depth[idx])continue;
    depth[idx]=Z;
    let r=R,g=G,f=L;
    if(m===2||m===4){
     const h=mesh[i+1]*(1-u-v)+u*mesh[i+9]+v*mesh[i+17];
     if(m===2){
      const row=max(0,(h-1.62)*8.36),a=.8*row**1.4*(.67+nx*.31);
      const reflected=174*max(0,1-abs(row-.79)*10)**3+76*max(0,sin(nx*12))**13;
      r=8+208*a*t[0]+reflected+46*(1-row)**3;
      g=15+240*a*t[1]+reflected;f=37+224*a*t[2]+reflected
     }else{
      const xx=(mesh[i]*(1-u-v)+u*mesh[i+8]+v*mesh[i+16])*Math.sign(mesh[i+2]);
      const u0=Math.floor(128+xx*817),v0=Math.floor((1.412-h)*1070);
      const ink=u0>=0&&u0<256&&v0>=0&&v0<256?pixels[(v0*256+u0)*4+3]:0;
      r=30*light+ink*.92;g=38*light+ink*.94;f=57*light+ink
     }
    }
    data[l]=r;data[l+1]=g;data[l+2]=f;data[l+3]=255
   }
  }
 }
 ctx.putImageData(buffer,0,0)
}
// Convert the selected outfit to a seated pose for the vehicle renderer.
function rider(profile,seat,lean,quad,add){
 const {hat,face,look,skin,shoe}=profile;
 const mesh=body.concat(layers[look],hat===3?[]:faces[face],hats[hat],shoes[shoe]);
 const color=tint(inks[skin]);
 for(let i=0;i<mesh.length;i+=24){
  const material=mesh[i+7],joint=mesh[i+6],b=abs(joint);
  let rgb=mesh.slice(i+3,i+6);
  if(material===1||material===3)rgb=color;
  if(material===2)rgb=[.09,.38,.55];
  if(material===4)rgb=suit;
  if(material===5&&mesh[i+1]>.95&&mesh[i+1]<1.5&&look===1)rgb=color.map(v=>.13+v*.3);
  if(material===5&&look===2)rgb=[.66,.68,.74];
  const pts=[];
  for(let j=i;j<i+24;j+=8){
   let x=mesh[j],y=mesh[j+1],z=mesh[j+2];
   function rotate(a,h,d=0){
    const Y=y-h,Z=z-d;y=h+Y*cos(a)-Z*sin(a);z=d+Y*sin(a)+Z*cos(a)
   }
   if(b===1||b===2){
    if(b===2)rotate(quad?1.52:1.81,.49);
    rotate(quad?-1.12:-1.29,.87);
    x+=Math.sign(joint)*(quad?.22:.092)*min(1,max(0,(.92-mesh[j+1])/.33));
   }else{
    if(b===4)rotate(-1.05,1.11,-.04);
    if(b>=3)rotate(-.45-lean*.53,1.402);
    if(y>1.535)rotate(-lean*.8,1.535);
    rotate(lean,.87)
   }
   pts.push([-.24+z,seat+.094+y-.87,-x])
  }
  add(rgb.map(v=>Math.round(v*255)),...pts)
 }
}
return {render,inks,rider}
};

