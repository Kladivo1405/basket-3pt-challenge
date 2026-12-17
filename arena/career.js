(() => {
  'use strict';
  let generation=0, frame=0, canvas, run, finishCallback, impactTime, finishTime;
  const {drawStage,timing}=window.BUDunkStage;
  function destroy(){
    generation++;
    cancelAnimationFrame(frame);
    canvas=run=finishCallback=null;
    FTAnim.destroy();
  }
  window.CareerVisual=Object.freeze({
    destroy,
    mountShot(host,dist,look){
      destroy(); FTAnim.mount(host,{dist,look}); FTAnim.setSpeed(2.5);
    },
    shoot(hit,callback){
      const token=generation;
      let done=false;
      function settle(){
        if(done||token!==generation)return;
        done=true;clearTimeout(timeout);callback();
      }
      const timeout=setTimeout(settle,5500);
      FTAnim.shoot({hit:!!hit,err:hit?0:2.5,streak:0},settle);
    },
    mountDunk(host,settings,look,now){
      destroy();
      canvas=document.createElement('canvas');
      canvas.width=960;canvas.height=540;
      canvas.setAttribute('aria-label','Your player approaching, jumping and dunking');
      host.prepend(canvas);
      run={trick:{id:settings.windmill?'windmill':'twohand',name:settings.windmill?'WINDMILL':'TWO-HAND DUNK',gap:settings.gap,window:settings.window},
        notes:Array.from({length:settings.cues},(_,i)=>({time:2.2+i*settings.gap})),combo:0};
      const {impact,end}=timing(run);
      frame=requestAnimationFrame(function tick(){
        if(!canvas?.isConnected)return;
        const t=run.result?impactTime+(performance.now()-finishTime)/1000:Math.min(impact-.025,Math.max(0,(now()-settings.origin)/1000));
        drawStage(canvas,t,run,look);
        if(run.result&&t>=end){
          const cb=finishCallback;finishCallback=null;cb?.();return;
        }
        frame=requestAnimationFrame(tick);
      });
      run.elapsed=()=>Math.max(0,(now()-settings.origin)/1000);
    },
    finishDunk(success,callback){
      if(!run)return callback();
      run.result={success:!!success};impactTime=Math.min(timing(run).impact-.025,run.elapsed());
      finishTime=performance.now();finishCallback=callback;
    }
  });
})();
