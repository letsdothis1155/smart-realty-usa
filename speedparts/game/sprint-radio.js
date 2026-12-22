/* Midnight Sprint • original music. Each score drives both playback and SMF export.
 * Bars have 16 steps. The melody is in scale degrees, starting at 0.
 * Dots hold the previous note and dashes mute the lead.
 */
(() => {
'use strict';
const songs = [
  {
    title:'Checksum Sunset', bpm:148, root:33, scale:[0,2,3,5,7,8,10],
    chords:[0,5,2,6,0,3,5,6], bridge:[3,5,0,6,3,2,1,4],
    hook:[
      '4..0 2.40 7..6 4.2.', '3..2 0.2. 5.70 3..-',
      '2.4. 6..4 9..8 674.', '1..3 6.81 6..4 3.1.',
      '4..0 2.40 7..8 9.7.', '5..3 1.3. 8..7 5.3.',
      '0.23 5..7 9.87 5.3.', '6..4 3.1. 4... -123'
    ],
    break:[
      '8... ..75 3... .13.', '7... .5.3 2..0 -35.',
      '4... .20. 4..7 9...', '8... 6..4 3.1. 6...',
      '5..7 8... a..8 7.5.', '9..7 4..2 6..4 2...',
      '3.51 3.81 5..3 1.3.', '4... .6.8 4..- -120'
    ],
    arp:[0,2,4,7,4,2,7,4], bass:[0,3,6,8,10,14], kick:[0,4,8,12]
  },
  {
    title:'Ohio Afterglow', bpm:116, root:38, scale:[0,2,4,5,7,9,11],
    chords:[3,4,2,5,3,4,0,0], bridge:[5,2,3,0,1,5,3,4],
    hook:[
      '-.57 9... .75. 3..2', '1..4 6... ..4. 1..-',
      '2..4 6.9. ..8. 6..4', '5... .... --02 4.2.',
      '3..5 7... .97. 5.3.', '4..6 8... ..64 1.2.',
      '4... 2.0. ..27 4..2', '0... .... ..-0 2..4'
    ],
    break:[
      '2..5 7..9 ..a. 9..7', '6... .... -46. 2..-',
      '3..7 a... ...9 7.5.', '4... ..02 4... ....',
      '1..3 5... .3.. 8.5.', '7... .54. 2... ..0.',
      '3... 5..7 9..7 5..3', '4... ..6. 8... ---4'
    ],
    arp:[0,4,2,6,7,6,4,2], bass:[0,6,9,12,14], kick:[0,6,10], swing:.15
  },
  {
    title:'Turbo Dial-Up', bpm:164, root:35, scale:[0,2,3,5,7,9,10],
    chords:[0,0,6,3,0,2,3,6], bridge:[2,4,0,0,6,3,4,4],
    hook:[
      '7-74 0.2- 4-70 4..-', '7-74 0.2- 9.87 4..2',
      '6-63 1.3- 8-61 3..-', '5-53 1.3- 8.75 3..5',
      '7-74 0.2- 4-70 4..2', '6-64 2.4- 9-62 4..6',
      '8-85 3.5- a.85 3..1', '6.31 6.83 1..3 4.6.'
    ],
    break:[
      '2..4 6..9 4... .24.', '6..8 b..8 6..4 1..-',
      '7... .40. 2.4. 7.9.', 'b... 9.87 4... -20.',
      '6..8 a..8 6... .31.', '5..8 a..8 5..3 1..-',
      '4.64 8.64 b.86 4.1.', '4... ---- 44-4 6.8.'
    ],
    arp:[7,4,2,0,4,2,0,2], bass:[0,2,3,6,7,8,10,11,14], kick:[0,3,8,10,14]
  },
  {
    title:'Sector Zero', bpm:172, root:30, scale:[0,2,3,5,7,8,10], voice:'pulse',
    chords:[0,6,5,3,0,2,5,4], bridge:[5,6,0,2,3,5,4,4],
    hook:[
      '0-47 4-02 7.94 7.4-', '6-13 6-34 8.63 4.1-',
      '5-07 5-03 7.95 0.3-', '5-31 3.58 7.5- 3-1-',
      '4-79 b-97 4-20 2-4-', '6-94 6-24 6.97 6.4-',
      '0-35 7-95 7.53 0.3-', '4.6- 8-64 1.4- 1216'
    ],
    break:[
      '7... ..59 ..75 3.0.', '6... ..38 ..64 3.1.',
      '7... ..49 ..7. 4.2.', '9... 764. 2... ...-',
      '8..5 3..1 5..8 a..8', '7..5 3..0 3..5 7..9',
      'b..8 6..4 8..6 4..1', '4... ---- 1-46 8-b8'
    ],
    bass:'0.0- 7-04 0-70 .4-7', arp:[0,7,4,9,2,7,4,2],
    kick:[0,3,7,10], snare:[4,12], programs:[80,81,38,62,80]
  },
  {
    title:'I-64 Overdrive', bpm:154, root:33, scale:[0,2,3,5,7,9,10], voice:'saw',
    chords:[0,3,0,6,2,3,5,6], bridge:[2,6,3,0,2,6,1,4],
    hook:[
      '-47. -47. 9.7- 4.20', '-58. -58. a.85 3..1',
      '-47. -47. b.9- 7.4.', '6..3 1.3. 6-86 3.1.',
      '-46. -49. b.96 4.2.', '-58. -58. a.8- 5.3.',
      '5.79 a..7 5.30 -35.', '6.8- 3.6- 1-3- 6-8-'
    ],
    break:[
      '2... 46.. 9... ..76', '6... 13.. 6... .31.',
      '3... 58.. a... ..85', '4... 2.0. 7... ....',
      '9.6. 4-2- 4.6. 9.b.', '8.6. 3-1- 3.6. 8.a.',
      '8..5 3..5 1..3 5..8', '6.4. 1.4. 6... ----'
    ],
    bass:'0-77 0-74 0-77 0-42', arp:[0,2,7,4,9,11,7,4],
    kick:[0,4,8,12], snare:[4,12], programs:[81,82,39,89,81]
  },
  {
    title:'Cache Miss', bpm:181, root:36, scale:[0,2,3,5,7,8,11], voice:'laser',
    chords:[0,5,4,0,3,1,4,4], bridge:[5,2,3,0,5,3,4,0],
    hook:[
      '7642 0-24 7..4 20-2', '5303 5-70 3..5 70-3',
      '6414 6-81 4..6 84-6', '7247 9-74 2..4 70--',
      '8531 3-58 a..8 53-1', '5135 8-53 1..3 51-3',
      '4641 6-48 b..8 64-1', '6-4- 1-4- 68b8 6468'
    ],
    break:[
      '5... .... 3..5 7...', '9... ...4 2... .46.',
      '8... .53. 1..3 5..8', '7... ...4 2... ....',
      '0-3. 5-7. 9-7. 5-3.', '1-3. 5-8. a-8. 5-3.',
      '4..1 6..4 8..6 b..8', '7... ..4. 20-- 2-46'
    ],
    bass:'0..4 -70. 2-40 -704', arp:[7,4,0,2,4,0,9,4],
    kick:[0,2,6,9,11,14], snare:[4,12], programs:[87,80,38,50,81]
  },
  {
    title:'Ohio Static', bpm:96, root:36, scale:[0,2,4,5,7,9,11], voice:'keys', swing:.19,
    chords:[3,2,1,0,3,4,2,5], bridge:[1,4,0,5,3,2,1,4],
    hook:[
      '9... 7..5 .3.. ..24', '6... ...4 2..4 .6..',
      '5..3 1... .3.. 5.8.', '7... .... --24 6.4.',
      '3..5 7... ..95 7..5', '4..6 8..4 .6.. .8..',
      '9..6 .4.. 2.4. 6..4', '5... .... ..-2 4.7.'
    ],
    break:[
      '-13. 5... ..87 5.3.', '-14. 6... .8.. a..8',
      '7... ...4 6..4 .2..', '5... .42. 0... ..-2',
      '-35. 7..9 .7.. 5.3.', '-24. 6..9 .6.. 4.2.',
      '1..3 5..8 .... .53.', '4... ..6. 8... ..7.'
    ],
    bass:'0... ..4- -7.. .2--', arp:[0,4,7,9,6,4,2,6],
    kick:[0,7,10], snare:[4,12], programs:[4,10,33,89,11]
  },
  {
    title:'Glass Skyline', bpm:108, root:31, scale:[0,2,3,5,7,8,10], voice:'glass',
    chords:[0,2,6,3,0,5,3,4], bridge:[5,6,0,0,5,2,4,4],
    hook:[
      '4... ..79 ..4. 2...', '2... ..46 ..9. 6...',
      '1... ..36 ..8. 6..3', '5... .31. 3... ....',
      '7... ..94 ..2. 0..2', '3... ..57 ..9. 7..5',
      '3.1. 5... ..8. a.8.', '6... 4.1. 4... ...-'
    ],
    break:[
      '0..3 .50. 7..5 .3..', '1..3 .61. 8..6 .3..',
      '2..4 .72. 9..7 .4..', '2... 0... -24. 7.9.',
      '7..5 3... .07. .95.', '6..4 2... .26. .94.',
      '8.6. 4... 1..4 .6..', '8... .... 6... --14'
    ],
    bass:'0... ---4 7..- 2..4', arp:[0,7,9,4,11,4,2,7],
    kick:[0,4,8,12], snare:[4,12], programs:[98,11,38,91,89]
  },
  {
    title:'Last Exit Home', bpm:88, root:33, scale:[0,2,4,5,7,9,11], voice:'reed', swing:.24,
    chords:[0,5,1,4,2,5,3,4], bridge:[5,2,3,0,1,2,3,4],
    hook:[
      '0..2 4... ...7 6.4.', '5..4 2... ...0 2.4.',
      '5... .31. .3.. 5.3.', '4... 1... -13. 6.8.',
      '9... ..6. 4..2 .4..', '5..7 9..7 5... ..2.',
      '3... .57. 9..7 .5..', '4... 3.1. 0... ----'
    ],
    break:[
      '2... ...5 7..9 .7..', '6..4 2... .4.. .6..',
      '7..5 3... .0.. .35.', '4... ...2 0... ...-',
      '1.3. 5... .81. 3..5', '2.4. 6... .92. 4..6',
      '3.5. 7... .97. 5..3', '4... 6..1 4... ..-2'
    ],
    bass:'0... .-24 7... -.4-', arp:[0,4,6,7,9,6,4,2],
    kick:[0,6,9,15], snare:[4,12], programs:[26,4,32,90,73]
  }
];
const stations=[
  {name:'Mixtape', title:'MIDNIGHT\nMIXTAPE', first:0, genre:'Original MIDI'},
  {name:'Redline FM', title:'REDLINE\nFM', first:3, genre:'Fast tracker beats'},
  {name:'Riverwave', title:'RIVERWAVE\nFM', first:6, genre:'Late night grooves'}
];
function stationOf(i){
  for(let j=stations.length-1;j>0;j--)if(i>=stations[j].first)return j;
  return 0;
}
function noteSteps(pattern,start){
  let length=1;
  while(pattern[start+length]==='.')length++;
  return length;
}
// Layer gated chords and fast fills on Redline, long seventh chords and
// syncopated responses on Riverwave. Leave space after each eight-bar phrase.
function arrange(song,section,b,chord,add,pitch){
  const fast=song.bpm>150, middle=section===2, fill=b===7;
  const bass=song.bass.replaceAll(' ','');
  const sparse=middle&&b<2;
  const root=pitch(chord);
  if(!fast||sparse){
    for(const d of (fast?[0,2,4]:[0,2,4,6])){
      add(0,15.8,3,pitch(chord+7+d),fast?57:49);
    }
  }else{
    const strikes=song.voice==='saw'?[2,6,10,14]:[0,6,10];
    for(const t of strikes){
      if(fill&&t>9)continue;
      for(const d of [0,2,4])add(t,1.5,3,pitch(chord+d+7),52);
    }
  }
  if(sparse){
    add(0,12,2,root,85);
    return;
  }
  for(let j=0;j<16;j++){
    const offbeat=j%4===2;
    if(/[0-9]/.test(bass[j])){
      const degree=Number(bass[j]);
      add(j,noteSteps(bass,j)*(fast?.84:.93),2,pitch(chord+degree),degree===0?110:89);
    }
    const playing=fast?section!==0||b>=4||j%2===0:
      j%2===0&&(song.voice==='glass'||(j+b*2)%8!==0);
    if(playing&&!(fill&&j>=12)){
      const k=(fast?j:j/2)+(section===1?2:0)+(b%2?4:0);
      add(j,fast?.74:1.7,1,pitch(chord+7+song.arp[k%8]),offbeat?69:51);
    }
    if(song.kick.includes(j)&&!(fill&&j>12))add(j,1,9,36,fast?110:99);
    if(song.snare.includes(j))add(j,1,9,38,fast?96:78);
    if(fill&&j>12){
      if(fast||j!==14)add(j,1,9,j===15?45:38,56+10*(j-13));
    }else if(b%2&&j===7)add(j,1,9,38,36);
    if(j%2===0||fast&&section===3||!fast&&j===11){
      add(j,.64,9,offbeat&&(!fast||b%2)?46:42,offbeat?54:31);
    }
  }
}
const bars = 32, steps = bars*16, ppq = 96;
function score(song) {
  const notes = [];
  const pitch = d => song.root + 12*Math.floor(d/7) + song.scale[d%7];
  for(let bar=0; bar<bars; bar++){
    const b=bar%8, section=bar>>3, middle=section===2, end=b===7;
    const chord=(middle?song.bridge:song.chords)[b];
    const add=(step,length,ch,n,v)=>{
      const late=step%2 ? song.swing||0 : 0;
      const start=bar*16+step+late;
      notes.push({at:Math.round(start*24), len:Math.round(Math.min(length-late,steps-start)*24), ch,n,v});
    };
    const riff=(middle?song.break:song.hook)[b].replaceAll(' ','');
    if(song.voice)arrange(song,section,b,chord,add,pitch);
    for(let j=0;j<16;j++){
      if(/[0-9ab]/.test(riff[j])){
        const len=noteSteps(riff,j);
        const degree=parseInt(riff[j],12);
        add(j,len*.91,0,pitch(degree+14),j%4?90:108);
        if(section===3 && len>1) add(j,len*.78,4,pitch(degree+12),54);
      }
      if(song.voice)continue;
      if(!(middle&&b<2) && (song.bpm!==116 || j%2===0 || b%2)){
        const arp=song.arp[(j+(section===1?3:0))%8];
        add(j,.76,1,pitch(chord+arp+7),j%4===0?68:48);
      }
      if(song.bass.includes(j)){
        const octave=j===6||j===14;
        add(j,song.bpm===116&&j===0?4.8:.9,2,pitch(chord+(octave?7:0)),octave?88:113);
      }
      if(middle && b<2)continue;
      if(song.kick.includes(j)||end&&j===15)add(j,1,9,36,117);
      if(j===4||j===12||end&&[10,13,15].includes(j))add(j,1,9,38,j%4===0?105:63);
      if(j%2===0||section===1&&j%4===3)add(j,.6,9,j%4===2?46:42,j%4?53:38);
    }
    if(!song.voice&&(section!==0||b>=4))for(const degree of [0,2,4])add(0,15.65,3,pitch(chord+degree+7),56);
  }
  return notes.sort((a,b)=>a.at-b.at);
}

// Standard MIDI file, format 0. Resolve note-offs before retriggering a pitch.
function midi(song) {
  const bytes=text=>Array.from(text,c=>c.charCodeAt(0));
  const vlq=value=>{
    const out=[value&127];
    while(value>>=7)out.unshift((value&127)|128);
    return out;
  };
  const tempo=Math.round(60000000/song.bpm);
  const data=[0,255,3,song.title.length,...bytes(song.title),
    0,255,81,3,tempo>>16,(tempo>>8)&255,tempo&255,0,255,88,4,4,2,24,8];
  (song.programs||[80,81,38,89,80]).forEach((program,ch)=>data.push(0,192+ch,program));
  const events=[];
  for(const {at,len,ch,n,v} of score(song)){
    events.push([at,144+ch,n,v],[at+len,128+ch,n,0]);
  }
  let tick=0;
  for(const [at,status,n,v] of events.sort((a,b)=>a[0]-b[0]||a[1]-b[1])){
    data.push(...vlq(at-tick),status,n,v);
    tick=at;
  }
  data.push(...vlq(steps*24-tick),255,47,0);
  const size=data.length;
  return new Uint8Array([...bytes('MThd'),0,0,0,6,0,0,0,1,0,ppq,...bytes('MTrk'),
    size>>>24,(size>>>16)&255,(size>>>8)&255,size&255,...data]);
}

// Render in small batches, yielding to driving and station changes. Buffer playback keeps the beat steady
// even when the street renderer has a slow frame.
const rate=24000, tau=2*Math.PI;
async function render(song,buffer,cancelled=()=>false) {
  const left=buffer.getChannelData(0), right=buffer.getChannelData(1);
  const beat=60/song.bpm, tick=rate*beat/ppq;
  const echo=Math.round(rate*beat*.75), mellow=song===songs[1], rush=song===songs[2];
  const voice=song.voice, slow=voice&&song.bpm<120;
  let seed=571, last=performance.now();
  const random=()=>((seed=Math.imul(16807,seed)>>>0)/2147483648-1);
  const sine=x=>Math.sin(tau*x);
  // Band-limited pulse waves, with a softer triangle for the slow tune.
  const table=new Float32Array(2048);
  for(let i=0;i<table.length;i++){
    const x=i/2048;
    table[i]=sine(x)+sine(3*x)*(mellow?-.11:.33)+sine(5*x)*(mellow?.04:.18)
      +(rush?.46:.17)*sine(2*x)+.1*sine(7*x);
    if(voice==='pulse')table[i]=sine(x)+.56*sine(2*x)-.28*sine(4*x)-.16*sine(5*x);
    if(voice==='saw')table[i]=sine(x)-.46*sine(2*x)+.28*sine(x*3)-.2*sine(x*4)+.13*sine(5*x);
    if(voice==='laser')table[i]=sine(x)+.55*sine(x*3)+.24*sine(x*5);
    if(slow)table[i]=sine(x)+.17*sine(2*x)-.08*sine(3*x);
  }
  for(const {at,len,ch,n,v} of score(song)){
    const pos=Math.round(at*tick), sustain=len*tick/rate;
    const lead=ch===0||ch===4, percussion=ch===9;
    const length=percussion?(n===42?.055:n===46?.14:.23):sustain+(ch===3?.24:lead?.06:.019);
    const size=Math.min(left.length-pos,Math.ceil(length*rate));
    const hz=440*2**((n-69)/12), amp=v/127;
    const pan=ch===1?(at%96===0?-.48:.48):ch===3?(n%2?.36:-.36):ch===4?-.23:0;
    let phase=0, prior=0;
    for(let i=0;i<size;i++){
      const t=i/rate;
      let value;
      if(percussion){
        const noise=random(),high=noise-prior;
        prior=noise;
        if(n===36)value=.59*sine(48*t+2.9*(1-Math.exp(-40*t)))*Math.exp(-17*t);
        else if(n===45)value=.39*sine(107*t+1.2*(1-Math.exp(-49*t)))*Math.exp(-13*t);
        else if(n===38)value=(.27*noise+.19*sine(185*t)*Math.exp(-19*t))*Math.exp(-18*t);
        else value=.15*high*Math.exp(-(n===42?72:29)*t);
      }else{
        phase+=hz/rate*(lead&&t>.085?1+.0045*sine((t-.085)*5.8):1);
        const env=Math.min(1,t/(ch===3?.1:.003),Math.max(0,(length-t)/(length-sustain)));
        if(lead)value=.155*table[(phase*2048)&2047]*(.69+.31*Math.exp(-12*t));
        else if(ch===1)value=.13*table[(phase*2048)&2047]*Math.exp(-17*t);
        else if(ch===2)value=.255*(sine(phase)+.37*sine(phase*2)+.2*sine(phase*3))*(.68+.32*Math.exp(-16*t));
        else value=.059*(sine(phase)+.61*sine(phase*1.006)+.27*sine(phase*2));
        if(voice==='saw'&&lead)value=.65*value+.058*table[Math.floor(phase*2059)&2047];
        if(voice==='laser'&&lead)value*=.84+.16*sine(18*t);
        if(voice==='pulse'&&ch===2)value+=.05*table[(phase*2048)&2047];
        if(slow){
          if(ch===1)value=.114*(sine(phase)+.34*sine(3.001*phase))*Math.exp(-7*t);
          if(ch===2)value=.23*(sine(phase)+.19*sine(phase*2))*Math.exp(-1.1*t);
          if(lead&&voice==='keys')value=.175*sine(phase+.21*sine(2*phase)*Math.exp(-9*t))*(.58+.42*Math.exp(-8*t));
          if(lead&&voice==='glass')value=.121*(sine(phase)+.41*sine(phase*2.003)+.24*sine(phase*3.99)*Math.exp(-6*t));
          if(lead&&voice==='reed')value=.153*(sine(phase)+.3*sine(3*phase)*Math.exp(-4*t))*(.6+.4*Math.exp(-6*t));
        }
        value*=env;
      }
      const k=pos+i;
      value*=amp;
      left[k]+=value*(1-pan);
      right[k]+=value*(1+pan);
      if(ch===0&&k+echo<left.length){
        right[k+echo]+=.34*value;
        left[k+echo]+=.13*value;
        if(k+2*echo<left.length)left[k+2*echo]+=.16*value;
      }
    }
    if(performance.now()-last>7){
      await new Promise(resolve=>setTimeout(resolve,0));
      if(cancelled())return null;
      last=performance.now();
    }
  }
  for(let i=0;i<left.length;i++){
    const fade=Math.min(1,(left.length-i)/700);
    left[i]=fade*left[i]/(1+.6*Math.abs(left[i]));
    right[i]=fade*right[i]/(1+.6*Math.abs(right[i]));
  }
  return buffer;
}

function mount({pauseDriving,resumeDriving,read,save}) {
  const style=document.createElement('style');
  style.textContent=`
  .tools .tuner{color:var(--ice);background:#113042c2;border-color:#4ddff45e}
  .tools .tuner.live{background:var(--ice);color:#061725}
  header .tools .tuner{width:auto;padding:0 12px;font:bold 13px Arial}
  header .tools .tuner svg{width:18px;height:18px}
  .hudBar .tuner span{display:none}
  #radioCue{position:fixed;top:max(12%,68px);right:4%;z-index:12;max-width:90vw;
    padding:10px 14px;border-radius:9px;background:#0b142cee;border:1px solid #5ccff58f;
    color:var(--ice);font:bold 12px var(--mono);box-shadow:0 6px 20px #03041457;pointer-events:none}
  #sprintRadio{--edge:#92b8ff30;--frost:#afc1dc;--pink:#ff71aa;
    width:min(420px,calc(100vw - 20px));max-width:none;max-height:94dvh;padding:0;
    background:linear-gradient(155deg,#142038,#090e1e 64%);color:#f5f9ff;border:1px solid #7695c571;
    border-radius:19px;box-shadow:0 20px 70px #020611b0;overflow:auto;overscroll-behavior:contain;
    text-align:left;font:14px/1.3 Arial,sans-serif;touch-action:pan-y}
  #sprintRadio::backdrop{background:#000519b8;backdrop-filter:blur(6px)}
  #sprintRadio button,#sprintRadio a{border-radius:8px;transition:background .15s}
  #sprintRadio button:hover,#sprintRadio a:hover{background:#a9cbff23}
  #sprintRadio .rtop,#sprintRadio .rrow,#sprintRadio .rlevel,#sprintRadio .rplay,#sprintRadio .rmeta{display:flex;align-items:center;gap:12px}
  #sprintRadio .rtop{position:sticky;top:0;background:#111b2f;z-index:1;
    padding:8px 15px 8px 19px;border-bottom:1px solid var(--edge)}
  #sprintRadio .rname{font:italic 18px var(--display);letter-spacing:.025em}
  #sprintRadio .rname b{color:var(--ice);font:inherit}
  #sprintRadio .rclose{width:36px;height:36px;font-size:24px;background:#ffffff0b}
  #sprintRadio .roff{margin-left:auto;border:1px solid var(--edge);font:bold 12px Arial;padding:9px 12px}
  #sprintRadio .rcover{background:linear-gradient(#160e38,#782a8e 65%,#ff5279);height:122px;position:relative;isolation:isolate;overflow:hidden}
  #sprintRadio .rcover svg{position:absolute;width:100%;height:100%;inset:0;stroke:none;z-index:-1}
  #sprintRadio .rcover strong{position:absolute;top:18px;left:19px;font:italic 26px/1.06 var(--display);text-shadow:1px 2px 9px #0c0622}
  #sprintRadio .rstatus{position:absolute;inset:auto 0 0;padding:8px 19px;color:var(--ice);background:#07091bd9;font:700 12px var(--mono)}
  #sprintRadio .rinner{padding:14px 18px 16px}
  #sprintRadio .rmeta{justify-content:space-between;font:700 10px var(--mono);letter-spacing:.13em;color:var(--frost);margin:1px 0 9px}
  #sprintRadio .rrow{gap:4px;border-block-start:1px solid var(--edge)}
  #sprintRadio .rplay{flex:1;text-align:left;padding:9px 5px;gap:10px;font:bold 14px Arial}
  #sprintRadio .rplay i{display:grid;place-items:center;width:31px;height:31px;background:#1c2d4b;border-radius:50%;font:12px Arial}
  #sprintRadio .rplay[aria-pressed=true]{color:var(--ice)}
  #sprintRadio .rplay[aria-pressed=true] i{color:#071222;background:var(--ice)}
  #sprintRadio .rplay small{margin-left:auto;color:var(--frost);font:11px var(--mono)}
  #sprintRadio .rrow a{font:11px var(--mono);border:1px solid var(--edge);color:#c7d8fa;padding:8px}
  #sprintRadio .rlevel{font:12px var(--mono);color:var(--frost);padding:11px 0 15px}
  #sprintRadio input{flex:1;min-width:55px;accent-color:var(--ice)}
  #sprintRadio .rnext{color:var(--ice);padding:7px 9px;border:1px solid #30f9ff59}
  #sprintRadio .rorion{background:linear-gradient(110deg,#39203896,#231a39);border:1px solid #ff8ab130;border-radius:11px;padding:13px}
  #sprintRadio .rorion b{color:var(--pink);font:700 11px var(--mono);letter-spacing:.12em}
  #sprintRadio .rorion strong{display:block;font-size:16px;margin:5px 0}
  #sprintRadio .rorion p{font:12px/1.4 Arial;color:#decfe4;margin:0 0 10px}
  #sprintRadio .rload{background:#fb658f;color:#150820;font:bold 13px Arial;padding:10px 14px}
  #sprintRadio .rload:hover{background:#ff91b9}
  #sprintRadio iframe{border:0;display:block;width:100%;height:255px;margin:10px 0}
  #sprintRadio .rorion a{display:inline-block;margin-bottom:5px;font-size:12px;text-decoration:underline}
  #sprintRadio .rhelp{margin-top:12px;text-align:center;color:var(--frost);font:11px var(--mono)}
  @media(max-width:760px){header .tools .tuner span{display:none}header .tools .tuner{width:33px;padding:0}.logo{min-width:0}}
  @media(max-width:540px) and (orientation:portrait){
    .isTown #record{max-width:31vw;font-size:11px;line-height:1.35}
    .isTown #modelLabel{max-width:55vw}
    .isTown #spec{font-size:clamp(8px,2.2vw,10px);letter-spacing:.055em}
  }
  @media(max-width:460px){header .tools{gap:4px}header .tools .store{padding:0 6px;font-size:11px}
    header .tools .store svg{display:none}header .logo{font-size:13px}header .tools .icon{width:30px}
    header .tools .tuner,.hudBar .tuner{flex-shrink:0}header .logo:before{width:1.3em}
    header{padding-inline:10px}.isTown .hudBar{gap:3px}.isTown .hudBar .tools{gap:2px}
    #sprintRadio .rinner{padding:12px}#sprintRadio .rplay{font-size:13px;gap:6px}
    #sprintRadio .rtop{gap:6px}#sprintRadio .rname{font-size:16px}}
  @media(max-width:375px){header .tools .audio{width:26px}header .tools{gap:3px}header .logo{font-size:11px}header .logo:before{display:none}
    .isTown .hudBar .icon{width:25px}.isTown #hud{padding-inline:7px}
    #sprintRadio .rplay small{display:none}}
  #sprintRadio .rcover strong{white-space:pre-line;letter-spacing:.025em}
  #sprintRadio[data-station="1"]{--ice:#ff976c}
  #sprintRadio[data-station="2"]{--ice:#64f5ce}
  #sprintRadio .rcover svg{display:none}
  #sprintRadio[data-station="0"] .rmix,#sprintRadio[data-station="1"] .rfast,#sprintRadio[data-station="2"] .rslow{display:block}
  #sprintRadio .rstations{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin-bottom:11px}
  #sprintRadio .rstations button{min-height:39px;border:1px solid var(--edge);color:#dce9ff;font:bold 13px Arial;letter-spacing:.015em}
  #sprintRadio .rstations [aria-pressed=true]{background:var(--ice);color:#040f24;border-color:transparent}
  #sprintRadio .rmeta{margin:0 0 5px;text-transform:uppercase;letter-spacing:.08em}
  #sprintRadio .rmeta label{cursor:pointer;display:flex;align-items:center;gap:5px;min-height:26px;
    letter-spacing:0;text-transform:none;font:bold 12px Arial;color:var(--ice)}
  #sprintRadio #allSongs{min-width:0;width:16px;height:16px;margin:0;cursor:pointer}
  #sprintRadio .rstatus{font-size:clamp(10px,3vw,12px)}
  #sprintRadio .rlevel{padding:9px 0 11px}
  @media(max-width:360px){
    #sprintRadio .rstations button{font-size:12px}
    #sprintRadio .rmeta{font-size:9px}
    #sprintRadio .rcover strong{font-size:22px;left:14px}
    #sprintRadio .rstatus{padding-inline:12px}
  }
  #sprintRadio .rair{border:1px solid var(--edge);background:#14213a8f;border-radius:11px;padding:10px 12px;margin:0 0 11px}
  #sprintRadio .rairline{display:flex;align-items:center;gap:6px}
  #sprintRadio .rair label{display:flex;align-items:center;gap:8px;cursor:pointer;font-weight:bold;margin-right:auto}
  #sprintRadio #onAir{accent-color:var(--ice);width:16px;height:16px;min-width:0;margin:0}
  #sprintRadio .rair small{display:block;color:#b9c9e2;margin-top:2px;font:11px/1.3 Arial;font-weight:400}
  #sprintRadio .rair button{transition:none;font:700 12px Arial;border:1px solid var(--edge);padding:9px 7px;min-width:53px;color:var(--ice)}
  #sprintRadio .rair button[aria-pressed=true]{background:var(--ice);color:#11182a}
  #sprintRadio .rair button:disabled{opacity:.4;cursor:default}
  #sprintRadio .rcaption{color:#eef5ff;border-top:1px solid var(--edge);margin:9px 0 0;padding:9px 0 2px;
    font:13px/1.36 Arial}
  #sprintRadio .rcaption b{display:block;color:var(--ice);font:700 11px/1.4 var(--mono);margin-bottom:4px}
  @media(max-width:360px){
    #sprintRadio .rair{padding:9px}
    #sprintRadio .rair label{font-size:13px;gap:5px}
    #sprintRadio .rair small{font-size:10px}
    #sprintRadio .rair button{min-width:45px;padding-inline:4px}
  }
  @media(max-height:560px){#sprintRadio .rcover{height:31px}#sprintRadio .rcover strong{display:none}}
  `;
  document.head.append(style);
  const panel=document.createElement('dialog');
  panel.id='sprintRadio';
  panel.setAttribute('aria-labelledby','stationTitle');
  panel.innerHTML=`
    <div class="rtop">
      <div id="stationTitle" class="rname">SPRINT <b>RADIO</b></div>
      <button class="roff" title="Stop all music">Stop</button>
      <button class="rclose" aria-label="Close radio" autofocus>×</button>
    </div>
    <div class="rcover">
      <svg class="rmix" viewBox="0 0 420 122" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="rsun" x2="0" y2="1"><stop stop-color="#fff5af"/><stop offset=".6" stop-color="#ff7c63"/><stop offset="1" stop-color="#ff258e"/></linearGradient>
          <pattern id="rshine" width="9" height="5" patternUnits="userSpaceOnUse"><path d="M0 1h4" stroke="#6d9bfe" stroke-width="1.4"/></pattern>
        </defs>
        <circle cx="311" cy="60" r="50" fill="url(#rsun)"/>
        <path d="M258 37h107m-107 7h107m-107 8h107m-107 10h107m-107 11h107" stroke="#872968" stroke-width="2"/>
        <path d="M0 77h191V56h15v16h6V45h6v-6h7v6h5v33h7V31h21v35h13V49h6V37h4q5-16 10 0h3v12h5v29h13V57h17v14h19V35l20-7v30h14v10h9V42h35v81H0" fill="#261959"/>
        <path d="M239 34h16v49h-16zM280 50h15v26h-15zM350 39h13v44h-13zM395 45h23v40h-23z" fill="url(#rshine)"/>
        <path d="M0 76l174 7 59-3 74-1 113-11v55H0z" fill="#100d30"/>
        <g stroke="#65edff" stroke-width="1.3" fill="none"><path d="M175 92l245-20M198 89l30-19 39 14 39-32 41 26 43-32 30 13M228 70l78-18 84-6M228 70v17m39-23v20m39-32v29m41-32v29m43-32v28"/></g>
        <path d="M0 85l160 2m-124-7 149 5" stroke="#ff66bd" stroke-width="1.4"/>
      </svg>
      <svg class="rfast" viewBox="0 0 420 122" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="redlineHorizon" x2="0" y2="1">
            <stop stop-color="#100b23"/><stop offset=".44" stop-color="#a1224e"/>
            <stop offset=".65" stop-color="#ff692b"/><stop offset="1" stop-color="#ffa62e"/>
          </linearGradient>
          <pattern id="rgrid" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="skewX(-25)">
            <path d="M0 0h7v7H0zM7 7h7v7H7z" fill="#ffb980" opacity=".26"/>
          </pattern>
        </defs>
        <rect width="420" height="122" fill="url(#redlineHorizon)"/>
        <path d="M0 0h220l-68 94H0z" fill="#210e2f"/>
        <path d="M165 0h74l-68 94H99z" fill="url(#rgrid)"/>
        <path d="M159 72h28V51h6V30h17v36h7V40h6v-7h9v27h16V27h21v33h7V43h13v20h13V52h9v14h13V48h8v12h10V42h13v18h10V32h18v12h14V16h23v90H126z" fill="#340f30"/>
        <path d="M161 85l112-17 51-4 96 1v53H141z" fill="#140b24"/>
        <path d="M140 93l170-28-62 29m80-29 47 27M329 65l99 18M321 66l-4 12-5 16" stroke="#ff9845" stroke-width="1.5"/>
        <path d="M191 71l119-7M181 75l118-9m8 1-134 22M336 62l84-16M337 65l83-4M338 66l82 3" stroke="#ff3d67" stroke-width="2"/>
        <path d="M296 65L175 72m79 0-105 11m195-21 76-12M343 67l77 9" stroke="#fff292" stroke-width="1.3"/>
        <path d="M264 84l4-12 10-4 9-12 34-3 13 12 5 2 2 13-5 5-63 5z" fill="#130c19" stroke="#fa566e" stroke-width="1.6"/>
        <path d="M282 67l8-10 29-2 9 9z" fill="#623359"/>
        <path d="M265 66l72-5" stroke="#280922" stroke-width="3"/>
        <path d="M277 67v3m53-6v3" stroke="#080d19" stroke-width="2"/>
        <path d="M268 77l23-2m24-2 21-2" stroke="#ff003b" stroke-width="6"/>
        <path d="M268 76l23-2m24-2 21-2" stroke="#ffa28e" stroke-width="2"/>
        <path d="M282 84l-21 11m68-13 31 10" stroke="#ff165d" stroke-width="3" opacity=".6"/>
      </svg>
      <svg class="rslow" viewBox="0 0 420 122" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="riverNight" x2="0" y2="1">
            <stop stop-color="#131449"/><stop offset=".46" stop-color="#256b99"/>
            <stop offset=".6" stop-color="#46ccc5"/><stop offset=".61" stop-color="#163168"/><stop offset="1" stop-color="#12092e"/>
          </linearGradient>
        </defs>
        <rect width="420" height="122" fill="url(#riverNight)"/>
        <circle cx="311" cy="39" r="33" fill="#77ffdf" opacity=".1"/>
        <circle cx="311" cy="39" r="25" fill="#cbfff9"/>
        <g stroke="#acffed" stroke-width="1.6"><path d="M62 12h1m59 3h1m31 21h1m70-11h1m26-16h1m16 15h1m98 5h1m14-18h1m11 32h1"/></g>
        <path d="M0 67l45-9 39 3 19-3 86 6 45-7 36 3 31-11 24 4 22-13 45 5 31-9v38H0z" fill="#10506b"/>
        <path d="M0 74h133V59h18v9h8V42h7v-5h5v20h13v-8h11v25h118l45-16 14 3 27-7 25 4v17H0z" fill="#121b49"/>
        <g stroke="#171747" stroke-width="2"><path d="M170 61h260M232 31v45m6-45v45m116-55v54m6-54v54M232 36q52 46 122-10m-122 10q-22 20-67 23m195-33q26 22 70 26"/></g>
        <path d="M173 62h247m-250-4q40-2 62-23 56 44 122-10 32 23 72 26" stroke="#ffe29b" stroke-width="1.7" stroke-dasharray="1 5"/>
        <path d="M292 73h34m-19 4h33m-59 1h16m-3 3h38m-49 5h51m-40 3h22m-150-8h29m-23 3h33m25-5h23m-47 8h56m90-9h41m-28 8h54" stroke="#76f5e7" stroke-width="1.5" opacity=".72"/>
      </svg>
      <strong></strong>
      <div class="rstatus" role="status">Select a track to play</div>
    </div>
    <div class="rinner">
      <div role="group" aria-label="Play an offline station" class="rstations"></div>
      <div class="rmeta"><span></span><label><input type="checkbox" id="allSongs">Play all 9</label></div>
      <div class="rlist"></div>
      <div class="rlevel"><label for="midiLevel">Volume</label><input id="midiLevel" type="range" min="0" max="100" step="1"><button class="rnext">Next ▸▸</button></div>
      <div class="rair">
        <div class="rairline">
          <label><input id="onAir" type="checkbox"><span>DJ Exit Nine<small>DJ breaks &amp; fictional ads</small></span></label>
          <button class="hearDJ" title="Play a DJ break">▶ DJ</button>
          <button class="hearAd" title="Play a fictional local ad">▶ Ad</button>
        </div>
        <div class="rcaption" hidden><b></b><span></span></div>
      </div>
      <div class="rorion">
        <b>TRACKER ARCHIVE &nbsp; / &nbsp; 2001–04</b>
        <strong>Dualtrax · Best of Orion</strong>
        <p>Original keygen music. Connect to SoundCloud to listen online.</p>
        <button class="rload">Load SoundCloud</button>
        <div class="rstream" hidden></div>
      </div>
      <div class="rhelp">T · Radio &nbsp; N · Skip &nbsp; × · Back to game</div>
    </div>`;
  document.body.append(panel);
  const find=selector=>panel.querySelector(selector);
  const level=find('#midiLevel'), stream=find('.rstream'), load=find('.rload');
  const status=find('.rstatus'), buttons=[], plays=[];
  // Cache only two full stereo buffers. Cancel any unfinished render on a retune.
  const cache=new Map();
  const cue=document.createElement('div');
  cue.id='radioCue';
  cue.hidden=true;
  cue.setAttribute('role','status');
  document.body.append(cue);
  let cueTimeout;
  let context, gain, source, current=-1, version=0, resumeAfterClose=false;
  level.value=read('musicVolume','55');
  level.oninput=()=>{
    save('musicVolume',level.value);
    if(gain)gain.gain.setTargetAtTime(level.value/100,context.currentTime,.018);
  };
  // One locally produced reel. Entries are [start, duration, label, transcript].
  const segments=[
    [0.058,6.619,"Midnight Mixtape","Hey Louisville! DJ Exit Nine here. Windows down, volume up. This is Midnight Mixtape."],
    [6.793,6.384,"Redline FM","If your shift just ended, mine just started. DJ Exit Nine, on Redline FM."],
    [13.293,6.277,"Riverwave","Lights on the water, city in the mirror. I’m DJ Exit Nine, and this is Riverwave."],
    [19.686,4.379,"Second Street","Hear that echo on Second Street? That’s the bridge singing back."],
    [24.181,4.358,"Night crew","To the night crew rolling down Main, I saved this one for you."],
    [28.655,5.638,"Across the river","Somebody in Jeffersonville just requested more bass. Kentucky, you heard ’em."],
    [34.409,5.659,"Fourth Street","The request line’s still blinking. Okay, one more for the folks on Fourth Street."],
    [40.185,7.568,"Crankshaft Coffee","At Crankshaft Coffee on Main, cold brew comes in three sizes. Regular, large, and “I can see sound.”"],
    [47.869,6.864,"Rattle & Roll Garage","Got a mystery rattle? Try Rattle and Roll Garage, off Fourth Street. If it’s a loose quarter, you can keep it."],
    [54.849,6.523,"Second Street Slice Pit","Second Street Slice Pit. From zero to pepperoni in six minutes flat. Pit stops welcome!"],
    [61.487,7.184,"River Fog Car Wash","River Fog Car Wash. We clean every inch of your ride. Even that one french fry between the seats."]
  ];
  const voices=find('#onAir'), hearDJ=find('.hearDJ'), hearAd=find('.hearAd');
  const caption=find('.rcaption');
  voices.checked=read('radioVoices','1')!=='0';
  let reel, air=null, started=0, completed=0;
  const intros=new Set();
  function syncAir(){
    const spot=air&&air.index>=7;
    for(const button of [hearDJ,hearAd]){
      const isAd=button===hearAd;
      const active=!!air&&isAd===spot;
      button.disabled=!voices.checked||!stream.hidden;
      button.setAttribute('aria-pressed',String(active));
      button.textContent=active?(isAd?'Ad ›':'DJ ›'):(isAd?'▶ Ad':'▶ DJ');
      button.title=isAd?'Play a fictional local ad':'Play a DJ break';
      button.setAttribute('aria-label',button.title);
    }
    caption.hidden=!air;
    find('.rnext').textContent=air?'Skip ▸▸':'Next ▸▸';
    if(air){
      const [,,name,words]=segments[air.index];
      find('.rcaption b').textContent=(spot?'LOCAL AD · ':'DJ EXIT NINE · ')+name;
      find('.rcaption span').textContent=words;
    }
  }
  async function audioReady(){
    if(!context){
      context=new (window.AudioContext||window.webkitAudioContext)();
      gain=context.createGain();
      gain.gain.value=level.value/100;
      gain.connect(context.destination);
    }
    if(context.state!=='running')await context.resume();
  }
  // A missing or slow reel must never strand playback between songs.
  function loadReel(){
    if(!reel){
      const controller=new AbortController();
      const timeout=setTimeout(()=>controller.abort(),4000);
      reel=fetch('./sprint-airtime.mp3',{signal:controller.signal})
        .then(response=>{
          if(!response.ok)throw Error('Radio reel unavailable');
          return response.arrayBuffer();
        })
        .then(data=>context.decodeAudioData(data))
        .then(buffer=>{
          const last=segments[segments.length-1];
          if(buffer.duration<last[0]+last[1])throw Error('Incomplete radio reel');
          return buffer;
        })
        .catch(()=>{reel=null;return null})
        .finally(()=>clearTimeout(timeout));
    }
    return reel;
  }
  function rotateClip(key,first,count){
    const cursor=parseInt(read(key,'0'),10);
    const index=Number.isInteger(cursor)&&cursor>=0&&cursor<count?cursor:0;
    save(key,(index+1)%count);
    return first+index;
  }
  const djClip=()=>rotateClip('radioTalk',3,4);
  const adClip=()=>rotateClip('radioSpot',7,4);
  function flash(message,duration){
    if(panel.open)return;
    clearTimeout(cueTimeout);
    cue.textContent=message;
    cue.hidden=false;
    cueTimeout=setTimeout(()=>{cue.hidden=true},duration);
  }
  function finishBreak(failed=false){
    const pending=air?.pending;
    if(pending)play(pending.track,pending.offset);
    else{
      stop();
      if(failed)update('Voice unavailable · Music still works');
    }
  }
  // One source at a time. A preview returns to the exact playhead it interrupted.
  async function broadcast(index,pending){
    stop();
    const id=version;
    air={index,pending};
    const [from,duration,name]=segments[index];
    const label=(index>=7?'Ad · ':'DJ · ')+name;
    update('Tuning in · '+name);
    try{
      await audioReady();
      if(id!==version)return;
      const buffer=await loadReel();
      if(id!==version)return;
      if(!buffer){finishBreak(true);return}
      source=context.createBufferSource();
      source.buffer=buffer;
      source.connect(gain);
      source.onended=()=>{if(id===version)finishBreak()};
      source.start(0,from,duration);
      if(index<3)intros.add(index);
      update(label);
      flash(label,duration*1000);
    }catch{
      if(id===version)finishBreak(true);
    }
  }
  function preview(ad){
    const pending=air?air.pending:current<0?null:{
      track:current,offset:source?Math.max(0,context.currentTime-started):0
    };
    broadcast(ad?adClip():intros.has(station)?djClip():station,pending);
  }
  function afterSong(){
    const track=nextTrack(), upcoming=stationOf(track);
    if(voices.checked){
      completed++;
      let clip;
      if(completed%3===2)clip=adClip();
      else if(upcoming!==station)clip=upcoming;
      else if(completed%3===1)clip=djClip();
      if(clip!==undefined){
        showStation(upcoming);
        broadcast(clip,{track,offset:0});
        return;
      }
    }
    play(track);
  }
  hearDJ.onclick=()=>preview(false);
  hearAd.onclick=()=>preview(true);
  voices.onchange=()=>{
    save('radioVoices',voices.checked?'1':'0');
    if(!voices.checked&&air)finishBreak();
    else syncAir();
  };
  function update(message) {
    status.textContent=message;
    syncAir();
    const playing=current>=0||!!air||!stream.hidden;
    for(const button of buttons){
      button.classList.toggle('live',playing);
      button.title=playing?'Sprint Radio · '+message:'Sprint Radio (T)';
    }
    plays.forEach((button,i)=>{
      button.setAttribute('aria-pressed',String(current===i));
      button.querySelector('i').textContent=current===i?'■':'▶';
    });
  }
  function stop(){
    version++;
    air=null;
    cue.hidden=true;
    if(source){
      source.onended=null;
      source.stop();
      source.disconnect();
      source=null;
    }
    stream.replaceChildren();
    stream.hidden=true;
    load.hidden=false;
    current=-1;
    update('Select a track to play');
  }
  async function play(i,offset=0) {
    stop();
    const id=version, song=songs[i];
    showStation(stationOf(i));
    current=i;
    update('Tuning in · '+song.title);
    try{
      await audioReady();
      if(id!==version)return;
      let buffer=cache.get(i);
      if(!buffer){
        if(cache.size>=2)cache.delete(cache.keys().next().value);
        const count=Math.round(rate*steps*15/song.bpm);
        buffer=await render(song,context.createBuffer(2,count,rate),()=>id!==version);
        if(id!==version||!buffer)return;
      }
      cache.delete(i);
      cache.set(i,buffer);
      source=context.createBufferSource();
      source.buffer=buffer;
      source.connect(gain);
      source.onended=()=>{if(id===version)afterSong()};
      started=context.currentTime-offset;
      source.start(0,offset);
      update('0'+(i+1)+'  /  '+song.title+'  ·  '+song.bpm+' BPM');
      flash('♫  '+song.title,2400);
      if(voices.checked)loadReel();
    }catch{
      if(id===version){
        cache.delete(i);
        stop();
        update('Audio unavailable · Download the MIDI below');
      }
    }
  }
  const all=find('#allSongs');
  all.checked=read('allStations','1')!=='0';
  all.onchange=()=>save('allStations',all.checked?'1':'0');
  let station=Number(read('radioStation','0'));
  if(!Number.isInteger(station)||!stations[station])station=0;
  const tuners=stations.map((entry,index)=>{
    const button=document.createElement('button');
    button.textContent=entry.name;
    button.title='Play '+entry.name;
    button.onclick=()=>{
      if(station===index&&current>=0)return;
      showStation(index);
      if(voices.checked)broadcast(index,{track:entry.first,offset:0});
      else play(entry.first);
    };
    find('.rstations').append(button);
    return button;
  });
  function showStation(index) {
    if(station!==index)save('radioStation',index);
    station=index;
    panel.dataset.station=String(index);
    find('.rcover strong').textContent=stations[index].title;
    find('.rmeta span').textContent=stations[index].genre;
    tuners.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
    plays.forEach((button,i)=>button.parentElement.hidden=stationOf(i)!==index);
  }
  function nextTrack(){
    const first=stations[station].first;
    let i=current<0?first:(current+1)%songs.length;
    if(!all.checked&&stationOf(i)!==station)i=first;
    return i;
  }
  function next(){
    if(air)finishBreak();
    else play(nextTrack());
  }
  songs.forEach((song,i)=>{
    const row=document.createElement('div');
    row.className='rrow';
    row.innerHTML='<button class="rplay"><i aria-hidden="true">▶</i>'+song.title+'<small>'+song.bpm+' BPM</small></button><a>.mid ↓</a>';
    const link=row.querySelector('a');
    link.download=song.title.replaceAll(' ','-')+'.mid';
    link.setAttribute('aria-label','Download '+song.title+' MIDI');
    link.href=URL.createObjectURL(new Blob([midi(song)],{type:'audio/midi'}));
    const button=row.querySelector('button');
    button.onclick=()=>current===i?stop():play(i);
    plays.push(button);
    find('.rlist').append(row);
  });
  // No frame, remote script, preconnect or streaming request before this action.
  load.onclick=()=>{
    stop();
    const frame=document.createElement('iframe');
    frame.title='Dualtrax · Best of Orion Keygen Music on SoundCloud';
    frame.allow='autoplay; encrypted-media';
    frame.src='https://w.soundcloud.com/player/?url=https%3A%2F%2Fapi.soundcloud.com%2Fplaylists%2F2235284&color=%23ff4967&auto_play=false&visual=false&show_artwork=true&show_comments=false&show_playcount=false&show_user=true';
    const fallback=document.createElement('a');
    fallback.href='https://soundcloud.com/dualtrax/sets/orion-keygen-music';
    fallback.textContent='Open playlist on SoundCloud ↗';
    fallback.target='_blank';
    fallback.rel='noopener noreferrer';
    stream.append(frame,fallback);
    stream.hidden=false;
    load.hidden=true;
    update('SoundCloud · Dualtrax / Orion');
    panel.scrollTop=panel.scrollHeight;
  };
  function toggle(){
    if(panel.open){panel.close();return}
    resumeAfterClose=pauseDriving();
    panel.showModal();
    cue.hidden=true;
    panel.scrollTop=stream.hidden?0:panel.scrollHeight;
  }
  panel.addEventListener('close',()=>{
    if(resumeAfterClose&&!document.hidden)resumeDriving();
    resumeAfterClose=false;
  });
  panel.addEventListener('click',event=>{
    if(event.target!==panel)return;
    const r=panel.getBoundingClientRect();
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)panel.close();
  });
  find('.rclose').onclick=toggle;
  find('.roff').onclick=stop;
  find('.rnext').onclick=next;
  for(const toolbar of document.querySelectorAll('header .tools,.hudBar .tools')){
    const button=document.createElement('button');
    button.className='icon tuner';
    button.setAttribute('aria-label','Sprint Radio');
    button.setAttribute('aria-haspopup','dialog');
    button.setAttribute('aria-keyshortcuts','T');
    button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 17V6l12-3v12M8 10l12-3"/><ellipse cx="5" cy="18" rx="3" ry="2.5"/><ellipse cx="17" cy="16" rx="3" ry="2.5"/></svg><span>Radio</span>';
    button.onclick=toggle;
    toolbar.querySelector('.audio').before(button);
    buttons.push(button);
  }
  showStation(station);
  update('Select a station or track to play');
  window.addEventListener('pagehide',stop);
  return {panel,toggle,next};
}
window.createSprintRadio=mount;
})();
