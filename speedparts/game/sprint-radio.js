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
  }
];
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
    for(let j=0;j<16;j++){
      if(/[0-9ab]/.test(riff[j])){
        let len=1;
        while(riff[j+len]==='.')len++;
        const degree=parseInt(riff[j],12);
        add(j,len*.91,0,pitch(degree+14),j%4?90:108);
        if(section===3 && len>1) add(j,len*.78,4,pitch(degree+12),54);
      }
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
    if(section!==0||b>=4)for(const degree of [0,2,4])add(0,15.65,3,pitch(chord+degree+7),56);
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
  [80,81,38,89,80].forEach((program,ch)=>data.push(0,192+ch,program));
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

// Render once per tune in small batches. Buffer playback keeps the beat steady
// even when the street renderer has a slow frame.
const rate=24000, tau=2*Math.PI;
async function render(song,buffer) {
  const left=buffer.getChannelData(0), right=buffer.getChannelData(1);
  const beat=60/song.bpm, tick=rate*beat/ppq;
  const echo=Math.round(rate*beat*.75), mellow=song===songs[1], rush=song===songs[2];
  let seed=571, last=performance.now();
  const random=()=>((seed=Math.imul(16807,seed)>>>0)/2147483648-1);
  const sine=x=>Math.sin(tau*x);
  // Band-limited pulse waves, with a softer triangle for the slow tune.
  const table=new Float32Array(2048);
  for(let i=0;i<table.length;i++){
    const x=i/2048;
    table[i]=sine(x)+sine(3*x)*(mellow?-.11:.33)+sine(5*x)*(mellow?.04:.18)
      +(rush?.46:.17)*sine(2*x)+.1*sine(7*x);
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
        else if(n===38)value=(.27*noise+.19*sine(185*t)*Math.exp(-19*t))*Math.exp(-18*t);
        else value=.15*high*Math.exp(-(n===42?72:29)*t);
      }else{
        phase+=hz/rate*(lead&&t>.085?1+.0045*sine((t-.085)*5.8):1);
        const env=Math.min(1,t/(ch===3?.1:.003),Math.max(0,(length-t)/(length-sustain)));
        if(lead)value=.155*table[(phase*2048)&2047]*(.69+.31*Math.exp(-12*t));
        else if(ch===1)value=.13*table[(phase*2048)&2047]*Math.exp(-17*t);
        else if(ch===2)value=.255*(sine(phase)+.37*sine(phase*2)+.2*sine(phase*3))*(.68+.32*Math.exp(-16*t));
        else value=.059*(sine(phase)+.61*sine(phase*1.006)+.27*sine(phase*2));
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
      <svg viewBox="0 0 420 122" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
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
      <strong>MIDNIGHT<br>MIXTAPE</strong>
      <div class="rstatus" role="status">Select a track to play</div>
    </div>
    <div class="rinner">
      <div class="rmeta"><span>ORIGINAL MIDI</span><span>OFFLINE &nbsp; / &nbsp; 03</span></div>
      <div class="rlist"></div>
      <div class="rlevel"><label for="midiLevel">MIDI vol</label><input id="midiLevel" type="range" min="0" max="100" step="1"><button class="rnext">Next ▸▸</button></div>
      <div class="rorion">
        <b>TRACKER ARCHIVE &nbsp; / &nbsp; 2001–04</b>
        <strong>Dualtrax · Best of Orion</strong>
        <p>Original keygen music. Connect to SoundCloud to listen online.</p>
        <button class="rload">Load SoundCloud</button>
        <div class="rstream" hidden></div>
      </div>
      <div class="rhelp">T · Radio &nbsp; N · Next MIDI &nbsp; × · Back to game</div>
    </div>`;
  document.body.append(panel);
  const find=selector=>panel.querySelector(selector);
  const level=find('#midiLevel'), stream=find('.rstream'), load=find('.rload');
  const status=find('.rstatus'), buttons=[], plays=[], cache=[];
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
  function update(message) {
    status.textContent=message;
    const playing=current>=0||!stream.hidden;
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
  async function play(i) {
    stop();
    const id=version, song=songs[i];
    current=i;
    update('Tuning in · '+song.title);
    try{
      if(!context){
        context=new (window.AudioContext||window.webkitAudioContext)();
        gain=context.createGain();
        gain.gain.value=level.value/100;
        gain.connect(context.destination);
      }
      if(context.state!=='running')await context.resume();
      if(id!==version)return;
      if(!cache[i]){
        const count=Math.round(rate*steps*15/song.bpm);
        cache[i]=render(song,context.createBuffer(2,count,rate));
      }
      const buffer=await cache[i];
      if(id!==version)return;
      source=context.createBufferSource();
      source.buffer=buffer;
      source.connect(gain);
      source.onended=()=>{if(id===version)next()};
      source.start();
      update('0'+(i+1)+'  /  '+song.title+'  ·  '+song.bpm+' BPM');
      if(!panel.open){
        clearTimeout(cueTimeout);
        cue.textContent='♫  '+song.title;
        cue.hidden=false;
        cueTimeout=setTimeout(()=>{cue.hidden=true},2400);
      }
    }catch{
      cache[i]=null;
      if(id===version){
        stop();
        update('Audio unavailable · Download the MIDI below');
      }
    }
  }
  function next(){play((current+1)%songs.length)}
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
  update('Select a track to play');
  window.addEventListener('pagehide',stop);
  return {panel,toggle,next};
}
window.createSprintRadio=mount;
})();
