(() => {
  'use strict';
  const W = Workshop;
  const $ = id => document.getElementById(id);
  const SLOT_KEY='planet-workshop-slots-v1';
  const SETTINGS_KEY='planet-workshop-settings-v1';
  const CORE_KEY='planet-workshop-cores-v2';
  const memory={};
  const escape = value => String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const read=(key,fallback)=>{
    if(Account.active&&Account.owns(key))return Account.read(key,fallback);
    try{return JSON.parse(localStorage.getItem(key))??memory[key]??fallback;}
    catch{return memory[key]??fallback;}
  };
  function write(key,value){
    if(Account.active&&Account.owns(key))return Account.write(key,value);
    memory[key]=JSON.parse(JSON.stringify(value));
    try{localStorage.setItem(key,JSON.stringify(value));return true;}
    catch{return false;}
  }
  const old=read('planet-workshop-save-v1',null);
  if(old&&read(SLOT_KEY,null)===null){
    write(SLOT_KEY,{legacy:{name:old.planetName||'舊星球紀錄',data:old,updated:Date.now()}});
  }
  const settings={music:35,effects:55,theme:'dark',performanceMode:true,...read(SETTINGS_KEY,{})};
  const perks=()=>({balance:0,awards:{},yield:0,grove:false,rare:false,...read(CORE_KEY,{})});
  document.documentElement.dataset.theme=settings.theme;
  let state=null,slotId=null,spin=false,toastTimer=0,lastSave=0,savedLabel='尚未存檔';
  let eggRevealTimer=0;
  let mode='', last=performance.now(), carry=0, realCarry=0, panelMarkup='', shopMarkup='', eraMarkup='';
  let bookTab='species', bookMarkup='';
  let questFilter='all', questMarkup='';
  let audio=null,musicGain=null,sfxGain=null,noteIndex=0;
  const dialog=$('dialog');
  const shopDialog=$('shop-dialog');
  const bookDialog=$('book-dialog');
  const questDialog=$('quest-dialog');
  const factoryDialog=$('factory-dialog');
  const quizForm=$('factory-quiz');
  const overviewDialog=$('overview-dialog');
  const animalDialog=$('animal-dialog');
  let hoverTile=-1,touchHabitatTile=-1;
  let factoryTile=-1;
  let factoryQuiz=null;
  let factorySort='carbon', overviewMarkup='';

  function tone(note,duration,channel,volume=.14,type='sine'){
    if(!audio||!channel||document.hidden)return;
    const osc=audio.createOscillator(), env=audio.createGain(), time=audio.currentTime;
    osc.frequency.value=note;osc.type=type;
    env.gain.setValueAtTime(.0001,time);env.gain.exponentialRampToValueAtTime(volume,time+.045);
    env.gain.exponentialRampToValueAtTime(.0001,time+duration);
    osc.connect(env);env.connect(channel);osc.start(time);osc.stop(time+duration+.02);
  }
  function volumes(){
    if(!audio)return;
    musicGain.gain.setTargetAtTime(settings.music/100*.22,audio.currentTime,.06);
    sfxGain.gain.setTargetAtTime(settings.effects/100*.30,audio.currentTime,.035);
  }
  function initAudio(){
    try{
      if(!audio){
        audio=new (window.AudioContext||window.webkitAudioContext)();
        musicGain=audio.createGain();sfxGain=audio.createGain();
        musicGain.connect(audio.destination);sfxGain.connect(audio.destination);volumes();
        const notes=[261.63,329.63,392,440,392,329.63,293.66,349.23,440,493.88,440,349.23];
        setInterval(()=>{
          if(document.hidden)return;
          tone(notes[noteIndex%notes.length],1.5,musicGain,.105);
          if(noteIndex%4===0)tone(notes[noteIndex%notes.length]/2,2.6,musicGain,.11);
          noteIndex++;
        },920);
      }
      if(audio.state==='suspended')audio.resume().catch(()=>{});
    }catch{}
  }
  function chime(kind='tap'){
    initAudio();
    if(kind==='quest'){
      tone(523,.42,sfxGain,.2,'triangle');
      setTimeout(()=>tone(659,.42,sfxGain,.18,'triangle'),120);
      setTimeout(()=>tone(784,.65,sfxGain,.2,'triangle'),260);
    }
    else if(kind==='era'){tone(587, .28,sfxGain);setTimeout(()=>tone(880,.4,sfxGain),100);}
    else tone(kind==='place'?650:410,.13,sfxGain,.115);
  }
  function notify(message){
    $('toast').textContent=message;$('toast').classList.add('show');
    clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3000);
  }
  function hideEggReveal(){
    clearTimeout(eggRevealTimer);
    $('egg-reveal').hidden=true;
    $('egg-reveal').textContent='';
  }
  function timeText(sec){
    const time=Math.floor(sec);
    return Math.floor(time/60)+' 分 '+String(time%60).padStart(2,'0')+' 秒';
  }
  function save(manual=false,create=false){
    if(!state||!slotId)return;
    const db=read(SLOT_KEY,{});
    if(!create&&!Object.hasOwn(db,slotId)){
      savedLabel='此存檔已刪除';
      $('save-status').textContent=savedLabel;lastSave=performance.now();
      if(manual)notify(savedLabel+'。');
      return;
    }
    db[slotId]={name:state.name,data:state,updated:Date.now()};
    const ok=write(SLOT_KEY,db);
    savedLabel=Account.active?Account.label:ok?'已儲存':'暫存於本次頁面';
    $('save-status').textContent=savedLabel;lastSave=performance.now();
    if(manual&&Account.active){
      notify('正在同步「'+state.name+'」。');
      Account.flush().then(synced=>notify(synced?'已同步至雲端。':Account.label));
    }else if(manual)notify(ok?'已儲存「'+state.name+'」。':'瀏覽器未允許寫入存檔，目前只能暫存。');
  }
  function newId(){
    return 'planet-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2));
  }
  function uniqueStars(container, seed) {
    for(let i=0;i<69;i++){
      const n=Math.sin(i*72.323+seed)*27491.375, m=Math.sin(i*13.37+seed)*19125.76;
      const star=document.createElement('i'),big=i%11===1;
      star.style.left=(100*(n-Math.floor(n)))+'%';
      star.style.top=(100*(m-Math.floor(m)))+'%';
      if(big){star.className='spark';star.textContent='✦';star.style.fontSize=(8+i%8)+'px';}
      else{star.style.width=star.style.height=(1+i%3*.64)+'px';}
      star.style.opacity=.17+(i%8)*.09;
      container.append(star);
    }
  }
  document.querySelectorAll('.starfield').forEach((el,i)=>uniqueStars(el,4+i*13));
  const cover=Globe.coverWorld();
  Globe.mount($('cover-globe'),()=>cover,()=>{},true);
  const globe=Globe.mount($('globe'),()=>state,chooseTile,false,()=>{
    touchHabitatTile=-1;renderHabitat();save();
  },i=>{
    hoverTile=i;
    if(i!==touchHabitatTile)touchHabitatTile=-1;
    renderHabitat();
  },()=>settings.performanceMode);

  function renderHabitat(){
    const preview=$('habitat-preview');
    const tile=state?.tiles[hoverTile];
    preview.hidden=!(tile&&state.planet&&!state.result&&W.isAnimalEgg(state.active));
    if(preview.hidden){$('globe').removeAttribute('aria-describedby');return;}
    $('globe').setAttribute('aria-describedby','habitat-preview');
    const [name,icon]=W.LAND[tile.land];
    const {found,total}=W.habitatProgress(state,tile.land);
    const progress=total?'物種 '+found+' / '+total:'岩地無法孵化';
    const detail=total&&(hoverTile===touchHabitatTile||tile.animal!=null)?
      ' · '+(tile.animal!=null?(hoverTile===touchHabitatTile?'再點查看動物':'已有動物'):'再點一次孵化'):'';
    const label=icon+' '+name;
    if($('habitat-name').textContent!==label)$('habitat-name').textContent=label;
    if($('habitat-progress').textContent!==progress+detail)$('habitat-progress').textContent=progress+detail;
  }
  function showAnimal(i,interact){
    const tile=state.tiles[i],{name,icon,land,description}=W.speciesInfo(tile.animal);
    const [habitat,glyph]=W.LAND[land];
    $('animal-icon').textContent=icon;
    $('animal-name').textContent=name;
    $('animal-habitat').textContent='棲地 · '+glyph+' '+habitat+(tile.starlit?' · 星光個體':'');
    $('animal-description').textContent=description;
    $('animal-location').hidden=tile.land===land;
    $('animal-location').textContent='目前位於'+W.LAND[tile.land][0];
    if(interact){
      const [message,changed]=W.interactAnimal(state,i);
      if(changed){notify(message);chime('place');save();render();}
    }
    if(!animalDialog.open)animalDialog.showModal();
  }
  function chooseTile(i,{target,pointerType}={}){
    if(!state||animalDialog.open)return;
    const tile=state.tiles[i],eggSelected=W.isAnimalEgg(state.active);
    if(eggSelected&&pointerType==='touch'&&tile.land!=='rock'&&touchHabitatTile!==i){
      touchHabitatTile=i;renderHabitat();return;
    }
    touchHabitatTile=-1;renderHabitat();
    if(tile.animal!=null&&(target==='animal'||eggSelected||
      state.active==='inspect'&&target!=='factory'&&!tile.resident)){
      showAnimal(i,state.active==='inspect');return;
    }
    if(!eggSelected&&state.active!=='shovel'&&W.dirty(tile.building)){
      showFactory(i);return;
    }
    const before=state.discoveries.length;
    const [message,changed]=W.place(state,i);
    const found=W.COMBOS.filter(({key})=>state.discoveries.slice(before).includes(key));
    notify(message+(found.length?' · 發現 '+found.map(({name})=>name).join('、'):''));
    if(!changed)return;
    chime('place');
    save();render();
  }
  function enter(id,data,name,create=false){
    slotId=id;state=W.restore(data,name);mode='';spin=false;carry=0;realCarry=0;panelMarkup='';eraMarkup='';
    hoverTile=-1;touchHabitatTile=-1;
    globe.spin(false);
    $('spin').setAttribute('aria-pressed','false');
    $('home').hidden=true;$('top-note').hidden=true;
    $('game').hidden=false;$('top-actions').hidden=false;
    $('planet-name').textContent=state.name;
    if(dialog.open)dialog.close();
    window.scrollTo(0,0);
    announceQuests();save(false,create);render();
    hideEggReveal();
    if(create&&!state.planet){
      const reveal=$('egg-reveal');
      reveal.hidden=false;
      reveal.textContent='抽到的星球蛋 · '+W.itemView(state,'egg')[0];
      eggRevealTimer=setTimeout(hideEggReveal,4000);
    }
    if(state.result)ending();
  }
  function leave(){
    globe.cancelFocus();
    hideEggReveal();
    save();state=null;slotId=null;mode='';panelMarkup='';
    $('game').hidden=true;$('top-actions').hidden=true;
    $('home').hidden=false;$('top-note').hidden=false;
    if(Account.active){Account.refreshStatus();Account.flush();}
    if(shopDialog.open)shopDialog.close();
    if(bookDialog.open)bookDialog.close();
    if(questDialog.open)questDialog.close();
    if(factoryDialog.open)factoryDialog.close();
    if(overviewDialog.open)overviewDialog.close();
    if(animalDialog.open)animalDialog.close();
    if(dialog.open)dialog.close();
    window.scrollTo(0,0);
  }
  function openDialog(type,html){
    mode=type;$('dialog-content').innerHTML=html;
    if(!dialog.open)dialog.showModal();
  }
  const cancel = '<button type="button" data-action="close">返回</button>';
  function newDialog(name=''){
    const bank=perks();
    const choices=[
      ['yield','星塵產量 +12%','2 枚星核',bank.yield<5],
      ['grove','解鎖星光林','2 枚星核',!bank.grove],
      ['rare','解鎖星光動物蛋','3 枚星核',!bank.rare]
    ];
    const coreMarkup=bank.balance||bank.yield||bank.grove||bank.rare?
      '<div class="subhead"><b>永恆星核 · '+bank.balance+'</b></div>'+
      choices.map(([key,title,cost,available])=>'<div class="row"><strong>'+title+'</strong><button type="button" data-perk="'+key+'" '+(!available||bank.balance<(key==='rare'?3:2)?'disabled':'')+'>'+(available?cost:'已解鎖')+'</button></div>').join(''):'';
    openDialog('new','<form id="new-form"><h2>創造一顆新星球</h2><p>開始創世時會隨機抽取一款星球蛋。</p>'+
      '<label for="world-name">星球名稱</label><input type="text" id="world-name" placeholder="例如：棉花星" maxlength="24" required value="'+escape(name)+'">'+
      coreMarkup+'<div class="dialog-actions">'+cancel+'<button class="primary" type="submit">開始創世</button></div></form>');
    $('world-name').focus();
  }
  function slotDialog(message=''){
    const slots=Object.entries(read(SLOT_KEY,{})).filter(([,s])=>s?.data).sort((a,b)=>b[1].updated-a[1].updated);
    const buttons=slots.map(([id,s])=>{
      const era=W.ERAS[Math.min(7,s.data.era||0)];
      const mark=s.data.result==='loss'||s.data.lost?' · 已化為星塵':s.data.result==='win'||s.data.won?' · 已通關':'';
      return '<div class="slot-row"><button class="slot" data-slot="'+escape(id)+'"><span><b>'+escape(s.name)+'</b><small>'+era+mark+' · '+
        timeText(s.data.realTime??s.data.elapsed??0)+'</small></span><span aria-hidden="true">◌</span></button>'+
        '<button class="slot-delete" data-delete-slot="'+escape(id)+'" aria-label="刪除存檔 '+escape(s.name)+'">刪除</button></div>';
    }).join('');
    openDialog('continue','<h2>繼續遊戲</h2>'+(message?'<p role="status">'+escape(message)+'</p>':'')+
      (buttons?'<div class="slot-list">'+buttons+'</div>':'<p>目前還沒有星球存檔。</p>')+'<div class="dialog-actions">'+cancel+'</div>');
    $('dialog-content').querySelector('.slot, [data-action="close"]')?.focus();
  }
  function confirmDelete(id){
    const slot=read(SLOT_KEY,{})[id];
    if(!slot)return slotDialog('這筆存檔已經不存在。');
    openDialog('delete','<h2>刪除星球存檔</h2><p>確定永久刪除「'+escape(slot.name)+'」的遊玩紀錄？刪除後無法復原。</p>'+
      '<div class="dialog-actions"><button type="button" data-action="continue" autofocus>取消</button>'+
      '<button type="button" class="danger" data-confirm-delete="'+escape(id)+'">永久刪除</button></div>');
    $('dialog-content').querySelector('[data-action="continue"]').focus();
  }
  function deleteSlot(id){
    const db=read(SLOT_KEY,{});
    if(!Object.hasOwn(db,id))return slotDialog('這筆存檔已經不存在。');
    const name=db[id].name;
    delete db[id];
    const stored=write(SLOT_KEY,db);
    const stillSaved=!stored&&Object.hasOwn(read(SLOT_KEY,{}),id);
    slotDialog(stillSaved?'瀏覽器無法更新存檔，請再試一次。':'已刪除「'+name+'」的存檔。');
  }
  function settingsDialog(){
    openDialog('settings','<h2>遊戲設定</h2>'+
      '<label class="setting-label" for="music">遊戲聲音 <output id="music-out">'+settings.music+'%</output></label><input id="music" type="range" min="0" max="100" value="'+settings.music+'">'+
      '<label class="setting-label" for="effects">操作音效 <output id="effects-out">'+settings.effects+'%</output></label><input id="effects" type="range" min="0" max="100" value="'+settings.effects+'">'+
      '<div class="setting-label">遊戲畫面</div><div class="theme-buttons">'+['light','dark'].map(value=>'<button data-theme-choice="'+value+'" aria-pressed="'+(value===settings.theme)+'">'+(value==='light'?'☀ 亮色':'☾ 暗色')+'</button>').join('')+
      '</div><label class="setting-label performance-setting" for="performance-mode"><span>效能模式</span>'+
      '<input type="checkbox" id="performance-mode" aria-describedby="performance-help" '+(settings.performanceMode?'checked':'')+'></label>'+
      '<p class="performance-help" id="performance-help">拖曳星球時簡化畫面，放手後恢復清晰。</p>'+
      '<div class="dialog-actions"><button class="primary" data-action="close">完成</button></div>');
  }
  function buyPerk(key){
    const bank=perks(),cost=key==='rare'?3:2;
    if(bank.balance<cost||key==='yield'&&bank.yield>=5||key!=='yield'&&bank[key])return;
    bank.balance-=cost;
    bank[key]=key==='yield'?bank.yield+1:true;
    write(CORE_KEY,bank);newDialog($('world-name').value);
  }
  function award(){
    const bank=perks();
    const existing=bank.awards[slotId];
    if(existing)return existing;
    const count=Math.max(1,1+state.era+Math.floor((state.species.length+state.quests.length)/2));
    bank.balance+=count;bank.awards[slotId]=count;write(CORE_KEY,bank);
    return count;
  }
  function ending(){
    globe.cancelFocus();
    if(factoryDialog.open)factoryDialog.close();
    if(overviewDialog.open)overviewDialog.close();
    if(shopDialog.open)shopDialog.close();
    if(bookDialog.open)bookDialog.close();
    if(questDialog.open)questDialog.close();
    if(animalDialog.open)animalDialog.close();
    const win=state.result==='win';
    const title=win?(state.lowest>=90?'完美生態守護者':state.lowest<35?'極限救火隊造物主':'工業狂人轉型大師'):'星球化作了星塵';
    const detail=win?'潔淨能源、生態覆蓋與零廢棄循環均已達標。':'本次文明留下 '+award()+' 枚永恆星核，可用於下一局的永久加成。';
    const stats=[['遊玩時間',timeText(state.realTime)],['最低生命力',Math.ceil(state.lowest)+'%'],['發現物種',state.species.length+' 種'],['地形相鄰組合',W.COMBOS.filter(({key})=>state.discoveries.includes(key)).length+' 種']];
    openDialog('ending','<div class="ending-mark">✧</div><h2>'+title+'</h2><p>'+detail+'</p><div class="ending-stats">'+
      stats.map(([label,value])=>'<div><small>'+label+'</small><b>'+value+'</b></div>').join('')+
      '</div><div class="dialog-actions"><button data-action="close">查看星球</button>'+
      (win?'<button class="primary" data-action="home">返回主畫面</button>':'<button class="primary" data-action="rebirth">星塵輪迴</button>')+'</div>');
  }
  function shutDialog(){dialog.close();mode='';last=performance.now();}

  function announceQuests(messages=[]){
    const incoming=W.postQuests(state);
    if(incoming.length){
      chime('quest');
      messages.push(incoming.length===1?'新委託 · '+W.QUESTS[incoming[0]].title:'居民提出 '+incoming.length+' 項新委託。');
    }
    if(messages.length)notify(messages.join(' '));
    return incoming.length>0;
  }
  function objective(m,progress){
    if(state.result)return state.result==='win'?'綠色都市已完成':'星球已化為星塵';
    if(progress.ready)return '已達成晉升條件，可繼續經營當期星球。';
    if(!state.planet)return '點擊星球蛋，孵化你的第一顆星球。';
    if(!state.ocean)return '使用海洋水壺，為星球注入第一片海。';
    if(state.era===0)return '放置陸地 '+Math.min(3,m.land)+'/3 格，呼喚幽靈旅人。';
    if(!state.population)return '向幽靈旅人購買人類蛋，放置在陸地上。';
    if(state.era<2)return '迎接 5 位居民並累積研發，進入舊石器時代。';
    if(state.era<5)return '照料居民、擴建聚落，為工業時代做準備。';
    if(state.era<7)return '點擊工廠查看排放、海洋影響與轉型方案。';
    return '完成綠色都市的各項目標，讓積碳歸零。';
  }
  function metric(label,value,bar=null,hot=false){
    return '<div class="metric"><small>'+label+'</small><b>'+value+'</b>'+
      (bar===null?'':'<div class="bar '+(hot?'hot':'')+'"><i style="width:'+W.clamp(bar,0,100)+'%"></i></div>')+'</div>';
  }
  function progressBar(label,value){
    return '<div class="bar" role="progressbar" aria-label="'+label+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+value+
      '"><i style="width:'+value+'%"></i></div>';
  }
  function goalList(goals){
    if(!goals.length)return '';
    return '<ul class="goal-list">'+goals.map(({label,done,detail})=>
      '<li class="goal '+(done?'done':'')+'"><span class="goal-mark" role="img" aria-label="'+(done?'已完成':'待完成')+'">'+(done?'✓':'○')+
      '</span><b>'+label+'</b>'+(detail?'<span class="goal-detail">'+detail+'</span>':'')+'</li>').join('')+'</ul>';
  }
  function renderEra(m,research){
    let detail='迎接第一批居民後開始研發。';
    if(research.nextEra===null)detail='已完成所有文明時代的研發。';
    else if(research.ready)detail='已準備好進入'+W.ERAS[research.nextEra]+'。點擊「繼續前進」即可晉升。';
    else if(state.era===0)detail='完成創世準備後，即可進入生命萌芽。';
    else if(state.population>0){
      detail='下一時代 · '+W.ERAS[research.nextEra];
      if(research.peopleNeeded)detail+=' · 晉升還需要 '+research.peopleNeeded+' 位居民';
    }
    const factoryTotal=state.result==='win'?m.commissioned:W.FACTORY_COUNT;
    const factoryProgress=factoryTotal?' · 已轉型 '+m.convertedFactories+' / '+factoryTotal+' 座工廠':'';
    const cities=[
      ['完成潔淨能源轉型',m.clean+' / 2 座潔淨設施'+factoryProgress],
      ['達成生態覆蓋',m.forest+' / 6 格森林 · '+m.ocean+' / 10 格水域 · 海洋健康 '+Math.floor(m.oceanHealth)+' / 78%'],
      ['完成委託「塑膠危機」',''],
      ['達到零積碳與零淨排放','積碳 '+state.carbon.toFixed(1)+' · 淨碳排 '+m.net.toFixed(1)]
    ];
    const cityPlan=state.era>=6?'<section class="city-plan" aria-labelledby="city-plan-title"><div class="era-heading"><h3 id="city-plan-title">綠色都市計畫</h3><strong>'+
      m.progress+'%</strong></div>'+progressBar('綠色都市計畫',m.progress)+
      goalList(cities.map(([label,detail],i)=>({label,detail,done:m.goals[i]})))+'</section>':'';
    const technology=state.era>=2?'<ul class="technology" aria-label="當代技術">'+
      ['hut','farm','axe'].map((id,i)=>'<li>'+['住宅','農耕','工具'][i]+' <b>'+W.itemView(state,id)[0]+'</b></li>').join('')+'</ul>':'';
    const population=Math.floor(state.population),target=W.populationGoal(state);
    const remaining=Math.max(0,target-population);
    const goals=W.eraGoals(state,m,research);
    if(target)goals.unshift({label:'人口數',done:!remaining,detail:population+' / '+target+' 位'+
      (remaining?' · 還差 '+remaining+' 位居民':'')});
    const buildings=W.buildingGoals(state,m);
    const construction=buildings.length?'<section class="construction-goals" aria-labelledby="construction-goal-title">'+
      '<h3 id="construction-goal-title">建物目標</h3>'+goalList(buildings)+'</section>':'';
    const markup='<div class="era-heading"><h2 id="era-goal-title">當期目標</h2><span>'+W.ERAS[state.era]+'</span></div>'+
      '<div class="research"><div class="era-heading"><h3>人類研發進度</h3><strong>'+research.percent+'%</strong></div>'+
      progressBar('人類研發進度',research.percent)+'<p>'+detail+'</p></div>'+technology+
      goalList(goals)+construction+cityPlan+
      (state.result?'<button class="ending-link" data-action="ending">查看結算</button>':'');
    if(markup===eraMarkup)return;
    $('era-panel').innerHTML=markup;eraMarkup=markup;
  }
  function render(){
    if(!state)return;
    const m=W.model(state), stats=$('metrics');
    const progress=W.research(state,m);
    $('advance-era').hidden=!progress.ready;
    if(progress.ready)$('advance-era-name').textContent=W.ERAS[progress.nextEra];
    $('era').textContent=W.ERAS[state.era];
    $('objective').textContent=objective(m,progress);
    $('viewport').style.setProperty('--heat',String(Math.min(1,state.carbon/100)));
    $('speed').textContent=state.speed+'×';$('speed').title='切換遊戲倍速';
    $('factory-overview').hidden=state.era<5;
    $('orbit-tools').hidden=state.era===0;
    const goods=W.products(state);
    if(shopDialog.open)renderShop(m,goods);
    $('new-stock').hidden=goods.length<=state.market.seenProducts&&state.market.revision===state.market.seenRevision;
    const pending=W.QUESTS.filter((quest,i)=>state.era>=quest.era&&!state.quests.includes(i)).length;
    $('quest-count').hidden=!pending;
    $('quest-count').textContent=pending;
    $('cloud').hidden=!state.ocean;
    $('cloud').disabled=state.effects.cloud>0||Boolean(state.result);
    $('cloud').title='星光雨 · 可獲得 '+W.cloudReward(state)+' 星塵';
    const active=state.active.startsWith('land:')?W.LAND[state.active.slice(5)]?.[0]:W.itemView(state,state.active)?.[0];
    const moveDeadline=state.relocations[state.active];
    const hint=moveDeadline?' · '+Math.max(0,Math.ceil(moveDeadline-state.elapsed))+' 秒內重新放置':
      state.active==='shovel'?' · 點擊建物收回':W.isAnimalEgg(state.active)?' · 指向地貌預覽':' · 拖曳旋轉';
    $('tile-help').textContent=(active?'已選「'+active+'」':'互動模式')+hint;
    $('clock').textContent=timeText(state.realTime);
    $('save-status').textContent=Account.active?Account.label:savedLabel;
    stats.innerHTML=metric('✦ 星塵',Math.floor(state.stars).toLocaleString('zh-TW'))+
      metric('生命力',Math.ceil(state.health)+'%',state.health,state.health<40)+
      metric('升溫','+'+m.temperature.toFixed(1)+'°C',m.temperature*12,true)+
      metric('積碳',state.carbon.toFixed(1),state.carbon/1.5,true)+
      metric('海洋健康度',state.ocean?Math.floor(m.oceanHealth)+'%':'—',state.ocean?m.oceanHealth:null,m.oceanHealth<64)+
      metric('居民',Math.floor(state.population)+' 位');
    $('food-panel').innerHTML='<dl><div><dt>糧食庫存</dt><dd>'+state.foodStock.toFixed(1)+' 份</dd></div>'+
      '<div><dt>產出 / 遊戲分鐘</dt><dd>'+m.foodSupply.toFixed(1)+'</dd></div>'+
      '<div><dt>需求 / 遊戲分鐘</dt><dd>'+m.foodDemand.toFixed(1)+'</dd></div></dl>'+
      (m.foodDeficit?'<p>'+(state.foodStock>0?'產出低於需求，居民正消耗庫存。':'糧食短缺，人口成長受限，研究也會放緩。')+'</p>':
        state.population>0?'<small>目前產出可供養 '+Math.floor(m.foodSupported)+' 位居民。</small>':'');
    renderEra(m,progress);
    if(bookDialog.open)renderBook(m);
    if(questDialog.open)renderQuests(m);
    if(factoryDialog.open)renderFactory();
    if(overviewDialog.open)renderOverview();
    renderHabitat();
    renderPanel(m);
  }
  function renderFactory(){
    const info=W.factoryInfo(state,factoryTile);
    if(!info){factoryDialog.close();return;}
    const [name,icon]=W.OBJECTS[info.type], [upgraded,upgradeIcon]=W.OBJECTS[info.upgrade];
    const count=state.stock.blueprint||0;
    $('factory-icon').textContent=icon;
    $('factory-kind').textContent=name+' · '+(info.operating?'運作中':'暫時淹水');
    $('factory-emissions').textContent=info.emissions.toFixed(2);
    $('factory-carbon-note').textContent=info.operating?'未扣碳匯時，每遊戲分鐘約增加 '+info.minuteCarbon.toFixed(2)+' 積碳、升溫 '+info.minuteWarming.toFixed(2)+'°C。':'目前暫停排放 · 正常運作時 '+info.ratedEmissions.toFixed(2);
    $('factory-ocean').textContent=info.oceanPenalty?'−'+info.oceanPenalty.toFixed(1)+' 個百分點':'0 個百分點';
    $('factory-ocean-note').textContent=info.shorePollution?'其中 '+info.shorePollution.toFixed(1)+' 個百分點來自鄰水污染。':info.operating?'排放累積成的積碳會進一步影響海洋。':'工廠淹水時會暫停造成直接污染。';
    $('factory-upgrade').textContent=upgradeIcon+' '+upgraded;
    $('factory-upgrade-note').textContent='停掉這座工廠的排放與直接海洋污染，並使現有積碳最多減少 '+info.upgradeCarbon+'。';
    $('factory-blueprints').textContent='道具欄：'+count+' 張綠能藍圖';
    $('apply-factory-blueprint').disabled=!count||Boolean(state.result);
  }
  function showFactory(i,fromOverview=false){
    resetQuiz();
    factoryTile=i;
    $('back-overview').hidden=!fromOverview;
    chime();factoryDialog.showModal();renderFactory();
  }
  function resetQuiz(){
    if(factoryQuiz&&state)W.cancelFactoryQuiz(state);
    factoryQuiz=null;quizForm.hidden=true;
    $('apply-factory-blueprint').hidden=false;
    $('quiz-result').hidden=true;
  }
  function startFactoryQuiz(){
    if(!factoryDialog.open||factoryQuiz)return;
    const quiz=W.beginFactoryQuiz(state,factoryTile);
    if(!quiz)return;
    factoryQuiz=quiz;
    $('apply-factory-blueprint').hidden=true;
    $('quiz-questions').innerHTML=quiz.questions.map(({prompt,options},i)=>{
      const fields=options.map(option=>'<label><input name="q'+i+'" type="radio" value="'+escape(option)+'">'+
        escape(option)+'</label>').join('');
      return '<fieldset class="quiz-question"><legend>'+escape(prompt)+'</legend>'+
        fields+'<small class="quiz-feedback" hidden></small></fieldset>';
    }).join('');
    $('quiz-title').textContent='轉型問答 · '+quiz.questions.length+' 題單選';
    quizForm.hidden=false;
    $('quiz-title').focus();
    save();
  }
  function submitFactoryQuiz(event){
    event.preventDefault();
    if(!factoryDialog.open||!factoryQuiz)return;
    const form=new FormData(quizForm);
    const answers=factoryQuiz.questions.map((_,i)=>form.get('q'+i));
    const checked=W.checkFactoryQuiz(factoryQuiz,answers);
    if(!checked.every(Boolean)){
      const fields=quizForm.querySelectorAll('.quiz-question');
      checked.forEach((correct,i)=>{
        fields[i].toggleAttribute('data-incorrect',!correct);
        const feedback=fields[i].querySelector('.quiz-feedback');
        feedback.textContent='這題還需要再想一下。';feedback.hidden=correct;
      });
      $('quiz-result').textContent='已答對 '+checked.filter(Boolean).length+' / '+checked.length+' 題。可以修正後再送出。';
      $('quiz-result').hidden=false;
      return;
    }
    const [message,changed]=W.convertFactory(state,factoryTile,factoryQuiz,answers);
    if(!changed){
      $('quiz-result').textContent=message;$('quiz-result').hidden=false;return;
    }
    resetQuiz();factoryDialog.close();notify(message);chime('place');save();render();
  }
  function renderOverview(){
    const factories=W.factoryOverview(state,factorySort);
    $('overview-count').textContent=factories.length+' 座待轉型工廠 · 影響由大到小';
    const markup=factories.length?'<ul class="overview-list">'+factories.map(({i,type,operating,emissions,oceanPenalty})=>{
      const [name,icon]=W.OBJECTS[type];
      return '<li><button type="button" class="overview-row" data-factory-tile="'+i+'">'+
        '<span><strong>'+icon+' '+name+'</strong><small>'+(operating?'運作中':'暫時淹水')+'</small></span>'+
        '<span class="overview-value"><strong>'+emissions.toFixed(2)+'</strong><small>碳排量</small></span>'+
        '<span class="overview-value"><strong>'+(oceanPenalty?'−':'')+oceanPenalty.toFixed(1)+'</strong><small>海洋百分點</small></span></button></li>';
    }).join('')+'</ul>':'<p>球面上目前沒有待轉型的工廠。</p>';
    if(markup===overviewMarkup)return;
    const selected=document.activeElement?.dataset.factoryTile;
    $('overview-items').innerHTML=markup;overviewMarkup=markup;
    if(selected!==undefined)$('overview-items').querySelector('[data-factory-tile="'+selected+'"]')?.focus({preventScroll:true});
  }
  function showOverview(){
    if(!state||overviewDialog.open)return;
    overviewMarkup='';renderOverview();overviewDialog.showModal();
  }
  async function locateFactory(i){
    if(!overviewDialog.open||!W.factoryInfo(state,i))return;
    const world=state;
    overviewDialog.close();
    spin=false;globe.spin(false);$('spin').setAttribute('aria-pressed','false');
    const focused=await globe.focusTile(i);
    if(focused&&state===world&&W.factoryInfo(state,i)&&
       ![dialog,shopDialog,bookDialog,questDialog,factoryDialog,overviewDialog,animalDialog].some(pane=>pane.open))showFactory(i,true);
  }
  function tool(key,title,glyph,count){
    const active=state.active===key;
    return '<button class="tool" data-tool="'+key+'" aria-pressed="'+active+'"><span class="glyph">'+glyph+'</span>'+title+
      (count==null?'':'<span class="amount">'+count+'</span>')+'</button>';
  }
  function bag(m){
    const list=Object.keys(W.ITEMS).filter(key=>['egg','water'].includes(key)?Boolean(state.stock[key]):state.stock[key]>0);
    const stock=list.map(key=>{
      if(!Object.hasOwn(W.CONSUMABLES,key))return tool(key,...W.itemView(state,key),key==='shovel'?'∞':state.stock[key]);
      const [name,glyph]=W.itemView(state,key);
      return '<button class="tool" data-use="'+key+'" aria-label="使用'+name+'" title="立即使用'+name+'"><span class="glyph">'+glyph+'</span>'+name+'<span class="amount">'+state.stock[key]+'</span></button>';
    }).join('');
    const terrains=Object.keys(W.LAND).filter(key=>W.terrainUnlocked(state,key));
    const instruction=list.some(key=>Object.hasOwn(W.CONSUMABLES,key))?'點擊消耗道具會立即使用。其他道具選好後放到球面。':'選好道具後點擊球面。想摸摸動物或鼓勵居民時，切換到觀察。';
    const shovelHelp=state.stock.shovel?'<p>除錯鏟可重複使用。收回營運中的工廠後，請在 30 遊戲秒內重新放置。</p>':'';
    const toolHelp=W.isAnimalEgg(state.active)?'指向地貌預覽物種進度，點擊孵化。觸控時先點一次預覽，再點同一格孵化。':instruction;
    return '<h2>我的道具</h2><p>'+toolHelp+'</p><div class="tool-grid">'+stock+
      tool('inspect','觀察','✧',null)+'</div><div class="subhead"><b>地形拼圖</b><small>不限次數</small></div><div class="tool-grid">'+
      terrains.map(key=>{const [name,glyph]=W.LAND[key];return tool('land:'+key,name,glyph,null);}).join('')+
      '</div>'+shovelHelp+'<p>森林＋河流 '+m.riverForest+' 組 · 農田＋水源 '+m.wetFarms+' 組</p><p>從委託獎勵或幽靈商店解鎖更多地貌。</p>';
  }
  function showShop(){
    if(!state?.era||shopDialog.open)return;
    shopMarkup='';$('shop-result').textContent='';
    shopDialog.showModal();render();save();
  }
  function renderShop(m,goods){
    const market=state.market;
    const delivery=market.revision!==market.seenRevision;
    if(delivery&&market.seenRevision)$('shop-result').textContent='新一批道具已進貨。';
    market.seenRevision=market.revision;market.seenProducts=goods.length;
    const quote=state.carbon>52?'天空顏色變了。居民的環境委託也許能幫你降溫。':
      state.era>=7?'能源轉型的道具已經到了。越稀有的道具，每批能帶來的就越少。':
      state.era>=5?'工廠開工了。等文明再往前，我會帶來更強的環保道具。':
      m.forest>=5?'你聽，森林每隔一會兒就飄出星塵。':
      '我是咕嚕。帶來了一些會讓生命發芽的小東西！';
    $('shop-quote').textContent='「'+quote+'」';
    $('shop-stars').textContent='✦ '+Math.floor(state.stars).toLocaleString('zh-TW')+' 星塵';
    const seconds=Math.max(0,Math.ceil(market.nextDelivery-state.realTime));
    $('shop-countdown').textContent=state.result?'旅程已結束':'下次進貨 '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
    const markup=goods.map(([key,{price,limit,detail}])=>{
      const [name,icon]=W.itemView(state,key);
      const left=W.stockLeft(state,key);
      const description=key==='axe'?detail+'（研發 +'+W.development(state.era).research+'）':detail;
      const unlocked=key.startsWith('terrain:')&&W.terrainUnlocked(state,key.slice(8));
      if(unlocked)return '<div class="row"><div><strong>'+icon+' '+name+'</strong><small>'+detail+'</small></div><span class="stock">已解鎖</span></div>';
      if(key==='shovel'&&state.stock.shovel)return '<div class="row"><div><strong>'+icon+' '+name+'</strong><small>'+detail+'</small></div><span class="stock">已擁有</span></div>';
      return '<div class="row"><div><strong>'+icon+' '+name+'</strong><small>'+description+'</small>'+
        '<span class="stock '+(!left?'sold-out':'')+'">'+(left?'庫存 '+left+' / '+limit:'已售完 · 庫存 0 / '+limit)+'</span></div>'+
        '<button data-buy="'+key+'" aria-label="購買'+name+'" '+(!left||state.stars<price||state.result?'disabled':'')+'>✦ '+price+'</button></div>';
    }).join('');
    if(markup===shopMarkup)return;
    const key=document.activeElement?.dataset.buy;
    $('shop-items').innerHTML=markup;shopMarkup=markup;
    if(key){
      const next=$('shop-items').querySelector('[data-buy="'+key+'"]');
      if(next?.disabled)$('close-shop').focus({preventScroll:true});
      else next?.focus({preventScroll:true});
    }
  }
  function renderQuests(m){
    const entries=W.QUESTS.map((q,i)=>({q,i})).filter(({q})=>state.era>=q.era)
      .map(({q,i})=>({q,i,claimed:state.quests.includes(i),ready:W.questReady(state,i,m)}))
      .sort((a,b)=>Number(a.claimed)-Number(b.claimed)||Number(b.ready)-Number(a.ready)||a.q.era-b.q.era);
    const visible=entries.filter(({claimed,ready})=>questFilter==='all'||(questFilter==='complete')===(claimed||ready));
    const empty=state.era<2?'居民會在舊石器時代開始提出委託。':
      questFilter==='complete'?'目前還沒有已完成的委託。':'目前沒有未完成的委託。';
    const markup=visible.length?'<ul class="quest-list">'+visible.map(({q,i,claimed,ready})=>{
      const items=Object.entries(q.items).map(([key,count])=>'<span>'+W.itemView(state,key)[0]+
        (key.startsWith('terrain:')?' · 永久解鎖':' ×'+count)+'</span>').join('');
      const action=ready&&!claimed&&!state.result?'<button data-quest="'+i+'" aria-label="領取'+q.title+'獎勵">領取</button>':
        '<span class="quest-state '+(claimed||ready?'complete':'')+'">'+(claimed?'已領取':ready?'已達成':'進行中')+'</span>';
      const duration=claimed?'':'<small class="quest-duration">條件連續達標 '+Math.floor(state.questTime[i]||0)+' / '+q.hold+' 遊戲秒</small>';
      return '<li class="quest-row"><div><small class="quest-era">'+W.ERAS[q.era]+'</small><h3>'+q.title+'</h3><p>'+q.detail+
        '</p>'+duration+'<div class="quest-rewards"><span>✦ '+q.reward+'</span>'+items+'</div></div>'+action+'</li>';
    }).join('')+'</ul>':'<p>'+empty+'</p>';
    if(markup===questMarkup)return;
    const selected=document.activeElement?.dataset.quest;
    $('quest-content').innerHTML=markup;questMarkup=markup;
    if(selected!==undefined){
      const button=$('quest-content').querySelector('[data-quest="'+selected+'"]');
      (button||document.querySelector('[data-quest-filter="'+questFilter+'"]'))?.focus({preventScroll:true});
    }
  }
  function setQuestFilter(value){
    questFilter=value;
    document.querySelectorAll('[data-quest-filter]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.questFilter===value)));
    $('quest-content').scrollTop=0;renderQuests(W.model(state));
  }
  function showQuests(){
    if(!state?.era||questDialog.open)return;
    questMarkup='';$('quest-summary').textContent='';$('quest-world').textContent=state.name;
    setQuestFilter('all');questDialog.showModal();
  }
  function catalog(entries,extraClass=''){
    return '<div class="catalog '+extraClass+'">'+entries.map(({name,icon,found,status,current,description})=>
      '<article class="catalog-entry'+(found?'':' locked')+(current?' current':'')+'"><span class="catalog-icon" aria-hidden="true">'+
      icon+'</span>'+(name?'<b>'+name+'</b>':'')+(description?'<p class="catalog-description">'+description+'</p>':'')+
      '<small>'+status+'</small></article>').join('')+'</div>';
  }
  function journalSpecies(){
    const discovered=new Set(state.species);
    const groups=Object.entries(W.SPECIES_HABITATS).map(([land,ids])=>{
      const [habitat,glyph]=W.LAND[land];
      const entries=ids.map(i=>{
        const {name,icon,description}=W.speciesInfo(i),found=discovered.has(i);
        return {name:found?name:'未知物種',icon:found?icon:'?',found,status:found?'已孵化':'待孵化',
          description:found?description:''};
      });
      const count=entries.filter(entry=>entry.found).length;
      return '<section class="journal-group"><h3>'+glyph+' '+habitat+' <small>'+count+' / '+ids.length+'</small></h3>'+catalog(entries)+'</section>';
    }).join('');
    return '<p class="habitat-summary">已孵化 '+discovered.size+' / '+W.SPECIES.length+' 種 · 岩地無法孵化</p>'+groups;
  }
  function journalTerrain(){
    const foundLands=new Set(state.tiles.map(tile=>tile.land));
    const lands=Object.entries(W.LAND).map(([key,[name,icon]])=>{
      const found=foundLands.has(key)||state.discoveries.includes('land:'+key)||key==='ocean'&&state.ocean;
      const unlocked=W.terrainUnlocked(state,key);
      return {name,icon,found,status:found?'已記錄':unlocked?'可放置':W.SPECIAL_LANDS.includes(key)?'可由委託或商店解鎖':'待探索',
        description:W.JOURNAL_NOTES.land[key]};
    });
    const combos=W.COMBOS.map(({name,icon,key,detail})=>{
      const found=state.discoveries.includes(key);
      return {name:found?name:'',icon:found?icon:'?',found,status:found?'已發現':'尚未發現',description:found?detail:''};
    });
    return '<section class="journal-group"><h3>地貌 <small>已記錄 '+lands.filter(entry=>entry.found).length+' / '+lands.length+'</small></h3>'+catalog(lands)+'</section>'+
      '<section class="journal-group"><h3>相鄰組合 <small>已發現 '+combos.filter(entry=>entry.found).length+' / '+combos.length+'</small></h3>'+catalog(combos,'combos')+'</section>';
  }
  function journalEras(){
    const entries=W.ERAS.map((name,i)=>{
      const found=i<=state.era;
      return {name:found?name:'',icon:found?['🥚','🌱','🪓','⚒','🏰','🏭','🏙','🌿'][i]:'?',
        found,current:i===state.era,status:i===state.era?'目前時代':found?'已抵達':'尚未抵達',description:found?W.JOURNAL_NOTES.eras[i]:''};
    });
    return '<section class="journal-group"><h3>文明時代 <small>已抵達 '+(state.era+1)+' / '+entries.length+'</small></h3>'+catalog(entries)+'</section>';
  }
  function renderBook(m){
    const markup={species:journalSpecies,terrain:journalTerrain,eras:journalEras}[bookTab]();
    if(markup!==bookMarkup){$('book-content').innerHTML=markup;bookMarkup=markup;}
    $('book-summary').innerHTML='<span>生態星塵 '+m.income.toFixed(2)+' / 秒</span><span>淨碳排 '+m.net.toFixed(1)+'</span><span>海岸淹水 '+m.flooded+' 格</span>';
  }
  function switchBookTab(id){
    bookTab=id;
    document.querySelectorAll('[data-book-tab]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.bookTab===bookTab)));
    $('book-content').scrollTop=0;renderBook(W.model(state));
  }
  function showBook(){
    if(!state?.era||bookDialog.open)return;
    bookMarkup='';
    $('book-world').textContent=state.name;
    switchBookTab('species');bookDialog.showModal();
  }
  function renderPanel(m){
    const markup=bag(m);
    if(markup!==panelMarkup){
      const content=$('panel-content');
      const focus=document.activeElement;
      const focusData=content.contains(focus)?Object.entries(focus.dataset)[0]:null;
      content.innerHTML=markup;panelMarkup=markup;
      if(focusData){const [key,value]=focusData;content.querySelector('[data-'+key+'="'+CSS.escape(value)+'"]')?.focus({preventScroll:true});}
    }
  }
  const actions={new:()=>newDialog(),continue:slotDialog,settings:settingsDialog,close:shutDialog,home:leave,ending,
    rebirth:()=>newDialog((state.name+'・星塵').slice(0,24))};
  document.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button||button.disabled)return;
    chime();
    const data=button.dataset;
    if(data.action)actions[data.action]?.();
    if(data.slot){
      const slot=read(SLOT_KEY,{})[data.slot];
      if(slot)enter(data.slot,slot.data,slot.name);
    }
    if(data.deleteSlot&&mode==='continue')confirmDelete(data.deleteSlot);
    if(data.confirmDelete&&mode==='delete')deleteSlot(data.confirmDelete);
    if(data.perk)buyPerk(data.perk);
    if(data.themeChoice){
      settings.theme=data.themeChoice;document.documentElement.dataset.theme=settings.theme;
      write(SETTINGS_KEY,settings);
      document.querySelectorAll('[data-theme-choice]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.themeChoice===settings.theme)));
    }
    if(!state)return;
    if(data.factorySort&&overviewDialog.open){
      factorySort=data.factorySort;
      document.querySelectorAll('[data-factory-sort]').forEach(control=>control.setAttribute('aria-pressed',String(control.dataset.factorySort===factorySort)));
      renderOverview();
    }
    if(data.factoryTile!==undefined)locateFactory(Number(data.factoryTile));
    if(data.bookTab&&bookDialog.open)switchBookTab(data.bookTab);
    if(data.questFilter&&questDialog.open)setQuestFilter(data.questFilter);
    if(data.tool){
      touchHabitatTile=-1;state.active=data.tool;render();save();
      if(matchMedia('(max-width:780px)').matches)$('viewport').scrollIntoView({block:'start',behavior:'smooth'});
    }
    if(data.use&&W.useItem(state,data.use)){
      notify('已使用'+W.itemView(state,data.use)[0]+'。');render();save();
    }
    if(shopDialog.open&&shopDialog.contains(button)&&data.buy){
      const error=W.shop(state,data.buy);
      if(error)$('shop-result').textContent=error;
      else{
        const name=W.itemView(state,data.buy)[0];
        $('shop-result').textContent=data.buy.startsWith('terrain:')?'已永久解鎖'+name+'。':
          Object.hasOwn(W.CONSUMABLES,data.buy)?name+'已生效。':'已將'+name+'放入道具欄。';
        render();save();
      }
    }
    if(questDialog.open&&questDialog.contains(button)&&data.quest!==undefined&&W.claim(state,Number(data.quest))){
      const quest=W.QUESTS[data.quest];
      const items=Object.entries(quest.items).map(([key,count])=>W.itemView(state,key)[0]+(key.startsWith('terrain:')?'已解鎖':' ×'+count));
      $('quest-summary').textContent='已領取 ✦ '+quest.reward+' · '+items.join('、');
      chime('era');render();save();
    }
  });
  document.addEventListener('submit',event=>{
    if(event.target.id!=='new-form')return;
    event.preventDefault();
    const input=$('world-name'),name=input.value.trim();
    if(!name){input.setCustomValidity('請輸入星球名稱');input.reportValidity();return;}
    const {yield:boost,grove,rare}=perks();
    enter(newId(),W.fresh(name,{yield:boost,grove,rare},W.drawPlanetEgg()),name,true);
  });
  document.addEventListener('input',event=>{
    const id=event.target.id;
    if(id==='world-name')event.target.setCustomValidity('');
    if(id!=='music'&&id!=='effects')return;
    settings[id]=Number(event.target.value);
    $(id+'-out').textContent=settings[id]+'%';
    initAudio();volumes();write(SETTINGS_KEY,settings);
  });
  document.addEventListener('change',event=>{
    if(event.target.id==='effects')chime('place');
    if(event.target.id==='performance-mode'){
      settings.performanceMode=event.target.checked;
      write(SETTINGS_KEY,settings);
    }
  });
  dialog.addEventListener('close',()=>{mode='';last=performance.now();});
  dialog.addEventListener('cancel',event=>{
    if(mode==='delete'){event.preventDefault();slotDialog();}
  });
  $('home-button').addEventListener('click',leave);
  $('advance-era').addEventListener('click',()=>{
    if(!state||!W.advanceEra(state))return;
    const message=state.era===1?'幽靈旅人咕嚕來了！點擊球旁的咕嚕可以交易。':'文明進入'+W.ERAS[state.era]+'！';
    if(!announceQuests([message]))chime('era');
    save();render();
  });
  $('save').addEventListener('click',()=>save(true));
  $('speed').addEventListener('click',()=>{state.speed=state.speed%3+1;render();save();});
  $('spin').addEventListener('click',()=>{
    spin=!spin;touchHabitatTile=-1;globe.spin(spin);$('spin').setAttribute('aria-pressed',String(spin));renderHabitat();
  });
  $('ghost').addEventListener('click',showShop);
  $('close-shop').addEventListener('click',()=>shopDialog.close());
  $('book').addEventListener('click',showBook);
  $('close-book').addEventListener('click',()=>bookDialog.close());
  $('close-animal').addEventListener('click',()=>animalDialog.close());
  $('quests').addEventListener('click',showQuests);
  $('close-quests').addEventListener('click',()=>questDialog.close());
  $('close-factory').addEventListener('click',()=>factoryDialog.close());
  $('factory-overview').addEventListener('click',showOverview);
  $('close-overview').addEventListener('click',()=>overviewDialog.close());
  $('back-overview').addEventListener('click',()=>{factoryDialog.close();showOverview();});
  $('apply-factory-blueprint').addEventListener('click',startFactoryQuiz);
  $('cancel-factory-quiz').addEventListener('click',()=>{resetQuiz();$('apply-factory-blueprint').focus();});
  factoryDialog.addEventListener('close',resetQuiz);
  quizForm.addEventListener('submit',submitFactoryQuiz);
  $('cloud').addEventListener('click',()=>{
    const reward=W.cloud(state);
    if(reward){notify('星光雨落下。✦ +'+reward);chime('place');render();save();}
  });
  window.addEventListener('pagehide',()=>{save();if(Account.active)Account.flush(true);});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){save();if(Account.active)Account.flush(true);}
    last=performance.now();carry=0;realCarry=0;
  });
  setInterval(()=>{
    const now=performance.now(),delta=Math.min((now-last)/1000,1);
    last=now;
    if(!state||state.result||document.hidden||mode||factoryQuiz&&factoryDialog.open)return;
    realCarry+=delta;
    carry+=delta*state.speed;
    if(carry<.5)return;
    const before=state.era,revision=state.market.revision,nextFactoryAt=state.nextFactoryAt;
    const messages=W.tick(state,carry,realCarry);carry=0;realCarry=0;
    const newQuests=announceQuests(messages);
    if(state.era!==before&&!newQuests)chime('era');
    if(state.era!==before||newQuests||revision!==state.market.revision||nextFactoryAt!==state.nextFactoryAt)save();
    if(state.result){save();ending();}
    if(now-lastSave>=60000)save();
    render();
  },260);
})();
