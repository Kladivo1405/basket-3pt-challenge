/* FTAnim v1 - realistic free throw animation (canvas, side view, simulated ball physics) */
(function(){
'use strict';
const W=640,H=420,RAD=Math.PI/180;
const C={floor:388,rimY:132,rimNear:471,rimFar:509,boardX:522,boardTop:56,boardBot:144,r:10,g:860,px:112};
C.rimCx=(C.rimNear+C.rimFar)/2;
const LS=40,LT=38,LB=50,UA=27,FA=25,HA=9;
const RELT=0.62;
// keyframes: t,k(knee bend),tau(torso lean),lift(on toes),a,f,h (shooting arm),a2,f2 (guide arm),bx,by (ball offset from wrist)
const KEYS=[
 [0.00,14,6,0, 30,135,150, 28,130, 8,-4],
 [0.30,50,13,0, 95,180,170, 90,150, -1,-11],
 [0.46,38,9,0, 110,180,172, 95,150, -1,-11],
 [0.62,8,0,9, 150,165,165, 100,140, 2,-10],
 [0.72,5,-2,11, 152,160,95, 95,120, 2,-10],
 [1.00,10,2,0, 150,150,60, 70,100, 2,-10]
];
const F=['k','tau','lift','a','f','h','a2','f2','bx','by'];
function poseAt(T){
 let a,b,u;
 if(T<=KEYS[0][0]){a=b=KEYS[0];u=0}
 else if(T>=KEYS[KEYS.length-1][0]){a=b=KEYS[KEYS.length-1];u=0}
 else{let i=0;while(T>KEYS[i+1][0])i++;a=KEYS[i];b=KEYS[i+1];u=(T-a[0])/(b[0]-a[0]);u=u*u*(3-2*u)}
 const p={};F.forEach((n,i)=>p[n]=a[i+1]+(b[i+1]-a[i+1])*u);
 return p;
}
function joints(p){
 const b=p.k*RAD/2,ax=C.px,ay=C.floor-7-p.lift;
 const ankle={x:ax,y:ay};
 const knee={x:ax+LS*Math.sin(b),y:ay-LS*Math.cos(b)};
 const hip={x:knee.x-LT*Math.sin(b),y:knee.y-LT*Math.cos(b)};
 const t=p.tau*RAD;
 const sh={x:hip.x+LB*Math.sin(t),y:hip.y-LB*Math.cos(t)};
 const hd=(p.tau+8)*RAD;
 const head={x:sh.x+19*Math.sin(hd),y:sh.y-19*Math.cos(hd)};
 const arm=(a,f,h)=>{
  const e={x:sh.x+UA*Math.sin(a*RAD),y:sh.y+UA*Math.cos(a*RAD)};
  const w={x:e.x+FA*Math.sin(f*RAD),y:e.y+FA*Math.cos(f*RAD)};
  const tip={x:w.x+HA*Math.sin(h*RAD),y:w.y+HA*Math.cos(h*RAD)};
  return {e,w,tip};
 };
 const near=arm(p.a,p.f,p.h),far=arm(p.a2,p.f2,p.h-15);
 return {ankle,knee,hip,sh,head,near,far,wrist:near.w,
  toe:{x:ax+16,y:C.floor-3},heel:{x:ax-6,y:ay+4},
  knee2:{x:knee.x-9,y:knee.y},ankle2:{x:ax-17,y:ay},toe2:{x:ax-1,y:C.floor-3},heel2:{x:ax-23,y:ay+4}};
}
/* ---------- ball physics simulation ---------- */
function simulate(x0,y0,tx,ty,theta,spin,blk){
 const dx=tx-x0,dy=y0-ty,th=theta*RAD,c=Math.cos(th),tn=Math.tan(th);
 const den=2*c*c*(dx*tn-dy);if(den<=0)return null;
 const v=Math.sqrt(C.g*dx*dx/den);
 let x=x0,y=y0,vx=v*c,vy=-v*Math.sin(th),ang=0,w=spin,t=0,made=false,rim=false,board=false,fl=0,lastRim=-1;
 const dt=1/480,frames=[],ev=[],pts=[C.rimNear,C.rimFar];
 while(t<3.6){
  const py=y;
  vy+=C.g*dt;x+=vx*dt;y+=vy*dt;ang+=w*dt;t+=dt;
  if(blk&&!blk.done&&t>=blk.t){blk.done=true;blk.x=x;blk.y=y;vx=blk.vx;vy=blk.vy;w=blk.w;ev.push({t,type:'block'})}
  for(const rx of pts){
   const ddx=x-rx,ddy=y-C.rimY,d=Math.hypot(ddx,ddy),mn=C.r+2.5;
   if(d<mn&&d>1e-6){
    const nx=ddx/d,ny=ddy/d,vn=vx*nx+vy*ny;
    x=rx+nx*mn;y=C.rimY+ny*mn;
    if(vn<0){vx-=1.55*vn*nx;vy-=1.55*vn*ny;vx*=.94;w*=.8;rim=true;
     if(t-lastRim>.04){ev.push({t,type:'rim',s:Math.min(1,-vn/450)});lastRim=t}}
   }
  }
  if(vx>0&&x+C.r>C.boardX&&x<C.boardX+6&&y>C.boardTop-4&&y<C.boardBot+4){
   x=C.boardX-C.r;ev.push({t,type:'board',s:Math.min(1,vx/450)});vx=-vx*.55;vy*=.92;w*=.7;board=true;
  }
  if(!made&&py<C.rimY&&y>=C.rimY&&vy>0&&x>C.rimNear+2&&x<C.rimFar-2){made=true;ev.push({t,type:'swish'})}
  if(made&&y>C.rimY+4&&y<C.rimY+62&&x>C.rimNear-4&&x<C.rimFar+4){
   vx*=1-6*dt;vx+=(C.rimCx-x)*30*dt;if(vy>180)vy-=(vy-180)*6*dt;
  }
  if(y+C.r>C.floor){
   y=C.floor-C.r;
   if(vy>0){ev.push({t,type:'floor',s:Math.min(1,vy/600)});vy=-vy*.6;vx*=.82;w*=.6;fl++}
  }
  frames.push(x,y,ang);
  if(fl>=2||x>W+40||x<-2300)break;
 }
 return {frames,ev,made,rim,board,dt,tEnd:t,blk:blk&&blk.done?blk:null};
}
const defX=()=>C.px+77;
function clearsDefender(r){
 const hx=defX()-26,hy=186,gx=defX()-40,gy=204,n=Math.min(r.frames.length/3,Math.floor(.5/r.dt));
 for(let i=0;i<n;i+=6){const x=r.frames[3*i],y=r.frames[3*i+1];
  if(Math.hypot(x-hx,y-hy)<C.r+9||Math.hypot(x-gx,y-gy)<C.r+9)return false}
 return true;
}
function plan(hit,err,x0,y0,blocked){
 let best=null;
 for(let i=0;i<500;i++){
  const dm=S.dist||4.5,theta=50-Math.max(0,dm-4.5)*.55+Math.random()*7;let off;
  if(blocked){
   const blk={t:.07,vx:170+Math.random()*130,vy:-60-Math.random()*140,w:6+Math.random()*6};
   const rb=simulate(x0,y0,C.rimCx+(Math.random()-.5)*14,C.rimY,theta,-12,blk);
   if(rb&&!rb.made&&rb.blk)return rb;
   continue;
  }
  if(hit)off=Math.random()<.78?(Math.random()+Math.random()-1)*7:(Math.random()-.5)*26;
  else{const sg=err<0?-1:1,m=12+Math.min(Math.max(Math.abs(err)-1,0),3)*9+Math.random()*10;off=sg*m}
  const r=simulate(x0,y0,C.rimCx+off,C.rimY,theta,-(10+Math.random()*8));
  if(r&&r.made===hit&&(!S.def||clearsDefender(r)))return r;
  if(r&&!best)best=r;
 }
 return best;
}
/* ---------- net (verlet) ---------- */
const NC=7,NR=6;
function makeNet(){
 const pts=[],cons=[];
 for(let r=0;r<NR;r++)for(let c=0;c<NC;c++){
  const w=(C.rimFar-C.rimNear-4)*(1-0.38*r/(NR-1));
  const x=C.rimCx+(c/(NC-1)-.5)*w,y=C.rimY+2+r*8;
  pts.push({x,y,px:x,py:y,hx:x,hy:y,pin:r===0});
 }
 const P=(r,c)=>pts[r*NC+c];
 const add=(a,b)=>cons.push({a,b,l:Math.hypot(a.x-b.x,a.y-b.y)});
 for(let r=0;r<NR;r++)for(let c=0;c<NC;c++){
  if(c<NC-1)add(P(r,c),P(r,c+1));
  if(r<NR-1){add(P(r,c),P(r+1,c));if(c<NC-1){add(P(r,c),P(r+1,c+1));add(P(r,c+1),P(r+1,c))}}
 }
 return {pts,cons};
}
function netStep(net,dt,ball,dip){
 const gdt=dt*dt*650;
 net.pts.forEach(p=>{
  if(p.pin){p.px=p.x=p.hx;p.py=p.y=p.hy+dip;return}
  const vx=(p.x-p.px)*.975,vy=(p.y-p.py)*.975;
  p.px=p.x;p.py=p.y;
  p.x+=vx+(p.hx-p.x)*.02;p.y+=vy+gdt+(p.hy-p.y)*.012;
 });
 for(let it=0;it<4;it++){
  net.cons.forEach(k=>{
   const dx=k.b.x-k.a.x,dy=k.b.y-k.a.y,d=Math.hypot(dx,dy)||1e-6,df=(d-k.l)/d*.5*.7;
   if(!k.a.pin){k.a.x+=dx*df;k.a.y+=dy*df}
   if(!k.b.pin){k.b.x-=dx*df;k.b.y-=dy*df}
  });
  if(ball&&ball.y>C.rimY-14&&ball.y<C.rimY+90){
   const mn=C.r+2;
   net.pts.forEach(p=>{
    if(p.pin)return;
    const dx=p.x-ball.x,dy=p.y-ball.y,d=Math.hypot(dx,dy);
    if(d<mn&&d>.01){p.x=ball.x+dx/d*mn;p.y=ball.y+dy/d*mn}
   });
  }
 }
}
/* ---------- background ---------- */
let BG=null;
function buildBg(){
 const c=document.createElement('canvas');c.width=W*2;c.height=H*2;
 const g=c.getContext('2d');g.scale(2,2);
 let gr=g.createLinearGradient(0,0,0,H);
 gr.addColorStop(0,'#070d18');gr.addColorStop(.55,'#12263d');gr.addColorStop(1,'#1d3a56');
 g.fillStyle=gr;g.fillRect(0,0,W,H);
 let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 for(let row=0;row<9;row++){
  const y=40+row*24;
  for(let x=-10;x<W+10;x+=9+row*.4){
   const px=x+rnd()*6,py=y+rnd()*8-4+Math.sin(x*.07+row)*3,hue=[20,210,0,45,280][Math.floor(rnd()*5)];
   g.fillStyle='hsla('+hue+',35%,'+(22+rnd()*22)+'%,'+(.35+row*.04)+')';
   g.beginPath();g.arc(px,py,3+row*.25,0,6.3);g.fill();
   g.fillStyle='rgba(230,200,170,.22)';g.beginPath();g.arc(px,py-5-row*.3,2+row*.15,0,6.3);g.fill();
  }
 }
 gr=g.createLinearGradient(0,0,0,300);
 gr.addColorStop(0,'rgba(5,9,17,.85)');gr.addColorStop(.5,'rgba(5,9,17,.25)');gr.addColorStop(1,'rgba(5,9,17,.1)');
 g.fillStyle=gr;g.fillRect(0,0,W,300);
 [120,330,540].forEach(x=>{
  const rg=g.createRadialGradient(x,0,0,x,120,260);
  rg.addColorStop(0,'rgba(255,240,210,.20)');rg.addColorStop(1,'rgba(255,240,210,0)');
  g.fillStyle=rg;g.fillRect(0,0,W,H);
 });
  return c;
}

/* ---------- set (ad boards, floor, markings) drawn in camera space ---------- */
const MPX=84;
const XM=m=>C.rimCx-m*MPX;
function setDist(d){
 S.dist=d;C.px=C.rimCx-d*MPX;
 const left=C.px-75;S.zoom=left>=0?1:Math.max(.5,W/(W-left));
}
function drawSet(g){
 const L=-2400,R=W+80,fb=H+80;
 g.fillStyle='#0a1220';g.fillRect(L,330,R-L,58);
 g.fillStyle='#f28c28';g.fillRect(L,330,R-L,2);
 g.font='900 17px Arial';g.textBaseline='middle';
 for(let x=-2410;x<W;x+=210){
  g.fillStyle='rgba(242,140,40,.85)';g.fillText('BASKETBALL',x,359);
  g.fillStyle='rgba(255,255,255,.75)';g.fillText('UNIVERSE',x+104,359);
 }
 let gr=g.createLinearGradient(0,388,0,H);
 gr.addColorStop(0,'#c98a4d');gr.addColorStop(1,'#7b4a26');
 g.fillStyle=gr;g.fillRect(L,388,R-L,fb-388);
 g.strokeStyle='rgba(60,30,10,.35)';g.lineWidth=1;g.beginPath();
 for(let x=-2400;x<W+60;x+=46){g.moveTo(x,388);g.lineTo(x-10,fb)}
 g.stroke();
 // painted key (lane): from baseline to the free throw line
 const xb=XM(-1.6),xft=XM(4.2),x3=XM(6.75),xh=XM(12.7);
 g.fillStyle='rgba(150,48,30,.42)';g.fillRect(xft,388,xb-xft,fb-388);
 const line=(x,w,a)=>{g.fillStyle='rgba(255,246,228,'+a+')';g.fillRect(x-w/2,388,w,fb-388)};
 line(xb,4,.8);line(xft,3,.85);line(x3,3,.85);line(xh,3,.7);
 g.font='900 9px Arial';g.fillStyle='rgba(255,246,228,.75)';g.textAlign='center';
 g.fillText('3PT',x3,405);g.fillText('FT',xft,405);g.fillText('HALF',xh,405);
 g.textAlign='left';
 g.fillStyle='rgba(255,230,190,.55)';g.fillRect(L,388,R-L,1.5);
 // spot marker under the shooter
 const sg=g.createRadialGradient(C.px,C.floor+4,2,C.px,C.floor+4,34);
 sg.addColorStop(0,'rgba(255,170,60,.65)');sg.addColorStop(1,'rgba(255,170,60,0)');
 g.fillStyle=sg;g.beginPath();g.ellipse(C.px,C.floor+4,34,8,0,0,6.2832);g.fill();
 // stanchion
 const pg=g.createLinearGradient(562,0,574,0);
 pg.addColorStop(0,'#5d6b7c');pg.addColorStop(.5,'#aab6c4');pg.addColorStop(1,'#4c5866');
 g.fillStyle=pg;g.fillRect(562,80,12,308);
 g.fillRect(528,94,38,6);
 g.fillStyle='#a62b2b';g.fillRect(552,320,32,68);
 g.fillStyle='rgba(255,255,255,.15)';g.fillRect(552,320,32,3);
}
/* ---------- drawing ---------- */
function limb(g,a,b,w,col){g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke()}
function mid(a,b,t){return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}}
function drawBall(g,x,y,ang,alpha){
 const r=C.r;
 g.save();g.globalAlpha=alpha==null?1:alpha;g.translate(x,y);g.rotate(ang);
 g.beginPath();g.arc(0,0,r,0,6.2832);g.clip();
 const rg=g.createRadialGradient(-r*.35,-r*.4,1,0,0,r*1.15);
 rg.addColorStop(0,'#ffb870');rg.addColorStop(.55,'#e06a1c');rg.addColorStop(1,'#8a3a0f');
 g.fillStyle=rg;g.fillRect(-r,-r,2*r,2*r);
 g.strokeStyle='#3a1805';g.lineWidth=1.3;
 g.beginPath();g.moveTo(0,-r);g.lineTo(0,r);g.moveTo(-r,0);g.lineTo(r,0);g.stroke();
 g.beginPath();g.arc(-r*1.5,0,r*1.15,-1,1);g.stroke();
 g.beginPath();g.arc(r*1.5,0,r*1.15,Math.PI-1,Math.PI+1);g.stroke();
 g.restore();
 g.save();g.globalAlpha=(alpha==null?1:alpha)*.5;
 g.fillStyle='#fff';g.beginPath();g.arc(x-r*.35,y-r*.4,r*.22,0,6.2832);g.fill();
 g.restore();
}
function drawPlayer(g,p,j,held){
 const LK=S.look||{},SK=LK.skin||'#c98d62',SKD=LK.skinDark||'#9c6a47',JER=LK.jersey||'#f28c28',SHO=LK.shorts||'#14304c',SHOE=LK.shoe||'#f4f6fa',SOLE=LK.sole||'#222',HAIR=LK.hairColor||'#2a1a12';
 if(LK.acc==='kiko'){
  g.save();g.strokeStyle='#adbdc8';g.lineWidth=4;g.lineCap='round';
  for(const dx of [-22,23]){const x=j.hip.x+dx;g.beginPath();g.moveTo(x-7,j.sh.y+12);g.lineTo(x-10,j.hip.y+10);g.lineTo(x+3,C.floor-2);g.moveTo(x+7,j.sh.y+12);g.lineTo(x+10,j.hip.y+10);g.lineTo(x+3,C.floor-2);g.stroke();limb(g,{x:x-7,y:j.sh.y+10},{x:x+7,y:j.sh.y+10},7,'#354552');limb(g,{x:x-7,y:j.hip.y+8},{x:x+8,y:j.hip.y+8},5,'#627583');limb(g,{x:x-1,y:C.floor-1},{x:x+7,y:C.floor-1},5,'#293844')}
  g.restore();
 }
 // shadow
 g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(C.px-6,C.floor+5,36,6,0,0,6.2832);g.fill();
 if(LK.acc!=='kiko'){
  BUCourtside.athlete(g,j,LK,1,1,held?()=>drawBall(g,j.wrist.x+p.bx,j.wrist.y+p.by,0,1):null);
  return;
 }
 // far leg
 limb(g,j.hip,j.knee2,12,SKD);limb(g,j.knee2,j.ankle2,9,SKD);
 limb(g,j.heel2,j.toe2,9,LK.shoe?SHOE:'#d8dde4');
 // far arm
 limb(g,j.sh,j.far.e,8,SKD);limb(g,j.far.e,j.far.w,7,SKD);limb(g,j.far.w,j.far.tip,7,SKD);
 // torso
 limb(g,j.hip,j.sh,25,JER);
 limb(g,mid(j.hip,j.sh,.15),mid(j.hip,j.sh,.85),3,'rgba(255,255,255,.45)');
 // near leg
 limb(g,j.hip,j.knee,13,SK);limb(g,j.knee,j.ankle,9.5,SK);
 limb(g,j.heel,j.toe,10,SHOE);limb(g,{x:j.heel.x,y:j.heel.y+3.5},{x:j.toe.x,y:j.toe.y+3.5},3,SOLE);
 // shorts
 limb(g,j.hip,mid(j.hip,j.knee,.55),24,SHO);limb(g,j.hip,mid(j.hip,j.knee2,.45),20,'#0f2439');
 // neck + head
 limb(g,j.sh,j.head,8,SK);
 const hc=j.head;
 g.fillStyle=SK;g.beginPath();g.arc(hc.x,hc.y,10,0,6.2832);g.fill();
 if(LK.hair==='afro'){g.fillStyle=HAIR;g.beginPath();g.arc(hc.x-2,hc.y-4,14,0,6.2832);g.fill();g.fillStyle=SK;g.beginPath();g.arc(hc.x+1,hc.y+2,9,0,6.2832);g.fill()}
 else if(LK.hair==='bald'){}
 else{g.fillStyle=HAIR;g.beginPath();g.arc(hc.x-1,hc.y-1,10.5,Math.PI*(LK.hair==='buzz'?1.05:.95),Math.PI*(LK.hair==='buzz'?1.85:1.95));g.closePath();g.fill();if(LK.hair==='bun'){g.beginPath();g.arc(hc.x-5,hc.y-12,4.5,0,6.2832);g.fill()}if(LK.hair==='mohawk'){g.fillRect(hc.x-6,hc.y-15,10,5)}if(LK.hair==='long'){g.fillRect(hc.x-11,hc.y-4,5,16)}}
 if(LK.acc==='headband'){g.fillStyle=LK.trim==='#ffffff'?'#e03a3e':(LK.trim||'#e03a3e');g.fillRect(hc.x-10,hc.y-6,20,3.2)}
 g.fillStyle=SKD;g.beginPath();g.arc(hc.x-2,hc.y+1,2.4,0,6.2832);g.fill();
 g.fillStyle='#fff';g.beginPath();g.arc(hc.x+5,hc.y-1.5,2,0,6.2832);g.fill();
 g.fillStyle='#1b1b1b';g.beginPath();g.arc(hc.x+5.8,hc.y-1.6,1,0,6.2832);g.fill();
 g.fillStyle=SK;g.beginPath();g.arc(hc.x+10,hc.y+1.5,1.8,0,6.2832);g.fill();
 // shoulder cap
 g.fillStyle=JER;g.beginPath();g.arc(j.sh.x,j.sh.y,11,0,6.2832);g.fill();
 // held ball between far hand and near arm
 if(held)drawBall(g,j.wrist.x+p.bx,j.wrist.y+p.by,0,1);
 if(LK.acc==='kiko'){
  limb(g,mid(j.knee,j.ankle,.12),mid(j.knee,j.ankle,.92),14,'#edece3');
  for(const t of [.25,.48,.71]){const v=mid(j.knee,j.ankle,t);limb(g,{x:v.x-5,y:v.y-1},{x:v.x+5,y:v.y+2},1.4,'#b9c4be')}
  limb(g,{x:j.head.x-9,y:j.head.y-5},{x:j.head.x+7,y:j.head.y-5},5,'#efeee6');
  limb(g,mid(j.sh,j.hip,.12),mid(j.near.e,j.near.w,.45),11,'#e5e7df');
 }
 // near arm
 limb(g,j.sh,j.near.e,9.5,SK);limb(g,j.near.e,j.near.w,8.5,SK);limb(g,j.near.w,j.near.tip,8,SK);
 limb(g,{x:j.near.e.x,y:j.near.e.y},mid(j.near.e,j.sh,.35),11,'rgba(0,0,0,0)');
}
function drawBoard(g,sx){
 g.save();g.translate(sx,0);
 g.fillStyle='#cfd8e0';g.fillRect(C.rimFar,C.rimY-3,C.boardX-C.rimFar+1,5);
 const glass=g.createLinearGradient(520,60,546,143);
 glass.addColorStop(0,'#e4faff88');glass.addColorStop(1,'#5e9db52b');
 g.fillStyle=glass;g.fillRect(524,56,20,88);
 g.strokeStyle='#e3f3ff';g.lineWidth=2;g.strokeRect(524,56,20,88);g.strokeRect(525,97,9,35);
 g.fillStyle='#192d41';g.fillRect(520,141,27,6);
 const gr=g.createLinearGradient(C.boardX,0,C.boardX+7,0);
 gr.addColorStop(0,'rgba(255,255,255,.95)');gr.addColorStop(1,'rgba(170,200,220,.8)');
 g.fillStyle=gr;g.fillRect(C.boardX,C.boardTop,7,C.boardBot-C.boardTop);
 g.fillStyle='rgba(255,255,255,.35)';g.fillRect(C.boardX-2,C.boardTop,2,C.boardBot-C.boardTop);
 g.restore();
}
function drawRim(g,dip,front){
 const cx=C.rimCx,rx=(C.rimFar-C.rimNear)/2+1.5;
 g.strokeStyle='#ff6224';g.lineWidth=4.2;g.lineCap='round';
 g.beginPath();
 if(front)g.ellipse(cx,C.rimY+dip,rx,4.2,0,0,Math.PI);
 else g.ellipse(cx,C.rimY+dip,rx,4.2,0,Math.PI,2*Math.PI);
 g.stroke();
}
function drawNet(g,net){
 g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=1.1;g.beginPath();
 const P=(r,c)=>net.pts[r*NC+c];
 for(let r=0;r<NR-1;r++)for(let c=0;c<NC-1;c++){
  g.moveTo(P(r,c).x,P(r,c).y);g.lineTo(P(r+1,c+1).x,P(r+1,c+1).y);
  g.moveTo(P(r,c+1).x,P(r,c+1).y);g.lineTo(P(r+1,c).x,P(r+1,c).y);
 }
 g.stroke();
}

/* ---------- defender ---------- */
const sm=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
const lerp2=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
function ik(Sh,T,l1,l2){
 let dx=T.x-Sh.x,dy=T.y-Sh.y,d=Math.hypot(dx,dy);
 const mx=l1+l2-.5;if(d>mx){dx*=mx/d;dy*=mx/d;d=mx}
 if(d<10)d=10;
 const a=Math.atan2(dy,dx),c=Math.max(-1,Math.min(1,(l1*l1+d*d-l2*l2)/(2*l1*d))),A=Math.acos(c);
 const e1={x:Sh.x+l1*Math.cos(a+A),y:Sh.y+l1*Math.sin(a+A)},e2={x:Sh.x+l1*Math.cos(a-A),y:Sh.y+l1*Math.sin(a-A)};
 return {e:(e1.x+e1.y>e2.x+e2.y)?e1:e2,w:{x:Sh.x+dx,y:Sh.y+dy}};
}
function defPose(T,idle){
 const x0=defX(),gN={x:x0-22,y:192},gF={x:x0-38,y:208},cN={x:x0-26,y:186},cF={x:x0-40,y:204};
 if(idle){const s=Math.sin(S.idleT*2.6);return {lift:Math.max(0,2*s),hn:{x:gN.x+3*s,y:gN.y-4*s},hf:{x:gF.x-2*s,y:gF.y+3*s}}}
 const blk=S.opts&&S.opts.blocked&&S.sim&&S.sim.blk?S.sim.blk:null;
 const J=blk?34:18,u=Math.max(0,Math.min(1,(T-(RELT-.2))/.75)),lift=J*Math.sin(Math.PI*u);
 let hn,hf;
 if(blk){
  const tb=RELT+blk.t,e=sm((T-(RELT-.12))/(tb-(RELT-.12))),B={x:blk.x,y:blk.y};
  hn=lerp2(gN,B,e);
  if(T>tb)hn=lerp2(B,{x:B.x+20,y:B.y-12},sm((T-tb)/.25));
  hf=lerp2(gF,{x:hn.x+10,y:hn.y+22},e*.8);
 }else{const e=sm((T-(RELT-.15))/.2);hn=lerp2(gN,cN,e);hf=lerp2(gF,cF,e)}
 return {lift,hn,hf};
}
function drawDefender(g,dp){
 const SK='#7a4a32',SKD='#5d3724',JER='#2f6fe0',SHO='#eef2f8',x0=defX(),ay=C.floor-7-dp.lift;
 const ankle={x:x0,y:ay},knee={x:x0-9,y:ay-39},hip={x:x0+5,y:ay-76},ankle2={x:x0+15,y:ay},knee2={x:x0+3,y:ay-39};
 const sh={x:hip.x-4,y:hip.y-52},head={x:sh.x-3,y:sh.y-20};
 g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(x0+6,C.floor+5,36-dp.lift*.4,6,0,0,6.2832);g.fill();
 const far=ik(sh,dp.hf,30,40),near=ik(sh,dp.hn,30,40);
 BUCourtside.athlete(g,{hip,knee,knee2,ankle,ankle2,head,sh,near,far},
  {skin:SK,skinDark:SKD,jersey:JER,shorts:SHO,number:8,hair:'buzz'},1,-1);
}
/* ---------- engine ---------- */
const S={look:null,def:false,host:null,shake:0,dist:4.5,zoom:1,canvas:null,ctx:null,dpr:1,raf:0,last:0,mode:'idle',T:0,idleT:0,sim:null,pt:0,ev:0,slow:1,cb:null,opts:null,
 trail:[],net:null,rimAmp:0,rimPh:0,bAmp:0,bPh:0,glow:0,bp:null,endT:0,fin:false,callSet:false};
function setCall(text,cls){const el=S.host&&S.host.querySelector('.ftCall');if(el){el.textContent=text;el.className='ftCall '+(cls||'')}}
function snd(type,s){
 if(window.BURealAudio&&BURealAudio.play(type==='swish'?'swish':type==='rim'?'rim':type==='board'?'board':'',Math.max(.3,Math.min(1,s||.7))))return;
 if(type==='swish'||type==='rim'||type==='board')return;
 if(typeof tone!=='function')return;
 try{
  if(type==='rim'){
   // Metallic rim: short, inharmonic ringing partials rather than a single electronic beep.
   const c=audio();if(!c)return;
   const now=c.currentTime, strength=Math.min(1,Math.max(.2,s||.5));
   [510,790,1170,1810].forEach((hz,i)=>{
    const o=c.createOscillator(),g=c.createGain();o.type='sine';
    o.frequency.setValueAtTime(hz*(.97+Math.random()*.06),now);
    const duration=.17+i*.045;
    g.gain.setValueAtTime(.0001,now);g.gain.linearRampToValueAtTime((.065/(i+1))*strength,now+.004);
    g.gain.exponentialRampToValueAtTime(.0001,now+duration);
    o.connect(g);g.connect(c.destination);o.start(now);o.stop(now+duration+.01);
   });
  }
  else if(type==='board')tone(150,0,.1,'square',.045*(.5+s));
  else if(type==='swish'){
   // Broadband, filtered net-rustle: plays only when the ball actually passes the rim.
   const c=audio();if(!c)return;const duration=.32,now=c.currentTime;
   const b=c.createBuffer(1,Math.ceil(c.sampleRate*duration),c.sampleRate),data=b.getChannelData(0);
   for(let i=0;i<data.length;i++){const t=i/c.sampleRate;data[i]=(Math.random()*2-1)*(Math.sin(Math.PI*t/duration)**1.6);}
   const src=c.createBufferSource(),hp=c.createBiquadFilter(),lp=c.createBiquadFilter(),g=c.createGain();
   src.buffer=b;hp.type='highpass';hp.frequency.value=850;lp.type='lowpass';lp.frequency.value=6600;
   g.gain.setValueAtTime(.0001,now);g.gain.linearRampToValueAtTime(.24,now+.055);
   g.gain.exponentialRampToValueAtTime(.0001,now+duration);
   src.connect(hp);hp.connect(lp);lp.connect(g);g.connect(c.destination);src.start(now);src.stop(now+duration);
  }
  else if(type==='floor')tone(110,0,.12,'sine',.05*(.4+s));
 }catch(e){}
}
function onEvent(e){
 if(e.type==='rim'){try{window.BUArena&&BUArena.impact('rim')}catch(_){}S.rimAmp=Math.min(6,2+4*e.s);S.rimPh=0;snd('rim',e.s)}
 else if(e.type==='board'){S.bAmp=Math.min(2.5,.8+2*e.s);S.bPh=0;snd('board',e.s)}
 else if(e.type==='swish'){
  S.glow=1;S.opts?.onResult?.();snd('swish',1);try{if(window.BUArena){BUArena.impact('swish');BUArena.ftShot(true)}}catch(_){}
  S.net.pts.forEach((p,i)=>{if(!p.pin){const r=Math.floor(i/NC);p.py-=3+r*.8;p.px+=(Math.random()-.5)*1.5}});
  S.callSet=true;
  setCall(S.sim.rim?'BUCKET!':((S.opts&&S.opts.streak>=3)?'ON FIRE! 🔥':'SWISH!'),'ftHit');try{window.buSfx&&buSfx('cheer')}catch(_){}
 }
 else if(e.type==='block'){
  S.shake=.25;S.callSet=true;setCall('BLOCKED! 🛡️','ftMissed');try{window.buSfx&&buSfx('slap')}catch(_){}
  if(typeof tone==='function'){try{tone(140,0,.16,'square',.08,70)}catch(_){}}
 }
 else if(e.type==='floor')snd('floor',e.s);
}
function finish(){
 if(S.fin)return;S.fin=true;S.mode='post';if(!S.sim.made)S.opts?.onResult?.();
 if(!S.callSet)setCall(S.sim.rim||S.sim.board?'RIM OUT!':'AIRBALL!','ftMissed');try{if(!S.sim.made&&window.BUArena)BUArena.ftShot(false)}catch(_){}
 const cb=S.cb;S.cb=null;
 setTimeout(()=>{if(cb)cb({hit:S.sim.made,rim:S.sim.rim,blocked:!!S.sim.blk})},Math.round(420/(S.speed||1)));
}
function update(dt){
 S.idleT+=dt;
 if(S.mode==='shot'||S.mode==='post')S.T+=dt*(S.speed||1);
 S.bp=null;
 if(S.mode==='shot'&&S.T>=RELT){
  const sim=S.sim,n=sim.frames.length/3;
  const i=Math.min(n-1,Math.floor(S.pt/sim.dt));
  const bx=sim.frames[3*i],by=sim.frames[3*i+1];
  const d=Math.hypot(bx-C.rimCx,by-C.rimY);
  let want=(d<80&&bx>C.rimNear-60&&S.pt<S.endT-.15)?.42:1;
  if(sim.blk&&S.pt<.35)want=.4;
  S.slow+=(want-S.slow)*Math.min(1,dt*10);
  S.pt+=dt*S.slow*(S.speed||1);
  while(S.ev<sim.ev.length&&sim.ev[S.ev].t<=S.pt){onEvent(sim.ev[S.ev]);S.ev++}
  if(S.pt>=S.endT)finish();
 }else S.slow+=(1-S.slow)*Math.min(1,dt*10);
 if((S.mode==='shot'&&S.T>=RELT)||S.mode==='post'){
  const sim=S.sim,n=sim.frames.length/3,i=Math.min(n-1,Math.floor(S.pt/sim.dt));
  S.bp={x:sim.frames[3*i],y:sim.frames[3*i+1],a:sim.frames[3*i+2]};
  if(S.mode==='shot'){S.trail.push({x:S.bp.x,y:S.bp.y});if(S.trail.length>14)S.trail.shift()}
 }
 const sdt=dt*S.slow;
 S.rimPh+=sdt*55;S.rimAmp*=Math.exp(-6*sdt);
 S.bPh+=sdt*60;S.bAmp*=Math.exp(-7*sdt);
 S.glow=Math.max(0,S.glow-dt*1.6);S.shake=Math.max(0,S.shake-dt*.9);
 const dip=S.rimAmp*Math.sin(S.rimPh);
 for(let k=0;k<2;k++)netStep(S.net,sdt/2,S.bp,dip);
}
function draw(){
 const g=S.ctx;
 const broadcast=window.BUCourtside;
 const push=broadcast.reduced?.matches?0:Math.min(1,Math.max(0,(1-S.slow)/.58));
 const focusX=W+(C.rimCx-W)*S.zoom,focusY=H+(C.rimY-H)*S.zoom;
 g.setTransform(S.dpr,0,0,S.dpr,0,0);g.clearRect(0,0,W,H);
 g.save();
 // Tighten the framing during the existing rim slowdown without changing flight time.
 g.translate(focusX,focusY);g.scale(1+push*.16,1+push*.16);g.translate(-focusX,-focusY);
 const live=broadcast.arena(g,W,H,S.idleT,S.glow);
 if(!live)g.drawImage(BG,0,0,W,H);
 const z=S.zoom;
 g.save();
 if(S.shake>0&&!broadcast.reduced?.matches)g.translate((Math.random()-.5)*7*S.shake/.25,(Math.random()-.5)*5*S.shake/.25);
 g.translate(W,H);g.scale(z,z);g.translate(-W,-H);
 if(live){
   broadcast.support(g,C.rimCx,C.rimY,C.floor);
   g.strokeStyle='#ffbc63';g.lineWidth=2;g.beginPath();g.ellipse(C.px-5,C.floor+3,34,7,0,0,Math.PI*2);g.stroke();
 }else drawSet(g);
 const idle=S.mode==='idle';
 const p=poseAt(idle?0:S.T);
 if(idle){const s=Math.sin(S.idleT*2.2);p.k+=2.5*s;p.a+=1.5*s;p.f+=1.5*s}
 const j=joints(p);
 const dip=S.rimAmp*Math.sin(S.rimPh),sx=S.bAmp*Math.sin(S.bPh);
 drawBoard(g,sx);
 drawRim(g,dip,false);
 const held=idle||S.T<RELT;
 drawPlayer(g,p,j,held);
 if(S.def)drawDefender(g,defPose(idle?0:S.T,idle));
 if(!held&&S.bp){
  S.trail.forEach((t,i)=>{g.fillStyle='rgba(255,205,126,'+(i/S.trail.length*.072)+')';g.beginPath();g.arc(t.x,t.y,C.r*.75,0,6.2832);g.fill()});
  const sh=Math.max(.15,1-(C.floor-S.bp.y)/360);
  g.fillStyle='rgba(0,0,0,'+(.28*sh)+')';g.beginPath();g.ellipse(S.bp.x,C.floor+5,C.r*(.6+sh*.6),3,0,0,6.2832);g.fill();
  drawBall(g,S.bp.x,S.bp.y,S.bp.a,1);
 }
 drawNet(g,S.net);
 drawRim(g,dip,true);
 if(S.glow>0){
  const rg=g.createRadialGradient(C.rimCx,C.rimY+10,2,C.rimCx,C.rimY+10,70);
  rg.addColorStop(0,'rgba(255,183,64,'+(.37*S.glow)+')');rg.addColorStop(1,'rgba(255,183,64,0)');
  g.fillStyle=rg;g.fillRect(C.rimCx-80,C.rimY-60,160,160);
 }
 g.restore();
 const sl=1-S.slow;
 g.restore();
 if(sl>.02&&!broadcast.reduced?.matches){
  const vg=g.createRadialGradient(W+(C.rimCx-W)*z,H+(C.rimY-H)*z,60*z,W*.5,H*.5,W*.75);
  vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,'+(.5*sl/.58)+')');
  g.fillStyle=vg;g.fillRect(0,0,W,H);
 }
}
function frame(ts){
 if(!S.canvas||!S.canvas.isConnected){S.raf=0;return}
 const dt=Math.min(.033,(ts-S.last)/1000||.016);S.last=ts;
 update(dt);draw();
 S.raf=requestAnimationFrame(frame);
}
const API={
 mount(host,o){
  API.destroy();
  if(o&&Object.prototype.hasOwnProperty.call(o,'look'))S.look=o.look||null;
  S.host=host;S.def=!!(o&&o.defender);S.opts=null;
  setDist((o&&o.dist)||4.5);
  if(!BG)BG=buildBg();
  const cv=document.createElement('canvas');
  S.dpr=Math.min(2,Math.max(1.5,window.devicePixelRatio||1));
  cv.width=Math.round(W*S.dpr);cv.height=Math.round(H*S.dpr);
  host.insertBefore(cv,host.firstChild);
  S.canvas=cv;S.ctx=cv.getContext('2d');S.net=makeNet();
  API.reset();
  S.last=performance.now();S.raf=requestAnimationFrame(frame);
 },
 reset(){S.mode='idle';S.T=0;S.sim=null;S.pt=0;S.ev=0;S.trail=[];S.glow=0;S.fin=false;S.callSet=false;S.cb=null;S.bp=null},
 shoot(o,cb){
  if(!S.canvas||S.mode==='shot'){if(cb)cb({});return}
  const pr=poseAt(RELT),jt=joints(pr);
  const x0=jt.wrist.x+pr.bx,y0=jt.wrist.y+pr.by;
  S.opts=o;
  const sim=plan(!!o.hit,o.err||0,x0,y0,!!o.blocked);
  if(!sim){if(cb)cb({});return}
  let tf=-1;for(const e of sim.ev)if(e.type==='floor'){tf=e.t;break}
  S.sim=sim;S.opts=o;S.cb=cb;S.mode='shot';S.T=0;S.pt=0;S.ev=0;S.slow=1;S.trail=[];S.fin=false;S.callSet=false;
  S.endT=tf>0?Math.min(sim.tEnd,tf+.3):sim.tEnd;
 },
 setSpot(d){setDist(d||4.5)},
 setLook(l){S.look=l||null;},
 setSpeed(v){S.speed=Math.max(1,Math.min(2.5,Number(v)||1));},
 destroy(){
  if(S.raf)cancelAnimationFrame(S.raf);
  S.raf=0;S.canvas=null;S.ctx=null;S.mode='idle';S.cb=null;
 }
};
window.FTAnim=API;
})();
