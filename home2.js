/* home v2 interactions: hero sparkles, koi pond, falling petals.
   Everything is progressive: without JS the pond becomes a stack of cards and the petals are just the gif. */
(()=>{
'use strict';
document.documentElement.classList.add('js');
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const mob=()=>innerWidth<=820;
const rnd=(a,b)=>a+Math.random()*(b-a);
const TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/* run a draw loop only while its element is on screen */
function whenVisible(el,start,stop){
  if(!('IntersectionObserver' in window)){start();return}
  new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting?start():stop()),{threshold:0}).observe(el);
}

/* ================= hero: sparkles, parallax ================= */
(()=>{
  const hero=$('.hero'),cv=$('#fx');
  if(!hero||!cv)return;
  const g=cv.getContext('2d'),Q=4;
  let W=0,H=0,parts=[],raf=0,last=0,mx=.5,my=.5,tx=.5,ty=.5,lastSpawn=0;
  const cols=['#F4A3BA','#FFD0DB','#BFD8B8','#FFFAEB','#F4A3BA','#BFD8B8'];
  const sps=$$('.garden .sp');
  function size(){const r=hero.getBoundingClientRect();W=cv.width=Math.ceil(r.width);H=cv.height=Math.ceil(r.height)}
  function burst(x,y,n,spd=90){
    for(let i=0;i<n;i++){
      const a=rnd(0,TAU),s=rnd(.3,1)*spd;
      parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-20,g:140,life:rnd(.5,1.1),max:1.1,c:cols[(Math.random()*cols.length)|0],k:Math.random()<.4});
    }
    if(!raf&&!RM)raf=requestAnimationFrame(loop);
  }
  function draw(){
    g.clearRect(0,0,W,H);
    for(const p of parts){
      const a=p.life/p.max,x=Math.round(p.x/Q)*Q,y=Math.round(p.y/Q)*Q;
      g.fillStyle=p.c;
      if(p.k&&a>.35){g.fillRect(x-Q,y,Q*3,Q);g.fillRect(x,y-Q,Q,Q*3)}
      else g.fillRect(x,y,Q,Q);
    }
  }
  function loop(t){
    const dt=Math.min(.05,(t-last)/1000||.016);last=t;
    for(let i=parts.length-1;i>=0;i--){
      const p=parts[i];p.life-=dt;
      if(p.life<=0){parts.splice(i,1);continue}
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.g*dt;p.vx*=.985;
    }
    mx+=(tx-mx)*.08;my+=(ty-my)*.08;
    sps.forEach(s=>{const d=+s.dataset.d||20;s.style.setProperty('--px',((mx-.5)*d).toFixed(1)+'px');s.style.setProperty('--py',((my-.5)*d).toFixed(1)+'px')});
    draw();
    const settled=Math.abs(tx-mx)<.002&&Math.abs(ty-my)<.002;
    raf=(parts.length||!settled)?requestAnimationFrame(loop):0;
  }
  size();addEventListener('resize',size);
  hero.addEventListener('pointermove',e=>{
    const r=hero.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
    tx=x/r.width;ty=y/r.height;
    if(RM)return;
    const now=performance.now();
    if(e.pointerType==='mouse'&&now-lastSpawn>55){lastSpawn=now;burst(x,y,1,40)}
    if(!raf)raf=requestAnimationFrame(loop);
  });
  hero.addEventListener('pointerdown',e=>{
    if(e.target.closest('a,.photo'))return;
    const r=hero.getBoundingClientRect();burst(e.clientX-r.left,e.clientY-r.top,16);
  });
  sps.forEach(s=>s.addEventListener('click',e=>{
    const r=hero.getBoundingClientRect(),b=s.getBoundingClientRect();
    burst(b.left-r.left+b.width/2,b.top-r.top+b.height/2,26,140);
    s.classList.remove('pop');void s.offsetWidth;s.classList.add('pop');
    e.stopPropagation();
  }));
  whenVisible(hero,()=>{},()=>{});
})();

/* ================= about: koi pond ================= */
(()=>{
  const pond=$('#pond');if(!pond)return;
  const cv=$('#pondcv'),g=cv.getContext('2d');
  const btns=$$('.pad',pond),lis=btns.map(b=>b.parentElement);
  const sheet=$('#sheet'),cards=$$('.pc',sheet);
  const LD=[[.11,.3],[.27,.72],[.45,.3],[.63,.72],[.8,.3],[.87,.76]];
  const LM=[[.3,.14],[.72,.26],[.3,.4],[.72,.54],[.3,.68],[.7,.82]];
  const C={base:[124,208,190],lite:[158,230,208],dark:[92,186,170]};
  const CREAM='#FFF6E3',PINK='#F4A3BA',LPINK='#FFD0DB',ORANGE='#F6A276';
  const KOI=[
    {pat:[CREAM,PINK,CREAM,PINK,PINK,CREAM,PINK,PINK,PINK,LPINK],head:ORANGE,sc:1.25,n:'a'},
    {pat:[CREAM,CREAM,ORANGE,CREAM,CREAM,ORANGE,CREAM,CREAM,LPINK,CREAM],head:CREAM,sc:1.05,n:'b'},
    {pat:[PINK,PINK,CREAM,PINK,CREAM,CREAM,PINK,PINK,LPINK,LPINK],head:PINK,sc:.9,n:'c'},
    {pat:[CREAM,ORANGE,CREAM,ORANGE,CREAM,PINK,CREAM,PINK,LPINK,CREAM],head:ORANGE,sc:.8,n:'d'}
  ];
  const RAD=[3.1,3.7,3.8,3.5,3.1,2.6,2.1,1.6,1.1,.8],L=2.5;
  let S=4,w=0,h=0,W=0,H=0,img,t=0,raf=0,last=0,acc=0,visible=false;
  let glints=[],drift=[],P=[],koi=[],food=[],rip=[],openI=-1,lastBtn=null,lastMove=0,lastPt=[0,0];

  const disc=(cx,cy,r,col)=>{
    g.fillStyle=col;r=Math.max(.6,r);
    for(let dy=-Math.floor(r);dy<=Math.floor(r);dy++){
      const hw=Math.sqrt(r*r-dy*dy),x0=Math.round(cx-hw),x1=Math.round(cx+hw);
      g.fillRect(x0,Math.round(cy)+dy,x1-x0+1,1);
    }
  };

  function padSprite(r,flower){
    const n=Math.ceil(r*2)+6,c=document.createElement('canvas');c.width=c.height=n;
    const k=c.getContext('2d'),m=n/2;
    const notch=-0.9+Math.random()*1.8;
    k.fillStyle='#7DB87A';
    const px=(x,y,col)=>{k.fillStyle=col;k.fillRect(x,y,1,1)};
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const dx=x+.5-m,dy=y+.5-m,d=Math.hypot(dx,dy);
      if(d>r)continue;
      let a=Math.atan2(dy,dx)-notch;a=Math.atan2(Math.sin(a),Math.cos(a));
      if(Math.abs(a)<.2&&d>1.5)continue;
      let col='#85C080';
      if(d>r-1.3)col='#5E9E66';
      else if(dx+dy<-r*.55)col='#A6D68F';
      else if(Math.abs(Math.sin((a+.2)*3))<.06&&d>3)col='#6DAE72';
      px(x,y,col);
    }
    if(flower){
      const fx=m+r*.18,fy=m-r*.12;
      const pet=[[0,-3],[3,-1],[2,2],[-2,2],[-3,-1]];
      pet.forEach(([a,b])=>{k.fillStyle=flower===2?'#FFFAEB':LPINK;k.fillRect(Math.round(fx+a)-1,Math.round(fy+b)-1,3,3)});
      pet.forEach(([a,b])=>{k.fillStyle=flower===2?'#F7DDE5':PINK;k.fillRect(Math.round(fx+a*.9),Math.round(fy+b*.9),1,1)});
      k.fillStyle='#FFE28A';k.fillRect(Math.round(fx)-1,Math.round(fy)-1,3,3);
      k.fillStyle='#F6B64A';k.fillRect(Math.round(fx),Math.round(fy),1,1);
    }
    return c;
  }

  function layout(){
    W=pond.clientWidth;H=pond.clientHeight;
    S=mob()?3:4;
    w=Math.ceil(W/S);h=Math.ceil(H/S);
    cv.width=w;cv.height=h;img=g.createImageData(w,h);
    const dcss=mob()?86:118;
    pond.style.setProperty('--d',dcss+'px');
    btns.forEach(b=>b.style.setProperty('--d',dcss+'px'));
    const lay=mob()?LM:LD,fl=[1,0,0,1,2,1];
    P=lay.map((p,i)=>({fx:p[0],fy:p[1],r:dcss/2/S,ph:i*1.7,spr:padSprite(dcss/2/S,fl[i]),x:0,y:0}));
    koi.forEach(k=>{k.seg.forEach(s=>{s.x=clamp(s.x,10,w-10);s.y=clamp(s.y,10,h-10)})});
    place(0);
    glints=Array.from({length:Math.round(w*h/420)},()=>({x:(Math.random()*w)|0,y:(Math.random()*h)|0,ph:rnd(0,TAU)}));
    drift=Array.from({length:mob()?5:9},()=>({x:rnd(0,w),y:rnd(0,h),vx:rnd(.6,1.6),vy:rnd(-.3,.5),ph:rnd(0,9),c:Math.random()<.5?'#FFD0DB':'#FFFAEB'}));
    window.__padSprite=padSprite;
  }
  function place(tt){
    P.forEach((p,i)=>{
      p.x=Math.round(p.fx*w+Math.sin(tt*.6+p.ph)*1.3);
      p.y=Math.round(p.fy*h+Math.cos(tt*.5+p.ph)*1.3);
      lis[i].style.transform=`translate(${p.x*S}px,${p.y*S}px)`;
    });
  }

  function mkKoi(def,i){
    const x=rnd(w*.2,w*.8),y=rnd(h*.2,h*.8),a=rnd(0,TAU);
    const seg=[];for(let j=0;j<10;j++)seg.push({x:x-Math.cos(a)*j*L,y:y-Math.sin(a)*j*L});
    return {def,seg,a,v:10,tx:x,ty:y,wait:0,ph:i*2};
  }

  function step(dt){
    t+=dt;
    place(t);
    koi.forEach(k=>{
      const hd=k.seg[0];
      /* pick a target: nearest food, else wander */
      let best=null,bd=1e9;
      food.forEach(f=>{const d=Math.hypot(f.x-hd.x,f.y-hd.y);if(d<bd&&d<w*.7){bd=d;best=f}});
      let sp=9*k.def.sc**-.3,turn=1.6;
      if(best){k.tx=best.x;k.ty=best.y;sp=26;turn=3.6;
        if(bd<3.2){food.splice(food.indexOf(best),1);rip.push({x:best.x,y:best.y,r:1,max:9,a:.9});k.v*=.4}}
      else{
        k.wait-=dt;
        if(k.wait<=0||Math.hypot(k.tx-hd.x,k.ty-hd.y)<6){k.tx=rnd(14,w-14);k.ty=rnd(14,h-14);k.wait=rnd(2.5,6)}
      }
      let da=Math.atan2(k.ty-hd.y,k.tx-hd.x)-k.a;da=Math.atan2(Math.sin(da),Math.cos(da));
      k.a+=clamp(da,-turn*dt,turn*dt);
      k.v+=(sp-k.v)*Math.min(1,dt*2);
      hd.x+=Math.cos(k.a)*k.v*dt;hd.y+=Math.sin(k.a)*k.v*dt;
      hd.x=clamp(hd.x,6,w-6);hd.y=clamp(hd.y,6,h-6);
      for(let i=1;i<k.seg.length;i++){
        const a=k.seg[i-1],b=k.seg[i],dx=a.x-b.x,dy=a.y-b.y,d=Math.hypot(dx,dy)||1;
        if(d>L){b.x+=dx/d*(d-L);b.y+=dy/d*(d-L)}
      }
    });
    food=food.filter(f=>(f.age+=dt)<18);
    drift.forEach(q=>{q.x+=q.vx*dt;q.y+=q.vy*dt+Math.sin(t+q.ph)*.05;if(q.x>w+3){q.x=-3;q.y=rnd(0,h)}if(q.y>h+3)q.y=-3;if(q.y<-3)q.y=h+3});
    rip.forEach(r=>{r.r+=dt*(r.max>12?13:9);r.a=Math.max(0,1-r.r/r.max)});
    rip=rip.filter(r=>r.r<r.max);
  }

  function ring(cx,cy,r,col){
    g.fillStyle=col;
    const n=Math.max(8,Math.ceil(r*6.3));
    for(let i=0;i<n;i++){const a=i/n*TAU;g.fillRect(Math.round(cx+Math.cos(a)*r),Math.round(cy+Math.sin(a)*r),1,1)}
  }

  function render(){
    /* water */
    const d=img.data;let i=0;
    const tt=t;
    for(let y=0;y<h;y++){
      const sy1=Math.sin(y*.07+tt*.4)*2.2,sy2=y*.11-tt*.6;
      for(let x=0;x<w;x++){
        const v=Math.sin(x*.09+tt*.8+sy1)+Math.sin(sy2+Math.sin(x*.06+tt*.3)*2.4)+Math.sin((x*.7+y)*.045+tt*.25);
        const c=v>1.5?C.lite:v<-1.4?C.dark:C.base;
        d[i++]=c[0];d[i++]=c[1];d[i++]=c[2];d[i++]=255;
      }
    }
    g.putImageData(img,0,0);
    /* ripples */
    rip.forEach(r=>{
      ring(r.x,r.y,r.r,`rgba(255,250,235,${(r.a*.85).toFixed(2)})`);
      if(r.r>4)ring(r.x,r.y,r.r-3,`rgba(255,250,235,${(r.a*.4).toFixed(2)})`);
    });
    /* glints + drifting petals */
    glints.forEach(q=>{if(Math.sin(t*1.4+q.ph)>.93){g.fillStyle='rgba(255,250,235,.95)';g.fillRect(q.x,q.y,1,1);g.fillStyle='rgba(255,250,235,.55)';g.fillRect(q.x-1,q.y,1,1);g.fillRect(q.x+1,q.y,1,1);g.fillRect(q.x,q.y-1,1,1);g.fillRect(q.x,q.y+1,1,1)}});
    drift.forEach(q=>{g.fillStyle=q.c;const f=Math.floor(t*1.2+q.ph)&1;g.fillRect(Math.round(q.x),Math.round(q.y),f?2:1,f?1:2)});
    /* koi shadows, then koi */
    koi.forEach(k=>{k.seg.forEach((s,j)=>disc(s.x+2.5,s.y+3.5,RAD[j]*k.def.sc*.95,'rgba(20,100,104,.22)'))});
    koi.forEach(k=>drawKoi(k));
    /* food */
    g.fillStyle='#FFF6E3';
    food.forEach(f=>{const b=Math.round(Math.sin(t*3+f.x)*.6);g.fillRect(Math.round(f.x),Math.round(f.y)+b,2,2)});
    /* pads: shadow, sprite */
    P.forEach((p,j)=>{
      disc(p.x+2,p.y+3,p.r,'rgba(20,100,104,.3)');
      g.drawImage(p.spr,Math.round(p.x-p.spr.width/2),Math.round(p.y-p.spr.height/2));
      if(j===2)frog(p.x-3,p.y-3);
      if(j===openI)ring(p.x,p.y,p.r+2+Math.sin(t*4)*1.2,'rgba(255,250,235,.9)');
    });
  }

  const FROG=[' E   E ','GGGGGGG','GPGGGPG','GGGGGGG','gG   Gg'];
  function frog(x,y){
    const blink=(t%3.6)<.18;
    FROG.forEach((row,r)=>[...row].forEach((ch,c)=>{
      if(ch===' ')return;
      g.fillStyle=ch==='G'?'#6DBB6D':ch==='g'?'#4E9A55':ch==='P'?'#FFB3C6':(blink?'#6DBB6D':'#FFFAEB');
      g.fillRect(x+c,y+r,1,1);
    }));
    if(!blink){g.fillStyle='#4E2C13';g.fillRect(x+1,y,1,1);g.fillRect(x+5,y,1,1)}
  }
  function drawKoi(k){
    const sc=k.def.sc,sg=k.seg,n=sg.length;
    const pos=sg.map((s,j)=>{
      /* tail sways, head stays steady */
      const a=Math.atan2((sg[Math.max(0,j-1)].y-s.y)||0,(sg[Math.max(0,j-1)].x-s.x)||1);
      const sw=Math.sin(t*5.5*(k.v/10+.4)-j*.7+k.ph)*j*.11;
      return {x:s.x+Math.cos(a+Math.PI/2)*sw,y:s.y+Math.sin(a+Math.PI/2)*sw,a}
    });
    const hd=pos[0],nx=Math.cos(k.a),ny=Math.sin(k.a),px=-ny,py=nx;
    /* pectoral fins */
    const fl=Math.sin(t*4+k.ph)*.7;
    [-1,1].forEach(s=>{
      const q=pos[2],o=(RAD[2]*sc)+.8;
      disc(q.x+px*s*o-nx*1.2,q.y+py*s*o-ny*1.2,1.7*sc+fl*.3,LPINK);
      disc(q.x+px*s*(o+1.1)-nx*2.2,q.y+py*s*(o+1.1)-ny*2.2,1.1*sc,'#FFE9F0');
    });
    /* tail fin */
    const tl=pos[n-1],tb=pos[n-2];
    let ta=Math.atan2(tl.y-tb.y,tl.x-tb.x);
    const wob=Math.sin(t*6+k.ph)*.35;
    for(let q=1;q<=4;q++){
      const sp=(q%2?1:-1)*(.35+q*.09)+wob;
      disc(tl.x+Math.cos(ta+sp)*q*1.15*sc,tl.y+Math.sin(ta+sp)*q*1.15*sc,Math.max(.7,(1.6-q*.25))*sc,q>2?'#FFE9F0':LPINK);
    }
    disc(tl.x+Math.cos(ta)*2.2*sc,tl.y+Math.sin(ta)*2.2*sc,1.1*sc,LPINK);
    /* body, tail to head */
    for(let j=n-1;j>=0;j--){
      disc(pos[j].x,pos[j].y,RAD[j]*sc,j===0?k.def.head:k.def.pat[j]);
    }
    /* belly highlight stripe + spots */
    disc(pos[3].x-px*.8,pos[3].y-py*.8,1,'rgba(255,255,255,.35)');
    /* eyes */
    g.fillStyle='#4E2C13';
    [-1,1].forEach(s=>g.fillRect(Math.round(hd.x+nx*1.3+px*s*RAD[0]*sc*.7),Math.round(hd.y+ny*1.3+py*s*RAD[0]*sc*.7),1,1));
  }

  function loop(ts){
    if(!visible){raf=0;return}
    const dt=Math.min(.05,(ts-last)/1000||.016);last=ts;
    acc+=dt;
    if(acc>=1/30){step(acc);render();acc=0}
    raf=requestAnimationFrame(loop);
  }
  function start(){visible=true;if(!raf&&!RM){last=performance.now();raf=requestAnimationFrame(loop)}}
  function stop(){visible=false}

  /* water interaction */
  const local=e=>{const r=cv.getBoundingClientRect();return [(e.clientX-r.left)/S,(e.clientY-r.top)/S]};
  pond.addEventListener('pointerdown',e=>{
    if(e.target.closest('.pad,.sheet')||openI>-1)return;
    const [x,y]=local(e);
    rip.push({x,y,r:1,max:22,a:1});
    if(RM){render();return}
    for(let i=0;i<3;i++)if(food.length<12)food.push({x:x+rnd(-4,4),y:y+rnd(-4,4),age:0});
  });
  pond.addEventListener('pointermove',e=>{
    if(RM||openI>-1||e.pointerType!=='mouse'||e.target.closest('.pad'))return;
    const now=performance.now();if(now-lastMove<140)return;
    const [x,y]=local(e);if(Math.hypot(x-lastPt[0],y-lastPt[1])<5)return;
    lastMove=now;lastPt=[x,y];rip.push({x,y,r:1,max:9,a:.8});
  });

  /* open / close a lily pad */
  function open(i,btn){
    openI=i;lastBtn=btn;
    cards.forEach((c,j)=>c.classList.toggle('show',j===i));
    btns.forEach((b,j)=>{b.classList.toggle('on',j===i);b.setAttribute('aria-expanded',j===i)});
    sheet.classList.add('open');
    const c=cards[i];
    const ox=clamp(((P[i].x*S)-c.offsetLeft)/c.offsetWidth*100,-40,140),oy=clamp(((P[i].y*S)-c.offsetTop)/c.offsetHeight*100,-40,140);
    c.style.setProperty('--ox',ox+'%');c.style.setProperty('--oy',oy+'%');
    rip.push({x:P[i].x,y:P[i].y,r:P[i].r,max:P[i].r+22,a:1});
    $('.x',c).focus({preventScroll:true});
    if(RM)render();
  }
  function close(){
    if(openI<0)return;
    sheet.classList.remove('open');
    cards.forEach(c=>c.classList.remove('show'));
    btns.forEach(b=>{b.classList.remove('on');b.setAttribute('aria-expanded','false')});
    openI=-1;
    if(lastBtn)lastBtn.focus({preventScroll:true});
    if(RM)render();
  }
  btns.forEach((b,i)=>{b.addEventListener('click',()=>open(i,b));b.addEventListener('pointerenter',()=>{if(!RM&&openI<0&&P[i])rip.push({x:P[i].x,y:P[i].y,r:P[i].r,max:P[i].r+9,a:.8})})});
  $$('.x',sheet).forEach(x=>x.addEventListener('click',close));
  sheet.addEventListener('pointerdown',e=>{if(e.target===sheet)close()});
  addEventListener('keydown',e=>{
    if(openI<0)return;
    if(e.key==='Escape')close();
    if(e.key==='Tab'){e.preventDefault();$('.x',cards[openI]).focus()}
  });

  /* go */
  layout();
  koi=KOI.map(mkKoi);
  render();
  let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{layout();render()},120)});
  whenVisible(pond,start,stop);
})();


/* ================= hero portrait: little koi pond frame ================= */
(()=>{
  const ph=$('.photo'),cv=$('#pframe');if(!ph||!cv)return;
  const g=cv.getContext('2d'),S=3;
  const CREAM='#FFF6E3',PINK='#F4A3BA',LPINK='#FFD0DB',ORANGE='#F6A276';
  const KD=[
    {pat:[CREAM,PINK,CREAM,PINK,PINK,CREAM,PINK,PINK,PINK,LPINK],head:ORANGE,sc:1.5,dir:1,sp:.34,ph0:0},
    {pat:[CREAM,CREAM,ORANGE,CREAM,CREAM,ORANGE,CREAM,CREAM,LPINK,CREAM],head:CREAM,sc:1.2,dir:-1,sp:.27,ph0:3.4}
  ];
  const RAD=[3.1,3.7,3.8,3.5,3.1,2.6,2.1,1.6,1.1,.8],L=3.4;
  let n=0,R=0,Rp=0,Ro=0,t=0,raf=0,last=0,acc=0,visible=false,koi=[],pads=[],img=null;
  const disc=(cx,cy,r,col)=>{g.fillStyle=col;r=Math.max(.6,r);for(let dy=-Math.floor(r);dy<=Math.floor(r);dy++){const hw=Math.sqrt(r*r-dy*dy),x0=Math.round(cx-hw),x1=Math.round(cx+hw);g.fillRect(x0,Math.round(cy)+dy,x1-x0+1,1)}};
  function size(){
    const pw=ph.clientWidth;
    const css=pw*(mob()?1.22:1.36);
    n=Math.ceil(css/S);cv.width=cv.height=n;
    R=(css/2)/S-1.5;Rp=.4*pw/S;Ro=(R+Rp)/2+.5;
    img=g.createImageData(n,n);
    koi=KD.map(d=>({d,seg:Array.from({length:10},()=>({x:n/2,y:n/2})),a:0}));
    const mk=window.__padSprite;
    pads=mk?[[.75,.4,1],[2.45,.34,0],[3.95,.4,2],[5.55,.3,1]].map(([ang,sz,fl])=>({ang,spr:mk(R*.105*(sz/.34),fl)})):[];
    koi.forEach(k=>{const a=k.d.ph0;k.seg.forEach((s,j)=>{const aa=a-k.d.dir*j*.05;s.x=n/2+Math.cos(aa)*Ro;s.y=n/2+Math.sin(aa)*Ro})});
  }
  function step(dt){
    t+=dt;
    koi.forEach(k=>{
      const a=k.d.ph0+k.d.dir*t*k.d.sp,ro=Ro+Math.sin(t*.8+k.d.ph0)*2.2;
      const h=k.seg[0];h.x=n/2+Math.cos(a)*ro;h.y=n/2+Math.sin(a)*ro;
      k.a=a+k.d.dir*(Math.PI/2);
      for(let i=1;i<k.seg.length;i++){const p=k.seg[i-1],q=k.seg[i],dx=p.x-q.x,dy=p.y-q.y,d=Math.hypot(dx,dy)||1;if(d>L){q.x+=dx/d*(d-L);q.y+=dy/d*(d-L)}}
    });
  }
  function koiDraw(k){
    const sc=k.d.sc,sg=k.seg,m=sg.length,nx=Math.cos(k.a),ny=Math.sin(k.a),px=-ny,py=nx;
    const pos=sg.map((s,j)=>{const p=sg[Math.max(0,j-1)],a=Math.atan2(p.y-s.y||0,p.x-s.x||1),sw=Math.sin(t*5-j*.7+k.d.ph0)*j*.1;return{x:s.x+Math.cos(a+Math.PI/2)*sw,y:s.y+Math.sin(a+Math.PI/2)*sw}});
    disc(pos[0].x+2,pos[0].y+3,0,'rgba(0,0,0,0)');
    sg.forEach((s,j)=>disc(s.x+2,s.y+3,RAD[j]*sc*.95,'rgba(20,100,100,.2)'));
    [-1,1].forEach(s=>{const q=pos[2],o=RAD[2]*sc+.8;disc(q.x+px*s*o-nx*1.2,q.y+py*s*o-ny*1.2,1.6*sc,LPINK)});
    const tl=pos[m-1],tb=pos[m-2],ta=Math.atan2(tl.y-tb.y,tl.x-tb.x),wob=Math.sin(t*6+k.d.ph0)*.35;
    for(let q=1;q<=4;q++){const sp=(q%2?1:-1)*(.35+q*.09)+wob;disc(tl.x+Math.cos(ta+sp)*q*1.1*sc,tl.y+Math.sin(ta+sp)*q*1.1*sc,Math.max(.7,1.5-q*.25)*sc,q>2?'#FFE9F0':LPINK)}
    for(let j=m-1;j>=0;j--)disc(pos[j].x,pos[j].y,RAD[j]*sc,j===0?k.d.head:k.d.pat[j]);
    g.fillStyle='#4E2C13';[-1,1].forEach(s=>g.fillRect(Math.round(pos[0].x+nx*1.3+px*s*RAD[0]*sc*.7),Math.round(pos[0].y+ny*1.3+py*s*RAD[0]*sc*.7),1,1));
  }
  function render(){
    const d=img.data,c=n/2;let i=0;
    for(let y=0;y<n;y++){const s1=Math.sin(y*.09+t*.4)*2.2;for(let x=0;x<n;x++){
      const dx=x+.5-c,dy=y+.5-c,r=Math.hypot(dx,dy),th=Math.atan2(dy,dx);
      const edge=R*(1+.028*Math.sin(th*9));
      if(r>edge){d[i++]=0;d[i++]=0;d[i++]=0;d[i++]=0;continue}
      let col;
      if(r>edge-1.2)col=[244,163,186];
      else if(r>edge-2.6)col=[255,250,235];
      else{const v=Math.sin(x*.11+t*.8+s1)+Math.sin(y*.12-t*.6+Math.sin(x*.07+t*.3)*2.2)+Math.sin((x*.7+y)*.05+t*.25);col=v>1.5?[158,230,208]:v<-1.4?[92,186,170]:[124,208,190]}
      d[i++]=col[0];d[i++]=col[1];d[i++]=col[2];d[i++]=255;
    }}
    g.putImageData(img,0,0);
    pads.forEach(p=>{const a=p.ang+Math.sin(t*.3+p.ang)*.03,r=Rp+(R-Rp)*.52+Math.sin(t*.5+p.ang)*.8,x=c+Math.cos(a)*r,y=c+Math.sin(a)*r;
      disc(x+2,y+3,p.spr.width/2-2,'rgba(20,100,100,.28)');g.drawImage(p.spr,Math.round(x-p.spr.width/2),Math.round(y-p.spr.height/2))});
    koi.forEach(koiDraw);
  }
  function loop(ts){if(!visible){raf=0;return}const dt=Math.min(.05,(ts-last)/1000||.016);last=ts;acc+=dt;if(acc>=1/30){step(acc);render();acc=0}raf=requestAnimationFrame(loop)}
  size();step(0);render();
  let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{size();step(0);render()},150)});
  whenVisible(ph,()=>{visible=true;if(!raf&&!RM){last=performance.now();raf=requestAnimationFrame(loop)}},()=>{visible=false});
})();

/* ================= contact: pixel cherry tree + falling blossoms ================= */
(()=>{
  const sec=$('#contact'),cv=$('#petals');if(!sec||!cv)return;
  const g=cv.getContext('2d');g.imageSmoothingEnabled=false;
  const S=4;
  const SHAPES=[['XX.','XXX','.XX'],['.XX','XXX','XX.'],['XXX','.X.'],['XX','XX']];
  const COLS=[['#FFFFFF','#FFE3EA'],['#FFC2D1','#FFE3EA'],['#F4A3BA','#FFC2D1'],['#FFE3EA','#FFFFFF']];
  const spr=COLS.map(([a,b])=>SHAPES.map(s=>{
    const c=document.createElement('canvas');c.width=3;c.height=3;const k=c.getContext('2d');
    s.forEach((row,y)=>[...row].forEach((ch,x)=>{if(ch==='X'){k.fillStyle=(x+y)%3===0?b:a;k.fillRect(x,y,1,1)}}));
    return c;
  }));
  let w=0,h=0,ps=[],pts=[],tree=null,box=[0,0,0,0],t=0,last=0,raf=0,visible=false,wind=0,pt=null,lastX=null,sy=scrollY;
  let seed=7;const sr=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
  const NMAX=()=>mob()?46:90;

  function buildTree(){
    seed=11;pts=[];
    tree=document.createElement('canvas');tree.width=w;tree.height=h;
    const k=tree.getContext('2d');
    const disc=(cx,cy,r,col)=>{k.fillStyle=col;r=Math.max(.6,r);for(let dy=-Math.floor(r);dy<=Math.floor(r);dy++){const hw=Math.sqrt(r*r-dy*dy),x0=Math.round(cx-hw),x1=Math.round(cx+hw);k.fillRect(x0,Math.round(cy)+dy,x1-x0+1,1)}};
    const m=mob();
    const bx=m?w*.5:w*.76,by=h+3,H=m?h*.3:h*.5;
    const DARK='#4F2C1E',MID='#7C4B38',LITE='#A06A4D';
    const tips=[];
    /* bark piece: dark body, lit left side, little knots */
    const ops=[];
    function bark(x,y,r,lit){ops.push([x,y,r,lit])}
    function paintBark(){ops.forEach(([x,y,r,lit])=>{disc(x,y,r,DARK);if(r>2){disc(x-r*.18,y,r*.72,MID);if(lit)disc(x-r*.42,y,r*.28,LITE)}})}
    /* a branch that curves and tapers; kids fork off along it */
    function br(x,y,a,len,th,d,curl){
      const n=Math.ceil(len);let cx=x,cy=y,ca=a;
      const forks=[];
      for(let i=0;i<n;i++){
        const q=i/n,r=th*(1-.55*q)/2;
        ca+=curl/n*1.0+Math.sin(i*.13+d)*.012;
        cx+=Math.cos(ca);cy+=Math.sin(ca);
        bark(cx,cy,r,th>3);
        if(d>=1&&i%4===2)tips.push([cx,cy,2]);
        if(d<3&&q>.35&&q<.85&&sr()<.03&&forks.length<2)forks.push([cx,cy,ca]);
      }
      tips.push([cx,cy,d]);
      if(d>=4)return;
      const kids=2;
      for(let i=0;i<kids;i++){
        const side=kids===2?(i?1:-1):(i-1);
        br(cx,cy,clamp(ca+side*(.5+sr()*.35),-2.85,-.3),len*(.66+sr()*.08),th*.62,d+1,(sr()-.5)*.5+side*.18);
      }
      forks.forEach(([fx,fy,fa],i)=>{
        const side=i%2?1:-1;
        br(fx,fy,clamp(fa+side*(.7+sr()*.4),-2.9,-.2),len*.45,th*.45,Math.max(d+2,3),side*.3);
      });
    }
    /* trunk: thick, gently S-curved, flaring at the roots */
    (function trunk(){
      const len=H*.5,th=m?7:12;let cx=bx,cy=by,ca=-Math.PI/2;const n=Math.ceil(len);
      for(let i=0;i<n;i++){
        const q=i/n;ca+=Math.sin(i*.07)*.014+(m?0:-.0012);
        cx+=Math.cos(ca);cy+=Math.sin(ca);
        const flare=Math.max(0,1-q*4)*th*.55;
        bark(cx,cy,(th*(1-.4*q)+flare)/2,true);
      }
      /* roots sprawl along the ground */
      for(const s of [-1,1]){
        let rx=bx+s*th*.3,ry=h-1,ra=s>0?-.12:Math.PI+.12;
        for(let i=0;i<th*1.8;i++){rx+=Math.cos(ra);ry+=Math.sin(ra)*.2;bark(rx,Math.min(ry,h-1),Math.max(1,(th*.5)*(1-i/(th*1.8))),false)}
      }
      /* two big limbs and a crown shoot */
      br(cx,cy,-Math.PI/2-.8,len*.8,th*.62,1,-.3);
      br(cx,cy,-Math.PI/2+.65,len*.7,th*.55,1,.32);
    })();
    /* blossom clouds, back to front, hugging the branch tips */
    const layers=[['#F4A3BA',1.0],['#FFC2D1',.86],['#FFD9E3',.66],['#FFF1F5',.42]];
    layers.forEach(([col,sc],li)=>{
      tips.forEach(([x,y,d])=>{
        if(d<2)return;
        const R=(m?10:17)*sc*(d>=3?1.15:.8);
        for(let i=0;i<5;i++){const a=sr()*Math.PI*2,r=sr()*R*.9;disc(x+Math.cos(a)*r,y+Math.sin(a)*r,R*(.5+sr()*.35),col)}
        if(li===0)for(let i=0;i<4;i++)pts.push({x:x+(sr()-.5)*R*1.4,y:y+(sr()-.2)*R*1.2});
      });
    });
    paintBark();
    /* drooping blossom strands, like the weeping branches in the reference */
    tips.forEach(([x,y,d])=>{
      if(d<3)return;
      const strands=1+((sr()*2)|0);
      for(let s=0;s<strands;s++){
        const sx=x+(sr()-.5)*(m?14:20),L=(m?6:9)+sr()*(m?6:10);
        for(let i=0;i<L;i++){const wob=Math.round(Math.sin(i*.5+s)*1.2),col=i%4===0?'#FFFFFF':(i%3===0?'#F4A3BA':'#FFC2D1');k.fillStyle=col;k.fillRect(Math.round(sx)+wob,Math.round(y+i+3),2,1+(i%2))}
        pts.push({x:sx,y:y+L*.7});
      }
    });
    tips.forEach(([x,y])=>{for(let i=0;i<10;i++){const a=sr()*Math.PI*2,r=sr()*(m?12:20);k.fillStyle=sr()<.5?'#FFFFFF':'#F4A3BA';k.fillRect(Math.round(x+Math.cos(a)*r),Math.round(y+Math.sin(a)*r),1,1)}});
    for(let i=0;i<70;i++){k.fillStyle=['#FFC2D1','#FFFFFF','#F4A3BA'][i%3];k.fillRect(Math.round(bx+(sr()-.5)*w*(m?.7:.38)),h-1-((sr()*3)|0),2,1)}
    let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;pts.forEach(p=>{x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y)});
    box=[x0-12,y0-12,x1+12,y1+12];
  }
  const origin=()=>{const o=pts[(Math.random()*pts.length)|0];return o||{x:rnd(0,w),y:0}};
  const mk=(fresh=false)=>{
    const o=origin();
    return {x:o.x+rnd(-2,2),y:fresh?o.y+rnd(0,h-o.y)*.9:o.y,vy:rnd(7,15),vx:0,ph:rnd(0,TAU),amp:rnd(4,12),sw:rnd(.5,1.4),c:(Math.random()*COLS.length)|0,z:Math.random()<.25?2:1,spin:rnd(1.5,4)};
  };
  function size(){
    const r=sec.getBoundingClientRect();
    w=Math.ceil(r.width/S);h=Math.ceil(r.height/S);cv.width=w;cv.height=h;g.imageSmoothingEnabled=false;
    buildTree();
    ps=Array.from({length:NMAX()},()=>mk(true));
  }
  function drawAll(){
    g.clearRect(0,0,w,h);
    g.drawImage(tree,0,0);
    for(const p of ps){
      const f=Math.floor(p.ph*2+t*p.spin)&3,s=spr[p.c][f];
      g.drawImage(s,Math.round(p.x),Math.round(p.y),3*p.z,3*p.z);
    }
  }
  function loop(ts){
    if(!visible){raf=0;return}
    const dt=Math.min(.05,(ts-last)/1000||.016);last=ts;t+=dt;
    wind*=Math.pow(.2,dt);
    for(let i=ps.length-1;i>=0;i--){
      const p=ps[i];
      p.vx*=Math.pow(.25,dt);
      p.x+=(Math.sin(t*p.sw+p.ph)*p.amp-6+wind*p.z*.6+p.vx)*dt;
      p.y+=(p.vy*(p.z===2?1.25:1)+Math.abs(wind)*.15)*dt+(p.vyb||0)*dt;
      if(p.vyb)p.vyb*=Math.pow(.3,dt);
      if(pt){const dx=p.x-pt[0],dy=p.y-pt[1],d=Math.hypot(dx,dy);if(d<16&&d>.1){p.vx+=dx/d*60*dt*4;p.vyb=(p.vyb||0)+dy/d*30*dt*4}}
      if(p.y>h-1||p.x<-8||p.x>w+8){if(ps.length>NMAX()&&i>=NMAX())ps.splice(i,1);else ps[i]=mk()}
    }
    drawAll();
    raf=requestAnimationFrame(loop);
  }
  function start(){visible=true;if(!raf&&!RM){last=performance.now();raf=requestAnimationFrame(loop)}}
  function stop(){visible=false}
  size();if(RM)drawAll();
  let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{size();if(RM)drawAll()},150)});
  const inTree=(x,y)=>x>box[0]&&x<box[2]&&y>box[1]&&y<box[3];
  sec.addEventListener('pointermove',e=>{
    const r=sec.getBoundingClientRect();pt=[(e.clientX-r.left)/S,(e.clientY-r.top)/S];
    if(lastX!==null)wind=clamp(wind+(e.clientX-lastX)*.35,-60,60);
    lastX=e.clientX;
    if(!RM&&inTree(pt[0],pt[1])&&Math.random()<.12&&ps.length<NMAX()+60){const p=mk();p.x=pt[0]+rnd(-8,8);p.y=pt[1]+rnd(-6,6);ps.push(p)}
  });
  sec.addEventListener('pointerleave',()=>{pt=null;lastX=null});
  sec.addEventListener('pointerdown',e=>{
    if(e.target.closest('a,button'))return;
    const r=sec.getBoundingClientRect(),x=(e.clientX-r.left)/S,y=(e.clientY-r.top)/S;
    if(inTree(x,y)){for(let i=0;i<34;i++){const p=mk();p.vyb=rnd(0,14);p.vx=rnd(-30,30);ps.push(p)}}
    else for(let i=0;i<16;i++){const a=rnd(0,TAU),s=rnd(20,70);const p=mk();p.x=x;p.y=y;p.vx=Math.cos(a)*s;p.vyb=Math.sin(a)*s-10;ps.push(p)}
    if(RM)drawAll();
  });
  addEventListener('scroll',()=>{const d=scrollY-sy;sy=scrollY;if(visible)wind=clamp(wind+d*.08,-60,60)},{passive:true});
  whenVisible(sec,start,stop);
})();


/* ================= certificate viewer ================= */
(()=>{
  const lb=$('#lb');if(!lb)return;
  const img=$('#lbimg'),pdf=$('#lbpdf'),x=$('.lbx',lb);let from=null;
  function close(){lb.hidden=true;document.body.style.overflow='';if(from)from.focus({preventScroll:true})}
  $$('.cert[data-img]').forEach(b=>b.addEventListener('click',()=>{
    from=b;img.src=b.dataset.img;img.alt=b.dataset.alt||'';
    if(b.dataset.pdf){pdf.href=b.dataset.pdf;pdf.hidden=false}else pdf.hidden=true;
    lb.hidden=false;document.body.style.overflow='hidden';x.focus({preventScroll:true});
  }));
  x.addEventListener('click',close);
  lb.addEventListener('pointerdown',e=>{if(e.target===lb)close()});
  addEventListener('keydown',e=>{
    if(lb.hidden)return;
    e.stopImmediatePropagation();
    if(e.key==='Escape')close();
    if(e.key==='Tab'){e.preventDefault();(document.activeElement===x&&!pdf.hidden?pdf:x).focus()}
  },true);
})();

/* ================= shared: reveal + copy buttons ================= */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.15});
$$('.reveal').forEach(el=>io.observe(el));
$$('.cp').forEach(b=>b.addEventListener('click',async()=>{
  try{await navigator.clipboard.writeText(b.dataset.copy);b.textContent='copied'}catch(e){b.textContent='press and hold'}
  setTimeout(()=>b.textContent='copy',2000);
}));
})();
