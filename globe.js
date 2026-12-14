/* Orthographic projection of a spherical grid. Longitude and latitude stay fixed to each tile. */
globalThis.Globe = (() => {
  const {COLS, ROWS, LAND, OBJECTS, SPECIES, clamp, flooded, dirty, fresh, isAnimalEgg}=Workshop;
  const TAU=Math.PI*2;
  const vertex=(u,v)=>{
    const lat=(.5-v)*Math.PI, lng=(u-.5)*TAU;
    return [Math.sin(lng)*Math.cos(lat),Math.sin(lat),Math.cos(lng)*Math.cos(lat)];
  };
  const geometry=Array.from({length:COLS*ROWS},(_,i)=>{
    const x=i%COLS, y=Math.floor(i/COLS);
    const v=(dx,dy)=>vertex((x+dx)/COLS,(y+dy)/ROWS);
    const parts=[];
    for(let a=0;a<4;a++)for(let b=0;b<3;b++)parts.push([v(a/4,b/3),v((a+1)/4,b/3),v((a+1)/4,(b+1)/3),v(a/4,(b+1)/3)]);
    const outline=[v(0,0),v(.33,0),v(.67,0),v(1,0),v(1,.5),v(1,1),v(.67,1),v(.33,1),v(0,1),v(0,.5)];
    return {center:v(.5,.5),parts,outline,simpleParts:[outline]};
  });
  const colors=Object.fromEntries(Object.entries(LAND).map(([key,[,,hex]])=>[key,[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))]));
  const shade=(rgb,k)=>'rgb('+rgb.map(n=>Math.round(clamp(n*k,0,255))).join(',')+')';
  function coverWorld(){
    const world=fresh('星球製造坊');
    Object.assign(world,{planet:true,ocean:true,population:4});
    const map=[
      'oooooooooooooooooo',
      'oommooofffoooffooo',
      'offffofffmmfooffoo',
      'ofmmfffgggrfgooooo',
      'oogggrrfffrggooffo',
      'oooggrggooggooffgo',
      'ogfooffoooggrffgoo',
      'oggoooooofffffoooo',
      'oooooooooooooooooo',
    ];
    const types={o:'ocean',m:'mountain',f:'forest',g:'meadow',r:'river'};
    world.tiles.forEach((t,i)=>{
      t.land=types[map[Math.floor(i/COLS)][i%COLS]]||'ocean';
      t.growth=1;
    });
    world.tiles[4*COLS+8].building='hut';
    world.tiles[4*COLS+11].building='farm';
    world.tiles[5*COLS+6].animal=0;
    world.tiles[3*COLS+10].resident=true;
    return world;
  }
  function ellipse(ctx,x,y,rx,ry,fill){
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);ctx.fillStyle=fill;ctx.fill();
  }
  function shape(ctx,points,fill){
    if(!points.length)return;
    ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);
    points.slice(1).forEach(([x,y])=>ctx.lineTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();
  }
  function clipVisible(points){
    const out=[];
    points.forEach((p,i)=>{
      const q=points[(i+1)%points.length];
      if(p[2]>=0)out.push(p);
      if((p[2]<0)!==(q[2]<0)){
        const t=p[2]/(p[2]-q[2]);
        const x=p[0]+(q[0]-p[0])*t, y=p[1]+(q[1]-p[1])*t;
        const len=Math.hypot(x,y)||1;
        out.push([x/len,y/len,0]);
      }
    });
    return out;
  }
  function tree(ctx,x,y,k,rare){
    ctx.save();ctx.translate(x,y);ctx.scale(k,k);
    ellipse(ctx,3,0,10,3,'#173e4b52');
    ctx.fillStyle='#735851';ctx.fillRect(-1.6,-16,3.2,16);
    for(let a=0;a<3;a++){
      const v=a*6, w=10-a*2;
      shape(ctx,[[-w,-5-v],[0,-23-v],[w,-5-v],[0,-2-v]],rare?'#b581c8':'#28806b');
      shape(ctx,[[0,-2-v],[-w,-5-v],[0,-23-v]],rare?'#e1a6d7':'#6bcda0');
    }
    ctx.restore();
  }
  function mountain(ctx,x,y,k){
    ctx.save();ctx.translate(x,y);ctx.scale(k,k);
    ellipse(ctx,2,0,17,5,'#35556450');
    shape(ctx,[[-18,1],[-4,-27],[2,-22],[8,-36],[25,1]],'#61728c');
    shape(ctx,[[-18,1],[-4,-27],[4,1]],'#a6a9c8');
    shape(ctx,[[2,-22],[8,-36],[12,1],[4,1]],'#9c9fbd');
    shape(ctx,[[-10,-15],[-4,-27],[1,-19],[-3,-15],[-6,-17]],'#effcff');
    shape(ctx,[[4,-27],[8,-36],[14,-24],[11,-26],[8,-23]],'#e1f7ff');
    ctx.restore();
  }
  function terrainDetail(ctx,x,y,k,land){
    ctx.save();ctx.translate(x,y);ctx.scale(k,k);
    if(land==='volcano'){
      ellipse(ctx,2,0,16,4,'#4e334b69');
      shape(ctx,[[-16,0],[-7,-22],[3,-25],[11,-17],[18,0]],'#654d68');
      shape(ctx,[[-7,-22],[3,-25],[11,-17],[5,-13],[1,-18],[-4,-14]],'#ffa46c');
      shape(ctx,[[2,-20],[7,-15],[8,-3],[12,0],[5,0],[3,-10]],'#e9755a');
    }else if(land==='reef'){
      ellipse(ctx,0,2,14,5,'#429cacaa');
      shape(ctx,[[-10,2],[-10,-5],[-15,-11],[-12,-12],[-8,-8],[-8,-15],[-5,-16],[-4,-7],[0,-10],[1,-7],[-5,-3],[-5,2]],'#ffa8a6');
      shape(ctx,[[4,3],[4,-5],[0,-10],[2,-12],[6,-8],[7,-14],[10,-14],[10,-7],[15,-8],[16,-5],[9,-2],[9,3]],'#f4bf8c');
    }else if(land==='marsh'){
      ellipse(ctx,0,-1,14,4,'#91d4d0ad');
      for(const offset of [-10,1,8])shape(ctx,[[offset,3],[offset-4,-8],[offset+1,-4],[offset+4,-12],[offset+3,3]],'#35665d');
    }else if(land==='desert'){
      shape(ctx,[[-16,1],[-6,-6],[0,-8],[12,1]],'#f3cf91');
      shape(ctx,[[-5,2],[4,-3],[10,-6],[17,2]],'#c88961');
    }else if(land==='tundra'){
      shape(ctx,[[-14,0],[-9,-4],[0,-2],[7,-7],[14,-1],[8,3],[-7,3]],'#e4f4ff');
      ellipse(ctx,-9,-5,2,1.5,'#f6fdff');
    }
    ctx.restore();
  }
  function factory(ctx,x,y,k,type){
    const paint={coal:'#a784a0',plastic:'#bb938a',steel:'#8999b8',cement:'#c4b1a1',refinery:'#ae7e89',
      textile:'#a89ac9',chemical:'#8bae9a',electronics:'#7c94c9'};
    ctx.save();ctx.translate(x,y);ctx.scale(k,k);
    ellipse(ctx,3,1,18,5,'#25365860');
    ctx.fillStyle='#685465';ctx.fillRect(8,-29,5,25);
    ctx.fillStyle='#d4aba7';ctx.fillRect(8,-28,5,4);
    shape(ctx,[[-14,1],[-14,-10],[-6,-16],[-6,-10],[2,-16],[2,-10],[15,-10],[15,1]],paint[type]);
    ctx.fillStyle='#ffdf9d';ctx.fillRect(-11,-6,5,4);ctx.fillRect(-2,-6,5,4);
    ctx.restore();
  }
  function smoke(ctx,x,y,k,time){
    const rise=(time%2600)/2600;
    ellipse(ctx,x+(9+rise*11)*k,y-(31+rise*18)*k,(3+rise*7)*k,(3+rise*4)*k,'rgba(92,77,94,'+(1-rise)*.74+')');
  }
  function hut(ctx,x,y,k,era){
    ctx.save();ctx.translate(x,y);ctx.scale(k,k);
    ellipse(ctx,2,1,14,4,'#244c5259');
    if(era>=5){
      const lead=era===5?24:38, second=era===5?17:25;
      const wall=era===5?'#c78883':era===6?'#94a8d9':'#77bba5';
      for(const [left,height,depth] of [[-13,lead,7],[2,second,6]]){
        ctx.fillStyle=wall;ctx.fillRect(left,-height,12,height);
        shape(ctx,[[left+12,0],[left+12,-height],[left+12+depth,-height-5],[left+12+depth,-4]],'#526481');
        shape(ctx,[[left,-height],[left+12,-height],[left+12+depth,-height-5],[left+depth,-height-5]],era===7?'#b6df89':'#cbd9ee');
        ctx.fillStyle='#ffefb8';
        for(let row=-height+4;row<-3;row+=6){ctx.fillRect(left+2,row,2,3);ctx.fillRect(left+7,row,2,3);}
      }
    }else{
      const wall=era===3?'#d0d5e0':'#fcd3a0', roof=era===4?'#a95b75':era===3?'#8b98b5':'#e99191';
      shape(ctx,[[-9,0],[-9,-13],[7,-15],[7,0]],wall);
      shape(ctx,[[7,0],[15,-5],[15,-17],[7,-15]],era===3?'#8a9aae':'#d68b74');
      shape(ctx,[[-12,-12],[-4,-24],[11,-24],[17,-15],[6,-11]],roof);
      shape(ctx,[[-12,-12],[-4,-24],[7,-14],[6,-11]],era>=3?'#dac4de':'#ffc3a9');
      ctx.fillStyle='#7b5d78';ctx.fillRect(-3,-7,4,7);
    }
    ctx.restore();
  }
  function farm(ctx,x,y,k,era){
    ctx.save();ctx.translate(x,y);ctx.scale(k,k);
    shape(ctx,[[-15,1],[-9,-13],[12,-13],[16,1]],era>=6?'#648a67':'#9f7652');
    for(let a=0;a<5;a++)for(let b=0;b<2;b++)ellipse(ctx,-9+a*5+b*1.5,-8+b*5,2,3,era>=4&&a%2?'#b6db8e':'#efce7a');
    if(era>=5){
      ctx.fillStyle=era===5?'#b38674':era===6?'#ed9676':'#8ee1cb';
      ctx.fillRect(2,-15,9,7);ctx.fillRect(7,-19,4,5);
      ellipse(ctx,4,-8,2.5,2.5,'#354658');ellipse(ctx,10,-8,2.5,2.5,'#354658');
    }else if(era>=3){
      shape(ctx,[[-11,0],[-4,-12],[-1,-12],[-8,0]],era===4?'#9bd2ba':'#d9ad89');
    }
    ctx.restore();
  }
  const sprites=new Map();
  const animalGlyphs=SPECIES.map(species=>species.split(' ').at(-1));
  const sceneryBounds=[-28,-50,56,64];
  const glyphBounds=[-24,-30,48,42];
  function makeSprite(left,top,width,height,paint){
    const sprite=document.createElement('canvas');
    const resolution=3;
    sprite.width=width*resolution;
    sprite.height=height*resolution;
    const ctx=sprite.getContext('2d');
    ctx.setTransform(resolution,0,0,resolution,-left*resolution,-top*resolution);
    paint(ctx);
    return {sprite,left,top,width,height};
  }
  function drawSprite(ctx,key,x,y,k,bounds,paint,variant,size){
    let image=sprites.get(key);
    if(!image){
      image=makeSprite(...bounds,source=>paint(source,0,0,1,variant,size));
      sprites.set(key,image);
    }
    const {sprite,left,top,width,height}=image;
    ctx.drawImage(sprite,x+left*k,y+top*k,width*k,height*k);
  }
  function drawScenery(ctx,paint,variant,x,y,k){
    drawSprite(ctx,paint.name+':'+variant,x,y,k,sceneryBounds,paint,variant);
  }
  function glyph(ctx,x,y,k,text,size){
    ctx.font=size+'px "Segoe UI Emoji", sans-serif';
    ctx.textAlign='center';
    ctx.fillStyle=text==='✦'?'#fff0a4':'#171747';
    ctx.fillText(text,x,y);
  }
  function drawGlyph(ctx,text,size,x,y,k){
    drawSprite(ctx,'glyph:'+size+':'+text,x,y,k,glyphBounds,glyph,text,size);
  }
  const eggPalettes={
    starlight:['#fff5de','#e3d9ff','#7475ba'],
    galaxy:['#8777d0','#494489','#171e50'],
    snowball:['#ffffff','#e8f8ff','#8dbcda'],
    rose:['#fff0f4','#f4adc2','#944a76'],
    book:['#d7e5cb','#66998f','#315565'],
    chocolate:['#f8d3a7','#b26e4e','#512c32'],
    firstSnow:['#fff6fb','#d8cef3','#8e8dc0'],
    sunshine:['#fff8d3','#ffd16c','#e89049']
  };
  function sparkle(ctx,x,y,r,color){
    const points=Array.from({length:8},(_,i)=>{
      const angle=i*Math.PI/4, length=i%2?r*.3:r;
      return [x+Math.sin(angle)*length,y+Math.cos(angle)*length];
    });
    shape(ctx,points,color);
  }
  function snowflake(ctx,x,y,r){
    ctx.save();ctx.translate(x,y);
    ctx.strokeStyle='#fff';ctx.lineWidth=.017;ctx.lineCap='round';
    ctx.beginPath();
    for(let i=0;i<6;i++){
      ctx.moveTo(0,0);ctx.lineTo(0,-r);
      ctx.moveTo(-r*.22,-r*.59);ctx.lineTo(0,-r*.41);ctx.lineTo(r*.22,-r*.59);
      ctx.rotate(TAU/6);
    }
    ctx.stroke();ctx.restore();
  }
  const eggPatterns={
    starlight(ctx){
      for(const [x,y,r] of [[-.22,-.27,.12],[.27,.2,.17],[-.32,.45,.08],[.14,-.59,.055]])sparkle(ctx,x,y,r,'#fffbed');
    },
    galaxy(ctx){
      ctx.save();ctx.rotate(-.49);
      ellipse(ctx,0,.07,.83,.21,'#d6a5fd56');
      ellipse(ctx,0,.08,.86,.083,'#b3d8ff80');
      ctx.restore();
      for(let i=0;i<28;i++)ellipse(ctx,((i*37)%89-44)*.015,((i*31)%107-54)*.015,i%3?.013:.022,i%2?'#f9edff':'#9cdbff');
      sparkle(ctx,.19,-.19,.12,'#fff5cf');
    },
    snowball(ctx){
      for(let i=0;i<44;i++){
        const r=.014+(i%4)*.008;
        ellipse(ctx,((i*29)%87-43)*.018,((i*23)%91-43)*.021,r,r,i%2?'#ffffffbd':'#a6cee96b');
      }
      ctx.beginPath();ctx.moveTo(-.78,.29);ctx.quadraticCurveTo(0,.7,.8,.24);
      ctx.strokeStyle='#f9ffffa8';ctx.lineWidth=.055;ctx.stroke();
    },
    rose(ctx){
      for(const [x,y,r] of [[-.19,-.13,.23],[.34,.34,.13],[-.32,.49,.12],[.21,-.48,.11]]){
        ellipse(ctx,x+r*.69,y+r*.68,r*.45,r*.18,'#76978b');
        ellipse(ctx,x,y,r,r,'#da658b');
        for(let i=0;i<5;i++){
          const angle=i*TAU/5;
          ellipse(ctx,x+Math.cos(angle)*r*.48,y+Math.sin(angle)*r*.48,r*.45,r*.43,'#f99cb2');
        }
        ellipse(ctx,x,y,r*.32,r*.32,'#b84e79');
        ellipse(ctx,x-r*.06,y-r*.065,r*.14,r*.14,'#ffc2ca');
      }
    },
    book(ctx){
      const border='#eedaa0';
      ctx.lineWidth=.03;ctx.strokeStyle=border;ctx.strokeRect(-.48,-.53,.96,1.14);
      ctx.fillStyle='#d7bd8188';ctx.fillRect(-.65,-1,.115,2);
      shape(ctx,[[-.32,-.14],[-.15,-.2],[0,-.12],[.15,-.2],[.32,-.14],[.32,.18],[.15,.13],[0,.22],[-.15,.13],[-.32,.18]],'#fff0c7');
      ctx.beginPath();ctx.moveTo(0,-.1);ctx.lineTo(0,.21);ctx.strokeStyle='#806a67';ctx.lineWidth=.025;ctx.stroke();
      sparkle(ctx,0,-.34,.09,border);sparkle(ctx,0,.42,.09,border);
    },
    chocolate(ctx){
      ctx.beginPath();ctx.moveTo(-.8,-1);ctx.lineTo(.8,-1);ctx.lineTo(.8,-.2);
      ctx.bezierCurveTo(.51,-.16,.66,.42,.41,.39);ctx.bezierCurveTo(.22,.37,.3,-.07,.13,-.09);
      ctx.bezierCurveTo(-.02,-.11,.05,.23,-.13,.24);ctx.bezierCurveTo(-.33,.25,-.25,-.23,-.47,-.14);
      ctx.lineTo(-.8,.02);ctx.closePath();ctx.fillStyle='#683941';ctx.fill();
      for(const [x,y] of [[-.19,-.48],[.13,-.32],[.32,.54],[-.33,.43],[.26,-.62]]){
        ctx.save();ctx.translate(x,y);ctx.rotate(.48);
        ctx.fillStyle='#ffd0a7';ctx.fillRect(-.016,-.038,.032,.076);ctx.restore();
      }
    },
    firstSnow(ctx){
      for(const [x,y,r] of [[-.18,-.14,.22],[.37,.24,.135],[-.32,.48,.107],[.17,-.55,.085]])snowflake(ctx,x,y,r);
      for(const [x,y] of [[-.44,.12],[.12,.41],[.32,-.24],[-.25,-.45],[-.1,.66]])ellipse(ctx,x,y,.02,.02,'#fff');
    },
    sunshine(ctx){
      ctx.save();ctx.translate(0,.06);ctx.strokeStyle='#fff2ac';ctx.lineWidth=.038;ctx.lineCap='round';
      ctx.beginPath();
      for(let i=0;i<12;i++){
        ctx.moveTo(0,-.3);ctx.lineTo(0,i%2?-.36:-.44);ctx.rotate(TAU/12);
      }
      ctx.stroke();
      ellipse(ctx,0,0,.23,.23,'#fff2ac');
      ellipse(ctx,0,0,.17,.17,'#f9bd59');
      ctx.restore();
    }
  };
  function egg(ctx,cx,cy,r,time,style){
    ctx.save();ctx.translate(cx,cy+Math.sin(time*.002)*4);ctx.scale(r,r);
    ctx.beginPath();ctx.moveTo(0,-.98);ctx.bezierCurveTo(.39,-.98,.72,-.25,.72,.22);
    ctx.bezierCurveTo(.72,.64,.43,.86,0,.86);ctx.bezierCurveTo(-.43,.86,-.72,.64,-.72,.22);
    ctx.bezierCurveTo(-.72,-.25,-.39,-.98,0,-.98);ctx.closePath();
    const fill=ctx.createLinearGradient(-.6,-.7,.62,.7);
    const palette=eggPalettes[style]||eggPalettes.starlight;
    palette.forEach((color,i)=>fill.addColorStop([0,.46,1][i],color));
    ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle='#f4edffb0';ctx.lineWidth=.013;ctx.stroke();
    ctx.clip();
    (eggPatterns[style]||eggPatterns.starlight)(ctx);
    ctx.restore();
  }
  function mount(canvas,read,onTap,cover=false,onRotate=()=>{},onHover=()=>{},performanceMode=()=>false){
    const ctx=canvas.getContext('2d');
    let width=0,height=0,cx=0,cy=0,radius=0,last=0,drag=null,hover=-1,spin=false,raf=0;
    let resolution=0;
    let factoryHits=[], animalHits=[], pulse=null, prevWorld=null, focusMotion=null, pointer=null;
    const rect=()=>canvas.getBoundingClientRect();
    function resize(){
      const box=rect();
      if(box.width===width&&box.height===height)return;
      width=box.width;height=box.height;
      cx=width/2;cy=height*.53;radius=Math.min(width*(cover?.37:.34),height*(cover?.36:.36));
      resolution=0;
    }
    function setResolution(simplified){
      const dpr=Math.min(2,devicePixelRatio||1);
      const scale=simplified?Math.min(1,dpr*.75):dpr;
      if(scale===resolution)return;
      resolution=scale;
      canvas.width=Math.max(1,Math.round(width*scale));
      canvas.height=Math.max(1,Math.round(height*scale));
      ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
    }
    const observer=new ResizeObserver(resize);observer.observe(canvas);
    function draw(time) {
      raf=requestAnimationFrame(draw);
      const s=read(), dt=Math.min(50,time-last);last=time;
      if(!s||!width||!height||!radius||document.hidden||canvas.closest('[hidden]'))return;
      if(prevWorld!==s){prevWorld=s;highlight(-1);pointer=null;pulse=null;}
      const simplified=Boolean(s.planet&&drag?.moved&&performanceMode());
      setResolution(simplified);
      if(focusMotion){
        const {world,from,to,started,i,finish}=focusMotion;
        if(world!==s)cancelFocus();
        else{
          const t=clamp((time-started)/440,0,1), ease=t*t*(3-2*t);
          s.rotation[0]=from[0]+(to[0]-from[0])*ease;
          s.rotation[1]=from[1]+(to[1]-from[1])*ease;
          if(t===1){focusMotion=null;highlight(i);pulse={i,time};onRotate();finish(true);}
        }
      }else if(!drag&&(cover||spin)&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
        s.rotation[0]+=dt*(cover?.00007:.00028);
        if(pointer)highlight(hit(pointer));
      }
      ctx.clearRect(0,0,width,height);
      const [yaw,pitch]=s.rotation, C=Math.cos(yaw), S=Math.sin(yaw), P=Math.cos(pitch), Q=Math.sin(pitch);
      const rotate=([x,y,z])=>{
        const u=C*x+S*z,w=C*z-S*x;
        return [u,P*y-Q*w,Q*y+P*w];
      };
      const screen=([x,y])=>[cx+x*radius,cy-y*radius];
      const halo=ctx.createRadialGradient(cx,cy,radius*.6,cx,cy,radius*1.46);
      halo.addColorStop(0,'#94c9ff00');halo.addColorStop(.46,'#80cfff29');halo.addColorStop(1,'#65a6f600');
      ellipse(ctx,cx,cy,radius*1.46,radius*1.46,halo);
      factoryHits=[];animalHits=[];
      if(!s.planet){
        egg(ctx,cx,cy,radius,time,s.eggStyle);
        return;
      }
      const hemisphere=geometry.map((g,i)=>({g,i,p:rotate(g.center)})).filter(({p})=>p[2]>-.47);
      const climate=Math.min(1,s.carbon/110);
      ellipse(ctx,cx,cy,radius+2,radius+2,'#a2e0ffbd');
      ctx.save();ctx.beginPath();ctx.arc(cx,cy,radius,0,TAU);ctx.clip();
      ellipse(ctx,cx,cy,radius,radius,'#688cbb');
      hemisphere.forEach(({g,i,p})=>{
        const t=s.tiles[i];
        const type=flooded(s,t)?'ocean':t.land;
        const latitude=Math.abs(Math.floor(i/COLS)-(ROWS-1)/2);
        const polar=latitude>3&&s.ocean&&climate<.75;
        const base=polar&&climate<((i%4)*.12+.35)?[180,223,239]:colors[type];
        const tint=base.map((n,k)=>n*(1-climate*.20)+[157,119,103][k]*climate*.20);
        const lit=.81+(p[2]*.11-p[0]*.11+p[1]*.14);
        const color=shade(tint,lit+(i%7)*.012);
        for(const part of simplified?g.simpleParts:g.parts){
          const polygon=clipVisible(part.map(rotate)).map(screen);
          shape(ctx,polygon,color);
          if(polygon.length){
            ctx.strokeStyle=simplified&&p[2]>.08?'#435675':color;
            ctx.lineWidth=.66;ctx.stroke();
          }
        }
        if(!simplified&&!cover&&p[2]>.08){
          const border=clipVisible(g.outline.map(rotate)).map(screen);
          if(border.length){
            ctx.beginPath();border.forEach(([x,y],n)=>n?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
            ctx.strokeStyle=hover===i?'#fff4c5':'#18385a30';ctx.lineWidth=hover===i?1.9:.64;ctx.stroke();
            if(hover===i){ctx.fillStyle='#fff5c927';ctx.fill();}
          }
        }
      });
      const lighting=ctx.createRadialGradient(cx-radius*.35,cy-radius*.45,radius*.12,cx+radius*.18,cy+radius*.08,radius*1.24);
      lighting.addColorStop(0,'#edffff52');lighting.addColorStop(.59,'#a9dfff00');lighting.addColorStop(1,'#171747bb');
      ellipse(ctx,cx,cy,radius,radius,lighting);
      const visible=hemisphere.filter(({p})=>p[2]>.08);
      visible.sort((a,b)=>b.p[1]-a.p[1]||a.p[2]-b.p[2]).forEach(({i,p})=>{
        const t=s.tiles[i], [x,y]=screen(p);
        const k=radius/230*(.52+.48*p[2]), shake=pulse?.i===i?Math.max(0,Math.sin((time-pulse.time)/170))*Math.max(0,1-(time-pulse.time)/700)*12:0;
        const underwater=flooded(s,t);
        const animalX=x+(t.resident&&!underwater?7*k:0),animalY=y+6*k-shake;
        if(!cover&&t.animal!=null)animalHits.push({i,x:animalX,y:animalY,k});
        if(underwater){
          if(t.animal!=null)drawGlyph(ctx,animalGlyphs[t.animal],21,animalX,animalY,k);
          return;
        }
        if(t.land==='forest'||t.land==='grove'){
          const scale=k*(.66+.34*(t.growth||.25));
          const rare=t.land==='grove';
          if(!simplified){
            drawScenery(ctx,tree,rare,x-7*k,y-3*k,scale*.75);
            drawScenery(ctx,tree,rare,x+8*k,y+1*k,scale*.86);
          }
          drawScenery(ctx,tree,rare,x,y+5*k,scale);
        }else if(t.land==='mountain')drawScenery(ctx,mountain,null,x,y,k);
        else if(!simplified&&['volcano','reef','marsh','desert','tundra'].includes(t.land))drawScenery(ctx,terrainDetail,t.land,x,y,k);
        else if(!simplified&&t.land==='ocean'&&i%3===0){
          ctx.beginPath();ctx.moveTo(x-9*k,y);ctx.quadraticCurveTo(x,y-3*k,x+8*k,y);
          ctx.strokeStyle='#c1f6ff86';ctx.lineWidth=1.6*k;ctx.stroke();
        }else if(!simplified&&t.land==='meadow'&&i%5===0){
          ellipse(ctx,x-6*k,y,2*k,1.5*k,'#fff4c7');
          ellipse(ctx,x+3*k,y+3*k,1.6*k,k,'#fff4c7');
        }
        if(t.building==='hut')drawScenery(ctx,hut,Math.max(2,s.era),x,y,k);
        else if(t.building==='farm')drawScenery(ctx,farm,Math.max(2,s.era),x,y,k);
        else if(dirty(t.building)){
          drawScenery(ctx,factory,t.building,x,y,k);
          if(!simplified)smoke(ctx,x,y,k,time+i*200);
          if(!cover)factoryHits.push({i,x,y,k});
        }
        else if(t.building)drawGlyph(ctx,OBJECTS[t.building][1],24,x,y-shake,k);
        if(t.resident)drawGlyph(ctx,'🧑‍🌾',21,x-(t.animal!=null?6*k:0),y+4*k-shake,k);
        if(t.animal!=null){
          if(t.starlit&&!simplified)drawGlyph(ctx,'✦',10,animalX+10*k,animalY-11*k,k);
          drawGlyph(ctx,animalGlyphs[t.animal],21,animalX,animalY,k);
        }
      });
      if(!simplified&&s.effects.rain>0){
        ctx.strokeStyle='#ddf7ff95';ctx.lineWidth=1.5;
        for(let i=0;i<31;i++){
          const x=cx+((i*67)%97-48)*radius/50, y=cy+((time*.13+i*39)% (radius*2))-radius;
          ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-4,y+10);ctx.stroke();
        }
      }
      ctx.restore();
      ctx.beginPath();ctx.arc(cx,cy,radius+.3,0,TAU);ctx.lineWidth=1.6;ctx.strokeStyle='#d7f2ff72';ctx.stroke();
    }
    function hit(event){
      const s=read(), box=rect();if(!s||!radius)return -1;
      const x=(event.clientX-box.left-cx)/radius,y=-(event.clientY-box.top-cy)/radius;
      if(!s.planet)return (x/.73)**2+y*y<1?Math.floor(ROWS/2)*COLS+Math.floor(COLS/2):-1;
      if(x*x+y*y>1)return -1;
      const z=Math.sqrt(1-x*x-y*y),[yaw,pitch]=s.rotation;
      const Y=Math.cos(pitch)*y+Math.sin(pitch)*z, w=Math.cos(pitch)*z-Math.sin(pitch)*y;
      const X=Math.cos(yaw)*x-Math.sin(yaw)*w,Z=Math.sin(yaw)*x+Math.cos(yaw)*w;
      const col=clamp(Math.floor((Math.atan2(X,Z)/TAU+.5)*COLS),0,COLS-1);
      const row=clamp(Math.floor((.5-Math.asin(clamp(Y,-1,1))/Math.PI)*ROWS),0,ROWS-1);
      return row*COLS+col;
    }
    function targetAt(event){
      const s=read(),i=hit(event);
      if(!s?.planet||prevWorld!==s||isAnimalEgg(s.active))return {i};
      const box=rect(),x=event.clientX-box.left,y=event.clientY-box.top;
      if(s.active!=='shovel'&&s.active!=='blueprint'){
        const animal=animalHits.findLast(a=>s.tiles[a.i].animal!=null&&Math.abs(x-a.x)<=11*a.k&&y>=a.y-20*a.k&&y<=a.y+2*a.k);
        if(animal)return {i:animal.i,target:'animal'};
      }
      const factory=factoryHits.findLast(f=>dirty(s.tiles[f.i].building)&&Math.abs(x-f.x)<=16*f.k&&y>=f.y-30*f.k&&y<=f.y+4*f.k);
      return factory?{i:factory.i,target:'factory'}:{i};
    }
    function highlight(i){
      if(i===hover)return;
      hover=i;onHover(i);
    }
    function tap({i,target},pointerType){
      if(i<0||cover)return;
      pulse={i,time:performance.now()};onTap(i,{target,pointerType});
    }
    function centerTile(){
      const box=rect();
      return hit({clientX:box.left+cx,clientY:box.top+cy});
    }
    function cancelFocus(){
      if(!focusMotion)return;
      const {finish}=focusMotion;
      focusMotion=null;finish(false);
    }
    function focusTile(i){
      const s=read();
      if(!s?.planet||!geometry[i])return Promise.resolve(false);
      cancelFocus();
      const [x,y,z]=geometry[i].center;
      const yaw=-Math.atan2(x,z),pitch=Math.asin(y);
      const delta=Math.atan2(Math.sin(yaw-s.rotation[0]),Math.cos(yaw-s.rotation[0]));
      const target=[s.rotation[0]+delta,pitch];
      if(matchMedia('(prefers-reduced-motion: reduce)').matches){
        s.rotation=target;highlight(i);onRotate();return Promise.resolve(true);
      }
      return new Promise(finish=>{
        focusMotion={world:s,from:[...s.rotation],to:target,started:performance.now(),i,finish};
      });
    }
    canvas.addEventListener('pointerdown',event=>{
      if(event.button!==0||drag||!read())return;
      if(targetAt(event).i<0)return;
      cancelFocus();
      drag={x:event.clientX,y:event.clientY,moved:false,id:event.pointerId};
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove',event=>{
      const s=read();if(!s)return;
      if(!drag){
        if(event.pointerType==='touch')return;
        pointer={clientX:event.clientX,clientY:event.clientY};
        const {i,target}=targetAt(event);
        highlight(i);
        canvas.style.cursor=target||dirty(s.tiles[i]?.building)?'pointer':'';
        return;
      }
      if(event.pointerId!==drag.id)return;
      const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
      if(drag.moved||Math.hypot(dx,dy)>4){
        s.rotation[0]+=dx*.008;s.rotation[1]=clamp(s.rotation[1]+dy*.008,-Math.PI*.5,Math.PI*.5);
        drag={...drag,x:event.clientX,y:event.clientY,moved:true};highlight(-1);pointer=null;
      }
    });
    canvas.addEventListener('pointerup',event=>{
      if(!drag||event.pointerId!==drag.id)return;
      const {moved}=drag;
      drag=null;
      if(!moved){
        const destination=targetAt(event);
        highlight(destination.i);tap(destination,event.pointerType);
      }else onRotate();
    });
    function cancelDrag(event){
      if(event.pointerId!==drag?.id)return;
      const {moved}=drag;
      drag=null;pointer=null;highlight(-1);
      if(moved)onRotate();
    }
    canvas.addEventListener('pointercancel',cancelDrag);
    canvas.addEventListener('lostpointercapture',cancelDrag);
    canvas.addEventListener('pointerleave',event=>{
      if(event.pointerType==='touch')return;
      pointer=null;highlight(-1);canvas.style.cursor='';
    });
    canvas.addEventListener('focus',()=>{if(canvas.matches(':focus-visible'))highlight(centerTile());});
    canvas.addEventListener('blur',()=>{if(!pointer)highlight(-1);});
    canvas.addEventListener('keydown',event=>{
      const s=read();if(!s)return;
      if(event.key==='Enter'||event.key===' '){
        cancelFocus();
        tap({i:centerTile()},'keyboard');event.preventDefault();
      }
      const delta={ArrowLeft:[-.17,0],ArrowRight:[.17,0],ArrowUp:[0,-.17],ArrowDown:[0,.17]}[event.key];
      if(delta){
        cancelFocus();
        event.preventDefault();s.rotation[0]+=delta[0];s.rotation[1]=clamp(s.rotation[1]+delta[1],-Math.PI*.5,Math.PI*.5);onRotate();highlight(centerTile());
      }
    });
    resize();raf=requestAnimationFrame(draw);
    return {focusTile,cancelFocus,spin(value){spin=value;},stop(){cancelFocus();cancelAnimationFrame(raf);observer.disconnect();}};
  }
  return {mount,coverWorld};
})();
