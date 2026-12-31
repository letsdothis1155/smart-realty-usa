// Per-room textile swatch, reused on the rug, accent pillows and bed throw.
// Coordinates repeat at the edges. Pattern size is set in centimetres by the model.
export function weaveTile(canvas,design) {
  const ctx=canvas.getContext("2d");
  ctx.fillStyle="#faf8f3";
  ctx.fillRect(0,0,256,256);
  ctx.save();
  ctx.strokeStyle=design.accent;
  ctx.globalAlpha=.28;
  function line(x,y,x2,y2,width) {
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.lineTo(x2,y2);
    ctx.lineWidth=width;
    ctx.stroke();
  }
  switch(design.textile) {
    case "plaid":
    case "stripe":
      for(const [x,width] of [[20,4],[40,14],[60,4],[150,2],[166,2]]) {
        line(x,0,x,256,width);
        if(design.textile==="plaid") line(0,x,256,x,width);
      }
      break;
    case "lozenge":
      ctx.translate(128,128);
      ctx.rotate(Math.PI/4);
      for(const size of [46,112,128,174]) {
        ctx.lineWidth=size===112?10:4;
        ctx.strokeRect(-size/2,-size/2,size,size);
      }
      break;
    case "arch":
      ctx.lineWidth=5;
      for(let row=0;row<=2;row++) for(const x of row===1?[0,256]:[128]) {
        for(let r=20;r<128;r+=21) {
          ctx.beginPath();
          ctx.arc(x,row*128,r,Math.PI,2*Math.PI);
          ctx.stroke();
        }
      }
      break;
    default:
      for(const size of [94,104]) {
        ctx.lineWidth=5;
        ctx.strokeRect(128-size,128-size,2*size,2*size);
      }
  }
  ctx.restore();
  ctx.fillStyle="#67482f22";
  for(let i=0;i<256;i+=4) ctx.fillRect(0,i,256,1);
  ctx.fillStyle="#ffffff44";
  for(let i=2;i<256;i+=4) ctx.fillRect(i,0,1,256);
}

// Paint a coordinated cut-paper landscape on the framed print, with the
// proportions of the original frame. No network requests or random rerolls.
export function printArt(canvas,design) {
  const ctx=canvas.getContext("2d");
  const {accent,secondary,wood,linen,walnut,rotation}=design;
  const {width:w,height:h}=canvas;
  ctx.fillStyle="#f1ead9";
  ctx.fillRect(0,0,w,h);
  ctx.fillStyle=wood;
  ctx.beginPath();
  ctx.arc(w*(.5+.31*Math.sin(rotation)),h*.37,h*.26,0,Math.PI*2);
  ctx.fill();
  const city=design.scheme==="loft" || design.scheme==="modern";
  for(const [i,color] of [linen,secondary,accent,walnut].entries()) {
    ctx.beginPath();
    ctx.moveTo(0,h);
    for(let x=0;x<=w;x+=4) {
      const t=x/w;
      const wave=Math.sin(t*6+rotation+i*2)*.14+Math.sin(t*13+rotation*3+i)*.065;
      const y=h*(.39+.16*i+wave);
      if(city && i%2===1) ctx.rect(x,h*(.55+.15*i+.22*Math.cos(Math.floor(t*17)*5+rotation)),4,h);
      else ctx.lineTo(x,y);
    }
    ctx.lineTo(w,h);
    ctx.closePath();
    ctx.fillStyle=color;
    ctx.fill();
  }
}
