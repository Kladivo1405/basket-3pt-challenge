// Shared visual layer. Court coordinates and simulation time come from the game.
window.BUCourtside = (() => {
  'use strict';
  const stands = new Image();
  stands.src = 'arena/stands.webp';
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const tau = Math.PI * 2;
  const mix = (a,b,t) => ({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
  function oval(g,x,y,w,h,color) {
    g.fillStyle=color; g.beginPath(); g.ellipse(x,y,w,h,0,0,tau); g.fill();
  }
  function line(g,a,b,width,color) {
    g.strokeStyle=color; g.lineWidth=width; g.lineCap='round';
    g.beginPath(); g.moveTo(a.x,a.y); g.lineTo(b.x,b.y); g.stroke();
  }
  const paths = new Map();
  function paint(g,d,color) {
    if(!paths.has(d))paths.set(d,new Path2D(d));
    g.fillStyle=color;g.fill(paths.get(d));
  }
  function gradient(g,x0,y0,x1,y1,colors) {
    const grad=g.createLinearGradient(x0,y0,x1,y1);
    colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));
    return grad;
  }
  function arena(g,w,h,t,cheer=0) {
    if(!stands.naturalWidth)return false;
    g.save();
    g.scale(w/640,h/420);
    // Keep the boards level and the near half of the floor visible at every zoom.
    g.drawImage(stands,0,0,640,420);
    g.fillStyle=gradient(g,0,0,0,420,['#04101f22','#030a1694','#020a1499','#0d0e180e','#140b0b33']);
    g.fillRect(0,0,640,420);
    g.fillStyle=gradient(g,0,0,640,0,['#03091566','#09102300','#09102300','#07152244']);
    g.fillRect(0,0,640,420);
    g.textBaseline='middle';g.textAlign='center';g.fillStyle='#fff5de';
    g.font='italic 800 13px BUDisplay,Arial';
    g.fillText('BASKETBALL  /  UNIVERSE',325,270);
    if(!reduced?.matches) {
      g.globalCompositeOperation='lighter';
      for(let i=0;i<16;i++){
        const f=Math.max(0,Math.sin(t*(1.9+i%3)+i*31.7));
        const alpha=Math.pow(f,38)*(.29+cheer*.55);
        if(alpha<.04)continue;
        const x=18+(i*193)%600,y=88+(i*73)%146;
        const halo=g.createRadialGradient(x,y,0,x,y,10);
        halo.addColorStop(0,'#e4faff');halo.addColorStop(.22,'#95cfff88');halo.addColorStop(1,'#64aeff00');
        g.globalAlpha=alpha;g.fillStyle=halo;g.fillRect(x-10,y-10,20,20);
        oval(g,x,y,1.3,1.3,'white');
      }
    }
    g.restore();return true;
  }
  function support(g,x,y,floor) {
    g.save();g.translate(x,y);
    const metal=gradient(g,0,0,0,9,['#8294a0','#273743','#111d28']);
    const base=floor-y;
    paint(g,'M36 -48 L97 -15 L105 6 L35 -29 Z',metal);
    paint(g,'M43 -18 L106 3 L110 24 L42 -8 Z','#1a2733');
    line(g,{x:40,y:-47},{x:95,y:-16},2,'#b4c6cf');
    line(g,{x:42,y:-18},{x:106,y:5},2,'#8294a3');
    g.fillStyle=gradient(g,89,0,110,0,['#102535','#435668','#0a151f']);g.fillRect(89,-5,21,base);
    oval(g,98,base,52,5,'#160d0a60');
    g.fillStyle=gradient(g,72,0,127,0,['#131c27','#273946','#101624','#080f18']);
    g.beginPath();g.roundRect(72,base-116,54,116,5);g.fill();
    g.fillStyle='#ff6822';g.fillRect(72,base-110,54,3);g.fillRect(72,base-14,54,2);
    g.font='italic 800 23px BUDisplay,Arial';g.fillStyle='white';g.textAlign='center';g.fillText('BU',99,base-49);
    g.restore();
  }
  // Draw a tapered limb or fabric panel along the actual animated bones.
  function part(g,a,b,r1,r2,color,cloth=false,trim=null) {
    const d=Math.hypot(b.x-a.x,b.y-a.y);
    g.save();g.translate(a.x,a.y);g.rotate(Math.atan2(a.x-b.x,b.y-a.y));
    g.beginPath();g.moveTo(-r1,0);g.quadraticCurveTo(-r1*1.14,d*.43,-r2,d);
    g.quadraticCurveTo(0,d+(cloth?1:r2),r2,d);g.quadraticCurveTo(r1*1.12,d*.34,r1,0);
    g.quadraticCurveTo(0,-r1*1.55,-r1,0);g.closePath();
    g.fillStyle=color;g.fill();
    g.fillStyle=gradient(g,-r1,0,r1,0,['#0709198c','#090f272b','#ffe3bd30','#ffffff05','#17101e4a']);g.fill();
    if(trim) {
      g.clip();g.fillStyle=trim;g.fillRect(-r2,d-3,2*r2,1.6);
      g.fillRect(-r1+2,0,1.4,d);
    }
    g.restore();
  }
  function athlete(g,j,look={},unit=1,dir=1,held) {
    const skin=look.skin||'#bb7148',dark=look.skinDark||'#78452d',jersey=look.jersey||'#ef671f';
    const trim=look.trim||'#fff3df',shorts=look.shorts||'#151f30',hair=look.hairColor||'#211b1a';
    const {hip,sh,head,near,far}=j;
    const limb=(a,b,w,v,c,cloth,edge)=>part(g,a,b,w*unit,v*unit,c,cloth,edge);
    function leg(knee,ankle,back) {
      const sock=mix(knee,ankle,.5);
      limb(hip,knee,10,6,back?dark:skin);
      limb(knee,ankle,6,3.8,back?dark:skin);
      limb(sock,ankle,5.5,4.4,back?'#a9b5bc':'#f3f5ef');
      limb(hip,mix(hip,knee,.74),13,10.8,shorts,true,trim);
      g.save();g.translate(ankle.x,ankle.y);g.scale(unit*dir,unit);
      paint(g,'M-6 -4 L3 -4 Q6 0 15 2 Q20 3 18 7 L-7 7 Z',look.shoe||'#fafafa');
      paint(g,'M-7 4 Q3 7 19 4 L18 8 L-7 8Z',look.sole||'#15202c');
      paint(g,'M-5 -3 L3 2 L12 1 L2 5 L-5 2Z',jersey);
      if(back){g.globalAlpha=.35;paint(g,'M-6 -4 L3 -4 L18 3 L18 7 L-7 7 Z','#141822')}
      g.restore();
    }
    function arm(a,back) {
      const c=back?dark:skin;
      limb(sh,a.e,7.3,4.9,!back&&look.acc==='sleeve'?trim:c);
      limb(a.e,a.w,5.3,3.3,c);
      oval(g,sh.x,sh.y,6.6*unit,6.8*unit,c);
      if(a.tip){
        limb(a.w,a.tip,3.5,1.8,c);
        line(g,a.w,{x:a.tip.x-2*unit*dir,y:a.tip.y+3*unit},1.6*unit,c);
      }else oval(g,a.w.x,a.w.y,4*unit,4*unit,c);
    }
    g.save();leg(j.knee2,j.ankle2,true);arm(far,true);
    limb(sh,head,6.2,5.5,skin);
    leg(j.knee,j.ankle,false);
    g.save();g.translate(sh.x,sh.y);g.rotate(Math.atan2(sh.x-hip.x,hip.y-sh.y));g.scale(unit*dir,Math.hypot(hip.x-sh.x,hip.y-sh.y)/50);
    const shirt='M-14 -1 L-5 -5 Q6 3 11 0 Q19 12 15 25 L16 49 Q2 53 -16 49 L-13 34 Q-17 19 -14 -1Z';
    paint(g,shirt,jersey);
    paint(g,shirt,gradient(g,-16,0,16,0,['#0d13218c','#05071721','#fff4d818','#1a101c57']));
    paint(g,'M-15 17 L-11 20 L-11 48 L-15 49Z M-6 -5 Q5 3 11 0 L12 3 Q3 6 -8 -3 Z',trim);
    paint(g,'M-13 41 L10 36 L-9 43 L14 43 L-14 47Z','#14101a42');
    g.scale(dir,1);g.font='italic 800 16px BUDisplay,Arial';g.textAlign='center';g.textBaseline='middle';
    g.fillStyle=trim;g.fillText(String(look.number??23),0,29,23);
    g.restore();
    g.save();g.translate(head.x,head.y);g.scale(unit*dir,unit);
    const face='M-9 3 Q-13 -12 1 -12 Q10 -12 10 -3 L12 1 L10 2 L9 8 Q8 12 2 10 L-5 7Z';
    paint(g,face,skin);paint(g,face,gradient(g,-11,0,12,0,['#0a0a17a3','#35191347','#ffddb32f']));
    if(look.hair!=='bald'){
      if(look.hair==='afro')oval(g,-2,-8,13,9,hair);
      if(look.hair==='long')oval(g,-9,0,4,14,hair);
      if(look.hair==='bun')oval(g,-10,-11,5,5,hair);
      if(look.hair==='mohawk')oval(g,-1,-11,9,5,hair);
      paint(g,'M-9 5 Q-17 -12 -3 -13 Q8 -15 10 -8 L4 -8 L0 -3 L-3 -2 L-5 5Z',hair);
      if(look.hair!=='buzz')for(let i=0;i<7;i++)oval(g,-9+i*2.7,-10-3*Math.sin(i*.6),2.6,2.4,hair);
    }
    oval(g,-2,0,2.4,3.1,skin);
    paint(g,'M4 -4 L10 -4 L8 -2.6 L4 -3Z M6 5 L10 4 L9 5.3Z','#261815');
    oval(g,7.3,-1.7,1.7,.86,'#fff5df');oval(g,8,-1.7,.8,.86,'#15141c');
    if(look.acc==='headband')paint(g,'M-11 -7 L10 -7 L10 -4 L-11 -4Z',trim);
    g.restore();
    held?.();arm(near,false);g.restore();
  }
  return {arena,athlete,support,reduced};
})();
