/* Simulation shared by the interface and the 3D globe. */
globalThis.Workshop = (() => {
  const COLS = 18;
  const ROWS = 9;
  const ERAS = ['創世紀', '生命萌芽', '舊石器時代', '鐵器時代', '中世紀', '工業革命', '現代社會', '能源轉型'];
  const RESEARCH_MILESTONES = [0,0,130,380,620,840,1200,1500];
  const POPULATION_TARGETS=[0,6,12,18,24,32,44,60];
  const CLOUD_REWARDS=[1,2,3,4,5,6,7,8];
  const PLANET_EGGS={
    starlight:'星光閃閃蛋', galaxy:'銀河蛋', snowball:'雪球蛋', rose:'玫瑰蛋',
    book:'書本蛋', chocolate:'巧克力蛋', firstSnow:'初雪蛋', sunshine:'陽光蛋'
  };
  const eggStyle=key=>Object.hasOwn(PLANET_EGGS,key)?key:'starlight';
  function drawPlanetEgg(random=Math.random){
    const styles=Object.keys(PLANET_EGGS);
    return styles[Math.floor(random()*styles.length)];
  }
  const BUILDING_TARGETS=[
    [],
    [],
    [['hut',2],['farm',3]],
    [['hut',4],['farm',4]],
    [['hut',5],['farm',5]],
    [['hut',6],['farm',6],['factory',6]],
    [['hut',8],['farm',7],['factory',8],['clean',3],['recycle',2]],
    [['hut',10],['farm',9],['clean',4],['recycle',2],['park',2]]
  ];
  const STARTING_FOOD=12;
  const FOOD_PER_RESIDENT=.42;
  const LAND = {
    rock: ['岩地', '◈', '#958bb1'], meadow: ['草原', '🌿', '#a5d682'],
    forest: ['森林', '🌲', '#65be91'], river: ['河流', '💧', '#66d8df'],
    coast: ['淺灘', '🐚', '#ecdc9e'], ocean: ['海洋', '🌊', '#449fda'],
    mountain: ['山地', '⛰️', '#a5a8bc'], grove: ['星光林', '🌸', '#bb88cb'],
    desert: ['沙丘', '🏜️', '#e5ae70'], marsh: ['蘆葦濕地', '🌾', '#729e83'],
    tundra: ['霜原', '❄️', '#b8cde6'], reef: ['珊瑚礁', '🪸', '#66c6c9'],
    volcano: ['火山', '🌋', '#9b6677']
  };
  const SPECIAL_LANDS = ['marsh','desert','tundra','reef','grove','volcano'];
  const OBJECTS = {
    hut: ['木屋', '🛖'], farm: ['農田', '🌾'], coal: ['燃煤電廠', '🏭'],
    plastic: ['塑膠工廠', '🧴'], steel: ['鋼鐵廠', '🔩'], cement: ['水泥廠', '🧱'],
    refinery: ['煉油廠', '🛢️'], solar: ['太陽能站', '☀️'], wind: ['風力發電站', '🌬️'],
    geothermal: ['地熱電站', '♨️'], recycle: ['循環回收站', '♻️'], park: ['生態公園', '🌷'],
    electricSteel: ['電弧煉鋼廠', '⚡'], materialLoop: ['循環建材廠', '🧩'],
    textile: ['紡織廠', '🧵'], chemical: ['化工廠', '⚗️'], electronics: ['電子工廠', '🔌'],
    fiberLoop: ['纖維再生廠', '🪡'], electronicsLoop: ['電子回收廠', '🔋']
  };
  const FACTORIES = {
    coal: {science:840, emissions:4.15, oceanPenalty:5.3},
    plastic: {science:880, emissions:3.15, oceanPenalty:6.1, upgrade:'recycle', preferWater:true},
    steel: {science:920, emissions:3.75, oceanPenalty:4.9, upgrade:'electricSteel'},
    textile: {science:960, emissions:2.35, oceanPenalty:5.2, upgrade:'fiberLoop', preferWater:true},
    cement: {science:1000, emissions:2.9, oceanPenalty:4.6, upgrade:'materialLoop'},
    chemical: {science:1090, emissions:3.35, oceanPenalty:7, upgrade:'recycle', preferWater:true},
    refinery: {science:1250, emissions:4.05, oceanPenalty:6.6, preferWater:true},
    electronics: {science:1340, emissions:2.75, oceanPenalty:4.8, upgrade:'electronicsLoop'}
  };
  const RELOCATION_TIME=30;
  const FACTORY_BUILD_GAP=30;
  const CARBON_RATE=.036;
  const WARMING_PER_CARBON=.09;
  const SHORE_POLLUTION=2.2;
  const UPGRADE_CARBON=9;
  const DEVELOPMENT = [
    {era:2, hut:['木屋','🛖'], farm:['手耕農田','🌾'], axe:['石斧','🪓'], homes:3, yield:1, research:24},
    {era:3, hut:['石屋','🏠'], farm:['鐵犁農田','🌾'], axe:['鐵斧','🪓'], homes:4, yield:1.12, research:28},
    {era:4, hut:['瓦屋','🏘️'], farm:['輪作農田','🌱'], axe:['木工鋸','🪚'], homes:5, yield:1.25, research:32},
    {era:5, hut:['磚造公寓','🏢'], farm:['蒸汽農場','🚜'], axe:['蒸汽鋸','🪚'], homes:7, yield:1.5, research:36},
    {era:6, hut:['高樓大廈','🏙️'], farm:['機械化農田','🚜'], axe:['電鋸','🪚'], homes:10, yield:1.8, research:42},
    {era:7, hut:['綠建築','🏙️'], farm:['智慧農田','🌱'], axe:['電動修枝鋸','🪚'], homes:12, yield:2, research:46}
  ];
  const FACTORY_TYPES=Object.keys(FACTORIES);
  const FACTORY_COUNT=FACTORY_TYPES.length;
  const SPECIES = [
    '小狐狸 🦊', '雪兔 🐇', '梅花鹿 🦌', '綠海龜 🐢', '蝴蝶 🦋', '藍鳥 🐦', '星光貓 🐈', '月光獨角獸 🦄',
    '竹林熊貓 🐼', '水獺 🦦', '小企鵝 🐧', '樹懶 🦥', '月斑貓頭鷹 🦉', '草原刺蝟 🦔', '星點瓢蟲 🐞',
    '珊瑚章魚 🐙', '彩羽鸚鵡 🦜', '高山羊駝 🦙', '嫩葉無尾熊 🐨', '晨光海豚 🐬'
  ];
  const JOURNAL_NOTES={
    species:[
      '傍晚會沿著草地尋找落果。','常把耳朵豎起來聽四周的動靜。','喜歡穿梭在林間的空地。',
      '會游向溫暖的淺水停留。','白天會在花叢之間飛舞。','會在樹梢清理翅膀上的羽毛。',
      '喜歡在星光下循著自己的腳印走。','夜行生物，額前的角在月光下微微發亮。',
      '常抱著嫩竹坐下吃飯。','喜歡在岸邊游泳，偶爾翻身漂浮。','走路搖搖晃晃，入水後動作很快。',
      '常倒掛在枝頭休息。','夜間活動，翅膀上有月牙般的斑紋。','受驚時會把身體縮成一團。',
      '翅膀張開時，背上的圓點像小星星。','會鑽進珊瑚縫隙尋找藏身處。','喜歡用叫聲和附近的夥伴互相呼應。',
      '常在高地吃草，身上披著蓬鬆的毛。','喜歡抱著樹幹休息。','日出時常浮出水面換氣。'
    ],
    land:{
      rock:'星球最初的地表，可用地形拼圖改造成其他地貌。',meadow:'開闊的陸地，可以興建住宅和農田。',
      forest:'森林會產生星塵並吸收部分碳排。',river:'可以灌溉相鄰農田，也能幫助森林生長。',
      coast:'靠近水面的低地，積碳過高時可能淹水。',ocean:'為農田供水，海洋健康度會受積碳與工廠污染影響。',
      mountain:'較高的陸地，可讓部分工廠轉型為地熱電站。',grove:'開著淡紫色花朵的林地，可以吸收部分碳排。',
      desert:'乾燥的沙質地貌，可靠近太陽能站形成加成。',marsh:'有蘆葦與淺水的濕地，可以灌溉相鄰農田。',
      tundra:'地表覆著薄霜，仍可以興建建物。',reef:'淺水裡的珊瑚聚落，可和海洋形成生態加成。',
      volcano:'地底熱量豐富，可讓附近部分工廠轉型為地熱電站。'
    },
    eras:[
      '孵化星球、注入海洋，鋪出第一片陸地。','咕嚕造訪，星球開始迎接動物和居民。',
      '居民用石斧工作，開始蓋木屋和種植農田。','鐵斧與鐵犁改善耕作，聚落開始擴張。',
      '瓦屋與輪作農田逐漸普及，森林保育也成為居民的議題。','蒸汽農場與工廠相繼出現，積碳快速上升。',
      '高樓與機械化農田提高產能，居民開始推動潔淨能源。','城市逐步改用潔淨能源，朝零積碳和綠色都市前進。'
    ]
  };
  // The original species keep their indices for existing planets and catalogs.
  const SPECIES_HABITATS=Object.fromEntries(Object.entries({
    meadow:[0,4,13,14],
    forest:[2,8,11,18],
    river:[9,['河狸 🦫','會把枝條拖到河邊築巢。'],['綠頭鴨 🦆','划水時常把頭伸進河水找食物。'],['翠鳥 🐦','在河岸枝頭等候，發現小魚時會俯衝入水。']],
    coast:[3,['招潮蟹 🦀','退潮時會在沙地上揮舞大螯。'],['斑海豹 🦭','常在礁石和潮間帶休息。'],['白腰濱鷸 🐤','順著退潮的水線找小蟲與貝類。']],
    ocean:[19,['座頭鯨 🐋','會從深水浮上來換氣，也會唱出長長的歌。'],['鬼蝠魟 🐟','展開寬大的胸鰭在海中滑行。'],['鯨鯊 🦈','在開闊海域慢慢游泳，濾食浮游生物。']],
    mountain:[17,['岩羊 🐐','能在陡峭岩壁上找到落腳點。'],['高山鼠兔 🐭','會把採來的草曬乾，留到冷天吃。'],['金雕 🦅','乘著山坡上升的暖氣流盤旋。']],
    grove:[6,7,12,16],
    desert:[['單峰駱駝 🐪','寬大的腳掌能在鬆軟沙地行走。'],['耳廓狐 🦊','白天躲在洞裡，入夜才出外覓食。'],['沙漠跳鼠 🐁','靠長長的後腳在沙丘間跳躍。'],['沙蠍 🦂','白天藏在遮蔭處，夜裡才爬出來。']],
    marsh:[5,['荷葉蛙 🐸','雨後常蹲在濕地葉片上鳴叫。'],['白鷺 🐦','踏著長腿在淺水裡尋找小魚。'],['麝鼠 🐀','會用蘆葦和水草搭起巢穴。']],
    tundra:[1,10,['北極狐 🦊','冬季的白毛讓牠融入積雪。'],['北極熊 🐻‍❄️','踏過冰雪尋找食物，厚毛能保暖。']],
    reef:[15,['小丑魚 🐠','經常在海葵的觸手間穿梭。'],['珊瑚海馬 🐴','用捲曲的尾巴抓住海草或珊瑚。'],['硨磲貝 🐚','張開貝殼時會露出鮮豔的外套膜。']],
    volcano:[['火山壁虎 🦎','傍晚會爬上曬暖的火山岩覓食。'],['灰翅渡鴉 🐦‍⬛','擅長乘火山坡上的氣流滑翔。'],['熔岩蟋蟀 🦗','在冷卻的熔岩縫裡尋找落下的種子。'],['熔岩蜥蜴 🦎','喜歡在日照充足的黑色岩面上曬太陽。']]
  }).map(([land,entries])=>[land,entries.map(entry=>{
    if(typeof entry==='number')return entry;
    const [species,note]=entry;
    JOURNAL_NOTES.species.push(note);
    return SPECIES.push(species)-1;
  })]));
  const SPECIES_LANDS=Object.fromEntries(Object.entries(SPECIES_HABITATS).flatMap(([land,ids])=>ids.map(id=>[id,land])));
  const isAnimalEgg=key=>key==='animal'||key==='rare';
  function speciesInfo(id){
    const [name,icon]=SPECIES[id].split(' ');
    return {name,icon,land:SPECIES_LANDS[id],description:JOURNAL_NOTES.species[id]};
  }
  function habitatProgress(s,land){
    const ids=SPECIES_HABITATS[land]||[];
    return {found:ids.filter(id=>s.species.includes(id)).length,total:ids.length};
  }
  const CONSUMABLES = {
    potion: ['助長藥水', '🧪'], insight: ['靈感果實', '🍑'], axe: ['石斧', '🪓'],
    rain: ['淨化之雨', '🌦️'], capture: ['碳捕捉雲朵', '☁️']
  };
  const ITEMS = {
    egg: ['星球蛋', '🥚'], water: ['海洋水壺', '🏺'], animal: ['動物蛋', '🐾'],
    human: ['人類蛋', '👤'], rare: ['星光動物蛋', '🌟'], blueprint: ['綠能藍圖', '📘'], shovel:['除錯鏟','🪏'],
    ...OBJECTS, ...CONSUMABLES,
    ...Object.fromEntries(SPECIAL_LANDS.map(key=>['terrain:'+key,[LAND[key][0]+'地形拼圖',LAND[key][1]]]))
  };
  const SHOP = {
    animal: {price:8, era:1, limit:6, detail:'依地貌孵出當地物種，同一地貌的物種機率相同。岩地無法孵化。'},
    human: {price:12, era:1, limit:4, detail:'迎接兩位新居民'},
    shovel: {price:36, era:1, limit:1, detail:'可重複收回已放置的建物，並換個位置重新擺放'},
    potion: {price:20, era:1, limit:4, detail:'森林加速生長，恢復生命力'},
    insight: {price:35, era:2, limit:3, detail:'增加研發與文明進度'},
    farm: {price:24, era:2, limit:5, detail:'農田種子，鄰水產量翻倍'},
    axe: {price:28, era:2, limit:3, detail:'將當代工具交給居民，加速研發'},
    hut: {price:26, era:2, limit:5, detail:'搭建一座符合當代技術的住宅'},
    rain: {price:200, era:6, science:1300, limit:2, detail:'立即降下淨化雨，降低積碳並修復生命力'},
    capture: {price:350, era:7, limit:1, detail:'立即召喚碳捕捉雲朵，維持 120 秒'},
    blueprint: {price:500, era:6, limit:1, detail:'將一座工廠轉換為潔淨設施，每批只供應一張'},
    park: {price:750, era:7, limit:1, detail:'建立生態公園並增加碳匯'},
    rare: {price:55, era:1, limit:1, detail:'依地貌孵出帶有星光的當地動物'},
    'terrain:marsh': {price:38, era:2, limit:1, detail:'永久解鎖蘆葦濕地，可作為農田水源'},
    'terrain:desert': {price:44, era:3, limit:1, detail:'永久解鎖沙丘'},
    'terrain:tundra': {price:48, era:3, limit:1, detail:'永久解鎖霜原'},
    'terrain:reef': {price:64, era:4, limit:1, detail:'永久解鎖珊瑚礁，可作為農田水源'},
    'terrain:grove': {price:72, era:4, limit:1, detail:'永久解鎖有碳匯效果的星光林'},
    'terrain:volcano': {price:90, era:5, limit:1, detail:'永久解鎖火山，可支援工廠轉型為地熱電站'}
  };
  const QUESTS = [
    {era:2, hold:20, title:'我們需要更多食物', detail:'建造 3 座農田，其中至少 2 座緊鄰水源。', reward:38, items:{hut:1,'terrain:marsh':1}, ready:m=>m.farms>=3&&m.wetFarms>=2},
    {era:3, hold:25, title:'遮風避雨的家', detail:'興建 4 座住宅，並讓人口達到 12 位。', reward:54, items:{animal:1, farm:1,'terrain:tundra':1}, ready:(m,s)=>m.huts>=4&&s.population>=12},
    {era:4, hold:30, title:'老森林的約定', detail:'照顧 8 格森林，其中至少 2 格和河流相鄰。', reward:74, items:{potion:1,'terrain:grove':1}, ready:m=>m.forest>=8&&m.riverForest>=2},
    {era:5, hold:32, title:'河水變黑了', detail:'保留 14 格水域、積碳最多 45、海洋健康至少 68%。', reward:135, items:{rain:1}, restores:true, ready:(m,s)=>m.ocean>=14&&s.carbon<=45&&m.oceanHealth>=68},
    {era:6, hold:36, title:'讓夏天降溫', detail:'運轉至少 3 座潔淨能源設施，淨碳排降到 3 以下。', reward:185, items:{blueprint:1,rain:1}, restores:true, ready:m=>m.clean>=3&&m.net<=3},
    {era:6, hold:30, title:'塑膠危機', detail:'轉型全部 8 座工廠，並維持 2 座回收站與 76% 海洋健康。', reward:275, items:{park:1,capture:1}, restores:true, ready:m=>m.recycle>=2&&m.industrialBuilt&&m.totalDirty===0&&m.oceanHealth>=76},
    {era:2, hold:12, title:'初次相遇', detail:'孵出 3 種不同的動物。', reward:42, items:{animal:2}, ready:(_,s)=>s.species.length>=3},
    {era:3, hold:22, title:'河畔的收成', detail:'建好 3 座臨水農田，將糧食產出提升到 7。', reward:58, items:{insight:1,hut:1,'terrain:desert':1}, ready:m=>m.wetFarms>=3&&m.food>=7},
    {era:4, hold:30, title:'海岸觀測隊', detail:'保留 16 格水域，海洋健康保持在 94% 以上。', reward:80, items:{animal:2,'terrain:reef':1}, ready:m=>m.ocean>=16&&m.oceanHealth>=94},
    {era:5, hold:32, title:'工業聚落', detail:'讓居民增加至 20 位，建好 5 座住宅，並維持糧食供應充足。', reward:145, items:{solar:1,blueprint:1}, ready:(m,s)=>s.population>=20&&m.huts>=5&&m.foodSupply>=m.foodDemand},
    {era:6, hold:30, title:'替海洋留一條退路', detail:'運轉 2 座循環回收站，海洋健康達到 82% 以上。', reward:160, items:{rain:1}, ready:m=>m.recycle>=2&&m.oceanHealth>=82},
    {era:6, hold:30, title:'繞著城市種一圈綠', detail:'保留 10 格森林及 2 座生態公園。', reward:220, items:{wind:1,animal:2}, ready:m=>m.forest>=10&&m.parks>=2},
    {era:6, hold:35, title:'第一座負碳聚落', detail:'運轉 4 座潔淨能源設施，淨碳排降到零或以下。', reward:260, items:{park:1,capture:1}, ready:m=>m.clean>=4&&m.net<=0},
    {era:5, hold:26, title:'工業設施普查', detail:'記錄至少 3 座持續運作的工廠。', reward:100, items:{blueprint:1,'terrain:volcano':1}, ready:m=>m.dirty>=3},
    {era:5, hold:28, title:'第一座工廠改造', detail:'完成至少 2 座工廠轉型，並維持海洋健康度至少 52%。', reward:135, items:{blueprint:1,rain:1}, restores:true, ready:m=>m.convertedFactories>=2&&m.oceanHealth>=52},
    {era:6, hold:34, title:'產線循環改造', detail:'完成 4 座工廠轉型，並讓 1 座循環回收站運作。', reward:175, items:{blueprint:1}, ready:m=>m.recycle>=1&&m.convertedFactories>=4}
  ];
  const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
  const wet = t => ['river','ocean','reef','marsh'].includes(t);
  const woody = t => t === 'forest' || t === 'grove';
  const dirty = b => Object.hasOwn(FACTORIES,b);
  const clean = b => ['solar','wind','geothermal'].includes(b);
  const COMBOS=[
    {key:'forest-river',name:'森林＋河流',icon:'🌲 ＋ 💧',detail:'森林生長速度加倍，星塵產量增加 10%。',
      matches:(tile,land)=>woody(tile.land)&&land.includes('river')},
    {key:'farm-water',name:'農田＋水源',icon:'🌾 ＋ 🌊',detail:'這座農田的糧食產出翻倍。',
      matches:(tile,land)=>tile.building==='farm'&&land.some(wet)},
    {key:'forest-marsh',name:'森林＋蘆葦濕地',icon:'🌲 ＋ 🌾',detail:'每格相鄰森林增加 0.18 碳匯。',
      matches:(tile,land)=>woody(tile.land)&&land.includes('marsh')},
    {key:'forest-mountain',name:'森林＋山地',icon:'🌲 ＋ ⛰️',detail:'這格森林額外增加 20% 的基礎星塵產量。',
      matches:(tile,land)=>woody(tile.land)&&land.includes('mountain')},
    {key:'reef-ocean',name:'珊瑚礁＋海洋',icon:'🪸 ＋ 🌊',detail:'每格相鄰珊瑚礁使海洋健康度提高 0.8 個百分點。',
      matches:(tile,land)=>tile.land==='reef'&&land.includes('ocean')},
    {key:'solar-desert',name:'太陽能站＋沙丘',icon:'☀️ ＋ 🏜️',detail:'每座相鄰太陽能站額外增加 0.35 碳匯。',
      matches:(tile,land)=>tile.building==='solar'&&land.includes('desert')}
  ];
  const development=era=>DEVELOPMENT[clamp(era-2,0,DEVELOPMENT.length-1)];
  const itemView=(s,id)=>id==='egg'?[PLANET_EGGS[eggStyle(s.eggStyle)],ITEMS.egg[1]]:
    ['hut','farm','axe'].includes(id)?development(s.era)[id]:ITEMS[id];
  const index = (x,y) => y*COLS+((x%COLS)+COLS)%COLS;
  function neighbors(i) {
    const x=i%COLS, y=Math.floor(i/COLS);
    return [index(x-1,y),index(x+1,y),y>0?index(x,y-1):-1,y<ROWS-1?index(x,y+1):-1].filter(n=>n>=0);
  }
  function fresh(name, perks = {}, style) {
    return {
      version:4, name, eggStyle:eggStyle(style), tiles:Array.from({length:COLS*ROWS},()=>({land:'rock',growth:0})),
      stock:{egg:1,water:1}, stars:18, health:100, carbon:0, population:0, science:0, era:0, foodStock:0,
      elapsed:0, realTime:0, lowest:100, speed:1, planet:false, ocean:false, active:'egg',
      species:[], discoveries:[], quests:[], crafted:{}, effects:{}, unlockedTerrain:{}, perks:{...perks}, result:null,
      rotation:[.29,-.20], factories:{}, nextFactoryAt:0, factoryQuizHistory:{}, questPosted:[], questTime:{}, relocations:{},
      market:{stock:{}, nextDelivery:0, revision:0, seenRevision:0, seenProducts:0}
    };
  }
  function restore(s, name) {
    if([2,3,4].includes(s.version)&&s.tiles?.length===COLS*ROWS){
      const next={...fresh(name),...s,name:s.name||name,eggStyle:eggStyle(s.eggStyle),version:4};
      if(s.foodStock==null&&next.population>0)next.foodStock=STARTING_FOOD;
      if(s.version===2){
        next.tiles=s.tiles.map(tile=>({...tile}));
        next.stock={...s.stock};
        next.questPosted=QUESTS.slice(0,6).map((_,i)=>i).filter(i=>s.era>=QUESTS[i].era);
        for(const [type,craftId] of [['coal',5],['plastic',6]]){
          const converted=type==='coal'?b=>clean(b):b=>b==='recycle';
          next.factories[type]=next.tiles.some(tile=>tile.building===type)||
            Boolean(s.crafted[craftId]&&!s.stock[type]&&next.tiles.some(tile=>converted(tile.building)));
          delete next.stock[type];
          if(next.active===type)next.active='inspect';
        }
        if(next.era>=5&&!next.result)buildFactories(next);
      }
      if(s.version<4&&!next.result){
        next.stock={...next.stock};
        const bonus=next.quests.filter(id=>[3,4,9,13,14,15].includes(id)).length;
        if(bonus)give(next,'blueprint',bonus);
      }
      next.unlockedTerrain={...next.unlockedTerrain};
      next.discoveries=[...next.discoveries];
      for(const id of next.quests){
        for(const item of Object.keys(QUESTS[id]?.items||{})){
          if(item.startsWith('terrain:'))give(next,item);
        }
      }
      if(next.era>=1&&!next.market.nextDelivery)restock(next);
      recordCombos(next);
      return next;
    }
    const next=fresh(name);
    const progressed=Boolean(s.egg===0||s.water===0||s.people||s.elapsed||s.era||s.placed>8);
    if(!progressed) return next;
    Object.assign(next,{
      stars:s.stars??18, health:s.health??100, carbon:s.carbon??0, lowest:s.health??100,
      population:s.people??0, foodStock:s.people?STARTING_FOOD:0, elapsed:s.elapsed??0, realTime:s.elapsed??0,
      planet:true, ocean:s.water===0, era:clamp(s.era||0,0,5),
      result:s.won?'win':s.lost?'loss':null
    });
    next.science=RESEARCH_MILESTONES[next.era];
    next.stock={water:s.water??1,human:s.human??0,animal:s.animal??0};
    for(let i=0;i<Math.min(s.trees||0,18);i++) next.tiles[55+i].land='forest';
    for(let i=0;i<Math.min(s.farms||0,12);i++) next.tiles[75+i]={land:'meadow',building:'farm',growth:1};
    if(next.ocean) next.tiles.filter((_,i)=>i<36).forEach(tile=>{tile.land='ocean'});
    if(next.population) next.tiles[90]={land:'meadow',resident:true,growth:1};
    if(s.foundAnimal) { next.species=[0]; next.tiles[92]={land:'meadow',animal:0,growth:1}; }
    next.active='inspect';
    if(next.era>=1)restock(next);
    if(next.era>=5&&!next.result)buildFactories(next);
    recordCombos(next);
    return next;
  }
  function factoryProfile(s,tile,land){
    const factory=FACTORIES[tile.building];
    const operating=!flooded(s,tile);
    const nearWater=land.some(wet);
    const nearHeat=tile.land==='mountain'||tile.land==='volcano'||land.includes('volcano');
    return {
      type:tile.building, operating, emissions:operating?factory.emissions:0, ratedEmissions:factory.emissions,
      oceanPenalty:operating?factory.oceanPenalty+(factory.preferWater&&nearWater?SHORE_POLLUTION:0):0,
      shorePollution:operating&&factory.preferWater&&nearWater?SHORE_POLLUTION:0,
      upgrade:factory.upgrade||(nearHeat?'geothermal':nearWater?'wind':'solar')
    };
  }
  function factoryInfo(s,i){
    const tile=s.tiles[i];
    if(!tile||!dirty(tile.building))return null;
    const profile=factoryProfile(s,tile,neighbors(i).map(n=>s.tiles[n].land));
    const minuteCarbon=profile.emissions*CARBON_RATE*60;
    return {...profile,minuteCarbon,minuteWarming:minuteCarbon*WARMING_PER_CARBON,upgradeCarbon:UPGRADE_CARBON};
  }
  function factoryOverview(s,sort){
    const factories=s.tiles.flatMap((tile,i)=>dirty(tile.building)?[{i,...factoryInfo(s,i)}]:[]);
    return factories.sort((a,b)=>sort==='ocean'?
      b.oceanPenalty-a.oceanPenalty||b.emissions-a.emissions||a.i-b.i:
      b.emissions-a.emissions||b.oceanPenalty-a.oceanPenalty||a.i-b.i);
  }
  const factoryQuizzes=new WeakMap();
  // Each row lists the question, correct answer, and distractors.
  const factoryTopics={
    coal:[
      ['原本靠什麼燃料發電？','煤炭','風力','太陽光'],
      ['煙囪減少排放後，哪一種做法才能取代原本的發電功能？','使用轉型預覽中的再生能源發電','把煤灰裝袋','增加煤炭庫存'],
      ['燃燒煤炭時，哪一種排放會推升星球溫度？','二氧化碳','氧氣','氮氣']
    ],
    plastic:[
      ['要減少這座工廠對新塑膠的需求，哪種做法最合適？','回收並再製可回收塑膠','多用一次性包裝','將塑膠碎片排入河流'],
      ['轉型後的循環回收站應優先如何處理可再製的保特瓶？','分類清洗後送去再製','混入廚餘堆肥','粉碎後倒入海中'],
      ['什麼廢棄物最符合這座工廠要解決的污染？','廢塑膠包材','落葉','稻草']
    ],
    steel:[
      ['轉型成電弧煉鋼廠後，可優先回收哪種材料作為原料？','廢鋼','廢紙','廢布'],
      ['電弧爐主要用什麼加熱金屬？','電力形成的電弧','河流水壓','太陽曬乾'],
      ['這座工廠製造的鋼材常用在哪裡？','橋梁骨架','棉布衣物','食物保鮮膜']
    ],
    textile:[
      ['纖維再生廠優先回收哪一類材料？','舊衣與布料邊角','混凝土碎塊','廢電池'],
      ['這座廠的染色廢水應如何處理？','去除染料與污染物後才排放','稀釋後直接排放','趁漲潮時直接排放'],
      ['哪個步驟能讓紡織纖維再利用？','將可用的舊布依纖維材質分流','把布料和機油混合','把所有廢布泡在海裡']
    ],
    cement:[
      ['哪種材料可以進入轉型後的循環建材廠？','拆除後回收的混凝土','用過的電池','染色廢水'],
      ['原本製造水泥熟料時，哪項工作通常消耗大量能源？','用窯爐高溫燒製','把成品裝進紙袋','在工地量測厚度'],
      ['哪種做法符合循環建材廠的用途？','分選拆除材料，回收可用的骨材','把碎料倒入河道','把舊建材全數掩埋']
    ],
    chemical:[
      ['甚麼做法最能避免這座廠的化學品污染水域？','先分流，再依污染物種類處理廢水','混入雨水直接排放','只在夜間排放'],
      ['發現成分不明的廢液時，應怎麼處理？','隔離並確認成分後送專業處理','混進可回收塑膠','倒入一般雨水溝'],
      ['哪種設備最直接防止儲槽洩漏流進河裡？','儲槽外圍的防漏圍堤','更高的煙囪','更亮的照明']
    ],
    refinery:[
      ['原本加工的主要原料是什麼？','原油','廢紙','棉花'],
      ['儲槽發生洩漏，什麼污染最可能直接傷害水鳥？','在水面擴散的油污','風吹落的樹葉','乾淨雨水'],
      ['轉型後，哪項作用會停止？','加工原油和相關排放','森林吸收碳排','海洋供應水源']
    ],
    electronics:[
      ['轉型成電子回收廠後，應接收什麼材料？','舊電路板','稻草','油漆廢液'],
      ['拆解電路板再回收，通常能取回哪一種金屬？','銅','木材','玻璃纖維'],
      ['舊設備裡的電池應該如何處理？','拆下並分類送往電池回收','和混凝土一起粉碎','丟到附近海域']
    ]
  };
  function beginFactoryQuiz(s,i,random=Math.random){
    const info=factoryInfo(s,i);
    if(!info||s.result||!s.stock.blueprint)return null;
    const name=OBJECTS[info.type][0], upgrade=OBJECTS[info.upgrade][0];
    const alternatives=['solar','wind','geothermal','recycle','materialLoop','electronicsLoop','fiberLoop']
      .filter(id=>id!==info.upgrade).slice(0,2).map(id=>OBJECTS[id][0]);
    const bank=[
      ['使用綠能藍圖後，會改建成什麼？',upgrade,...alternatives],
      ['目前的碳排量是多少？',info.emissions.toFixed(2),(info.emissions+.65).toFixed(2),(info.emissions+1.25).toFixed(2)],
      ['目前直接使海洋健康度下降多少？',...[0,1.4,2.8].map(offset=>(info.oceanPenalty+offset).toFixed(1)+' 個百分點')],
      ['改建時可使現有積碳最多減少多少？',String(info.upgradeCarbon),'3','18'],
      ['依目前狀態，每遊戲分鐘會帶來多少積碳？',...[0,1.5,3].map(offset=>(info.minuteCarbon+offset).toFixed(2))],
      ['如果轉型前已經淹水停工，這座廠當下的直接污染如何？','暫停直接排放與海洋污染','仍全量排放','海洋污染加倍'],
      ['轉型完成後，這座廠的直接海洋污染如何變化？','停止直接污染','改為隨人口增加','維持原本的扣減'],
      ['只改建這一座，其他未轉型工廠會怎樣？','繼續各自排放','一起轉型','永久停工'],
      ...factoryTopics[info.type]
    ];
    const count=1+Math.floor(random()*3);
    const ids=bank.map((_,id)=>id);
    const {used=[],last=[]}=s.factoryQuizHistory[info.type]||{};
    let available=ids.filter(id=>!used.includes(id));
    const nextUsed=[...used];
    const nextIds=[];
    for(let n=0;n<count;n++){
      if(!available.length){
        available=ids.filter(id=>!last.includes(id)&&!nextIds.includes(id));
        nextUsed.splice(0,nextUsed.length,...last,...nextIds);
      }
      const [id]=available.splice(Math.floor(random()*available.length),1);
      nextIds.push(id);nextUsed.push(id);
    }
    s.factoryQuizHistory[info.type]={used:nextUsed,last:nextIds};
    const questions=nextIds.map(id=>{
      const [prompt,correct,...alternatives]=bank[id];
      const options=[correct,...alternatives];
      for(let j=options.length-1;j>0;j--){
        const k=Math.floor(random()*(j+1));
        [options[j],options[k]]=[options[k],options[j]];
      }
      return {prompt:'「'+name+'」'+prompt,options,correct};
    });
    const quiz={i,type:info.type,upgrade:info.upgrade,questions};
    factoryQuizzes.set(s,quiz);
    return quiz;
  }
  function checkFactoryQuiz(quiz,answers){
    return quiz.questions.map(({correct},i)=>answers[i]===correct);
  }
  function cancelFactoryQuiz(s){factoryQuizzes.delete(s);}
  function convertFactory(s,i,quiz,answers=[]){
    if(s.result)return ['這顆星球的旅程已經結束。',false];
    const info=factoryInfo(s,i);
    if(!info)return ['請選擇一座尚待轉型的工廠。',false];
    if(!s.stock.blueprint)return ['道具欄沒有綠能藍圖。',false];
    if(!quiz||factoryQuizzes.get(s)!==quiz||quiz.i!==i||quiz.type!==info.type||quiz.upgrade!==info.upgrade||
       !checkFactoryQuiz(quiz,answers).every(Boolean))return ['請先答對這座工廠的轉型問答。',false];
    cancelFactoryQuiz(s);
    s.tiles[i].building=info.upgrade;
    s.stock.blueprint--;
    if(s.active==='blueprint'&&!s.stock.blueprint)s.active='inspect';
    s.carbon=Math.max(0,s.carbon-UPGRADE_CARBON);
    s.stars+=8;
    recordCombos(s);
    return [OBJECTS[info.upgrade][0]+'轉型完成！✦ +8',true];
  }
  function model(s) {
    const m={forest:0,riverForest:0,ocean:0,farms:0,wetFarms:0,huts:0,dirty:0,totalDirty:0,clean:0,recycle:0,parks:0,land:0,flooded:0};
    m.combos=Object.fromEntries(COMBOS.map(({key})=>[key,0]));
    let industrialEmissions=0,oceanPenalty=0;
    s.tiles.forEach((tile,i)=>{
      const lands=neighbors(i).map(n=>s.tiles[n].land);
      if(tile.land!=='rock'&&!wet(tile.land)) m.land++;
      if(wet(tile.land)) m.ocean++;
      if(woody(tile.land))m.forest++;
      const b=tile.building;
      if(dirty(b))m.totalDirty++;
      if(flooded(s,tile)) {m.flooded++;return;}
      for(const combo of COMBOS){if(combo.matches(tile,lands))m.combos[combo.key]++;}
      if(b==='farm')m.farms++;
      if(b==='hut') m.huts++;
      if(dirty(b)){
        const profile=factoryProfile(s,tile,lands);
        m.dirty++;industrialEmissions+=profile.emissions;oceanPenalty+=profile.oceanPenalty;
      }
      if(clean(b)) m.clean++;
      if(b==='recycle') m.recycle++;
      if(b==='park') m.parks++;
    });
    m.riverForest=m.combos['forest-river'];
    m.wetFarms=m.combos['farm-water'];
    m.totalDirty+=FACTORY_TYPES.reduce((total,type)=>total+(s.stock[type]||0),0);
    m.commissioned=FACTORY_TYPES.filter(type=>s.factories[type]).length;
    m.industrialBuilt=m.commissioned===FACTORY_COUNT;
    m.convertedFactories=Math.max(0,m.commissioned-m.totalDirty);
    m.food=(m.farms+m.wetFarms)*development(s.era).yield;
    m.foodSupply=m.food+(s.population>0?Math.min(2,.85+m.forest*.08):0);
    m.foodDemand=Math.floor(s.population)*FOOD_PER_RESIDENT;
    m.foodDeficit=m.foodSupply<m.foodDemand;
    m.foodSupported=m.foodSupply/FOOD_PER_RESIDENT;
    m.oceanHealth=s.ocean?clamp(100-s.carbon*.46-oceanPenalty+m.combos['reef-ocean']*.8,0,100):0;
    m.temperature=s.carbon*WARMING_PER_CARBON;
    m.emissions=(s.era>=5?4.4:0)+industrialEmissions+(s.era>=6&&!s.quests.includes(5)?1.5:0);
    m.sinks=m.forest*.22+m.ocean*.04+m.clean*1.85+m.parks*.52+(m.recycle?1.5:0)+(s.effects.capture>0?3:0)+
      m.combos['forest-marsh']*.18+m.combos['solar-desert']*.35;
    m.net=m.emissions-m.sinks;
    m.income=s.planet ? (.12+(m.forest*.051+m.riverForest*.0051+m.combos['forest-mountain']*.0102+m.ocean*.011)*(.45+.55*s.health/100))*(1+(s.perks.yield||0)*.12) : 0;
    m.goals=[m.clean>=2&&m.totalDirty===0&&(m.industrialBuilt||s.result==='win'),m.forest>=6&&m.ocean>=10&&m.oceanHealth>=78,
      s.quests.includes(5),m.net<=0&&s.carbon<=.01];
    m.progress=Math.round(m.goals.filter(Boolean).length*100/m.goals.length);
    return m;
  }
  function research(s,m){
    if(s.result==='win'||s.era===ERAS.length-1)return {percent:100,nextEra:null,peopleNeeded:0};
    if(s.era===0){
      const ready=s.planet&&s.ocean&&(m||model(s)).land>=3;
      return {percent:ready?100:0,nextEra:1,peopleNeeded:0,ready:ready&&!s.result};
    }
    const start=RESEARCH_MILESTONES[s.era],end=RESEARCH_MILESTONES[s.era+1];
    const percent=clamp(Math.floor(100*(s.science-start)/(end-start)),0,100);
    const peopleNeeded=Math.max(0,5-Math.floor(s.population));
    return {percent,nextEra:s.era+1,peopleNeeded,ready:!s.result&&!peopleNeeded&&s.science>=end};
  }
  function gainResearch(s,amount){
    const limit=RESEARCH_MILESTONES[s.era+1]??Infinity;
    const gained=Math.min(amount,Math.max(0,limit-s.science));
    s.science+=gained;
    return gained;
  }
  function eraGoals(s,m,progress=research(s)){
    const goal=(label,done,detail='')=>({label,done,detail});
    const count=(label,value,required,unit)=>goal(label,value>=required,Math.min(value,required)+' / '+required+' '+unit);
    switch(s.era){
      case 0:return [
        goal('孵化星球蛋',s.planet),goal('用海洋水壺注入第一片海',s.ocean),
        count('鋪出陸地，呼喚咕嚕',m.land,3,'格')
      ];
      case 1:return [
        goal('累積研發，進入舊石器時代',progress.percent===100,progress.percent+'%')
      ];
      case 2:return [
        count('讓農田緊鄰水源',m.wetFarms,2,'座'),
        goal('完成委託「我們需要更多食物」',s.quests.includes(0))
      ];
      case 3:return [
        count('建立河畔農田',m.wetFarms,3,'座'),
        goal('完成委託「遮風避雨的家」',s.quests.includes(1))
      ];
      case 4:return [
        count('保留森林覆蓋',m.forest,8,'格'),count('讓森林與河流相鄰',m.riverForest,2,'組'),
        goal('完成委託「老森林的約定」',s.quests.includes(2))
      ];
      case 5:return [
        goal('讓海洋健康維持在 64% 以上',m.oceanHealth>=64,Math.floor(m.oceanHealth)+'%'),
        goal('完成委託「河水變黑了」',s.quests.includes(3))
      ];
      case 6:return [
        goal('完成委託「讓夏天降溫」',s.quests.includes(4))
      ];
      default:return [];
    }
  }
  function populationGoal(s){return POPULATION_TARGETS[s.era];}
  function buildingGoals(s,m){
    const counts={hut:m.huts,farm:m.farms,factory:m.commissioned,clean:m.clean,recycle:m.recycle,park:m.parks};
    const labels={factory:'累計落成工廠',clean:'潔淨能源設施'};
    return BUILDING_TARGETS[s.era].map(([id,target])=>{
      const count=counts[id];
      return {label:labels[id]||itemView(s,id)[0],done:count>=target,detail:count+' / '+target+' 座'};
    });
  }
  function flooded(s,tile) {return s.carbon>=86&&tile.land==='coast';}
  function discover(s,key) {
    if(!s.discoveries.includes(key))s.discoveries.push(key);
  }
  function recordCombos(s,counts=model(s).combos){
    for(const combo of COMBOS){if(counts[combo.key])discover(s,combo.key);}
  }
  function terrainUnlocked(s,key){
    return Object.hasOwn(LAND,key)&&(key!=='ocean'||s.ocean)&&(!SPECIAL_LANDS.includes(key)||
      Boolean(s.unlockedTerrain[key])||key==='grove'&&Boolean(s.perks.grove));
  }
  function give(s,item,count=1) {
    if(item.startsWith('terrain:'))s.unlockedTerrain[item.slice(8)]=true;
    else s.stock[item]=(s.stock[item]||0)+count;
  }
  function advanceEra(s) {
    const progress=research(s);
    if(!progress.ready)return false;
    s.era=progress.nextEra;
    discover(s,'era:'+s.era);
    if(s.era===1)restock(s);
    return true;
  }
  function products(s){
    return Object.entries(SHOP).filter(([id,product])=>
      s.era>=product.era&&s.science>=(product.science||0)&&(id!=='rare'||s.perks.rare));
  }
  function stockLeft(s,id){return s.market.stock[id]??SHOP[id].limit;}
  function restock(s){
    const market=s.market;
    const passed=market.nextDelivery?Math.floor((s.realTime-market.nextDelivery)/60)+1:0;
    market.nextDelivery=market.nextDelivery?market.nextDelivery+60*passed:s.realTime+60;
    market.stock={};market.revision++;
  }
  function applyConsumable(s,id){
    if(id==='potion'){s.effects.grow=Math.max(s.effects.grow||0,120);s.health=clamp(s.health+8,0,100);}
    else if(id==='insight'||id==='axe'){gainResearch(s,id==='insight'?34:development(s.era).research);}
    else if(id==='rain'){s.carbon=Math.max(0,s.carbon-33);s.health=Math.min(100,s.health+21);s.effects.rain=20;}
    else if(id==='capture')s.effects.capture=(s.effects.capture||0)+120;
  }
  function useItem(s,id){
    if(s.result||!Object.hasOwn(CONSUMABLES,id)||!(s.stock[id]>0))return false;
    s.stock[id]--;applyConsumable(s,id);return true;
  }
  function shop(s,id) {
    const product=products(s).find(([key])=>key===id)?.[1];
    if(!product||s.result)return '這個道具目前還未上架。';
    if(id.startsWith('terrain:')&&terrainUnlocked(s,id.slice(8)))return '這種地貌已經解鎖。';
    if(id==='shovel'&&s.stock.shovel)return '你已擁有可重複使用的除錯鏟。';
    const count=stockLeft(s,id);
    if(!count)return '本批已售完，請等下次進貨。';
    if(s.stars<product.price)return '星塵不足。';
    s.market.stock[id]=count-1;
    s.stars-=product.price;
    if(Object.hasOwn(CONSUMABLES,id))applyConsumable(s,id);
    else give(s,id);
    return '';
  }
  function interactAnimal(s,i){
    if(s.result||s.tiles[i]?.animal==null)return ['',false];
    if(s.effects.interact>0)return ['星光正在聚集，等一下再試。',false];
    s.stars+=1;s.effects.interact=1;
    return [SPECIES[s.tiles[i].animal]+'開心跳了一下！✦ +1',true];
  }
  function place(s,i,random=Math.random) {
    if(s.result)return ['這顆星球的旅程已經結束。',false];
    const tile=s.tiles[i], tool=s.active;
    if(tool==='egg'&&!s.planet){
      s.planet=true;s.stock.egg=0;tile.land='meadow';s.active='water';
      return ['星球孵化了！接著用海洋水壺注入水。',true];
    }
    if(!s.planet)return ['先選擇星球蛋，點擊球面孵化。',false];
    if(tool==='water'&&(s.stock.water||0)>0){
      [i,...neighbors(i)].forEach(n=>{if(!s.tiles[n].building)s.tiles[n].land='ocean';});
      s.ocean=true;s.stock.water--;s.active='land:meadow';discover(s,'ocean');
      recordCombos(s);
      return ['第一片海洋形成了。再放置 3 格陸地呼喚旅人。',true];
    }
    if(tool.startsWith('land:')){
      const terrain=tool.slice(5);
      if(!terrainUnlocked(s,terrain))return ['這種地形尚未解鎖，可透過委託或商店取得。',false];
      if(tile.building||tile.resident||tile.animal!=null)return ['這一格已有居民或設施，請選另一格。',false];
      if(tile.land===terrain)return ['這一格已經是'+LAND[terrain][0]+'。',false];
      tile.land=terrain;tile.growth=woody(terrain)?.3:1;
      discover(s,'land:'+terrain);
      recordCombos(s);
      return [LAND[terrain][0]+'已放置',true];
    }
    if(tool==='inspect'){
      if(s.effects.interact>0)return ['星光正在聚集，等一下再試。',false];
      if(tile.resident){
        s.stars+=1;s.effects.interact=1;
        const gained=gainResearch(s,3);
        return ['居民揮手了！✦ +1'+(gained?' · 研發 +'+Number(gained.toFixed(2)):''),true];
      }
      if(tile.animal!=null)return interactAnimal(s,i);
      if(tile.building)return [itemView(s,tile.building)[0]+' · '+(flooded(s,tile)?'暫時淹水':'運作中'),false];
      return [LAND[tile.land][0],false];
    }
    if(!s.stock[tool])return ['道具已用完，請從道具欄選擇其他道具。',false];
    if(tool==='shovel'){
      const building=tile.building;
      if(!building)return ['請點擊有建物的格子。',false];
      delete tile.building;
      give(s,building);
      if(dirty(building))s.relocations[building]=s.elapsed+RELOCATION_TIME;
      s.active=building;
      const notice=dirty(building)?'請在 '+RELOCATION_TIME+' 秒內重放。':'點擊空地重新放置。';
      return ['已收回'+itemView(s,building)[0]+'。'+notice,true];
    }
    if(tool==='blueprint')return convertFactory(s,i);
    if(isAnimalEgg(tool)){
      const habitat=SPECIES_HABITATS[tile.land];
      if(!habitat)return ['岩地無法孵化動物。請選擇其他地貌。',false];
      if(tile.animal!=null)return ['這格已有動物。',false];
      tile.animal=habitat[Math.floor(random()*habitat.length)];
      if(tool==='rare')tile.starlit=true;
      if(!s.species.includes(tile.animal))s.species.push(tile.animal);
    }else{
      if(wet(tile.land)||tile.land==='rock'||flooded(s,tile))return ['請選擇可居住的乾燥陸地。',false];
      if(tool==='human'){
        if(tile.resident)return ['這格已有居民。',false];
        if(!s.population)s.foodStock+=STARTING_FOOD;
        tile.resident=true;s.population+=2;
      }else if(Object.hasOwn(OBJECTS,tool)){
        if(tile.building)return ['先選一格沒有建築的陸地。',false];
        tile.building=tool;
        if(dirty(tool))delete s.relocations[tool];
        recordCombos(s);
      }else return ['請選擇其他道具。',false];
    }
    s.stock[tool]--;
    if(!s.stock[tool])s.active='inspect';
    const message=isAnimalEgg(tool)?SPECIES[tile.animal]+' 孵化了！':tool==='human'?'兩位新居民來到星球！':itemView(s,tool)[0]+'已放置';
    return [message,true];
  }
  function cloudReward(s){return CLOUD_REWARDS[s.era];}
  function cloud(s) {
    if(!s.planet||s.result||s.effects.cloud>0)return 0;
    const reward=cloudReward(s);
    s.effects.cloud=8;s.effects.rain=7;s.stars+=reward;
    if(s.era>=2&&model(s).farms)gainResearch(s,2);
    s.carbon=Math.max(0,s.carbon-.65);
    return reward;
  }
  function claim(s,id) {
    const quest=QUESTS[id];
    if(!quest||s.result||s.quests.includes(id)||!questReady(s,id,model(s)))return false;
    s.quests.push(id);s.stars+=quest.reward;
    for(const [item,count] of Object.entries(quest.items))give(s,item,count);
    if(quest.restores){s.carbon=Math.max(0,s.carbon-14);s.health=Math.min(100,s.health+12);}
    return true;
  }
  function questReady(s,id,m){
    const quest=QUESTS[id];
    return Boolean(quest&&s.era>=quest.era&&(s.questTime[id]||0)>=quest.hold&&quest.ready(m,s));
  }
  function advanceQuests(s,dt,m,previousEra){
    QUESTS.forEach((quest,i)=>{
      if(s.era<quest.era||s.quests.includes(i))return;
      const elapsed=quest.era<=previousEra&&quest.ready(m,s)?(s.questTime[i]||0)+dt:0;
      s.questTime[i]=Math.min(quest.hold,elapsed);
    });
  }
  function postQuests(s){
    const incoming=[];
    if(s.result)return incoming;
    QUESTS.forEach((quest,i)=>{
      if(s.era>=quest.era&&!s.questPosted.includes(i)){
        s.questPosted.push(i);
        if(!s.quests.includes(i))incoming.push(i);
      }
    });
    return incoming;
  }
  function buildFactories(s){
    let built=null;
    const returned=[];
    for(const [type,factory] of Object.entries(FACTORIES)){
      const deadline=s.relocations[type];
      if(deadline ? s.elapsed<deadline : s.factories[type]||s.science<factory.science||s.elapsed<s.nextFactoryAt)continue;
      let target=null,best=-Infinity;
      s.tiles.forEach((tile,i)=>{
        if(tile.building)return;
        const ring=neighbors(i).map(n=>s.tiles[n]);
        const nearPeople=ring.some(t=>t.resident||t.building==='hut');
        const nearWater=ring.some(t=>wet(t.land));
        const nearForest=ring.filter(t=>woody(t.land)).length;
        const terrain=tile.land==='meadow'?16:tile.land==='rock'?14:['mountain','desert','tundra','volcano'].includes(tile.land)?12:tile.land==='coast'?8:woody(tile.land)?1:-10;
        const score=terrain+Number(nearPeople)*7+Number(nearWater)*(factory.preferWater?3:1)-nearForest*2-
          Number(tile.resident||tile.animal!=null)*15-(tile.land==='coast'&&s.carbon>=86?10:0);
        if(score>best){target=tile;best=score;}
      });
      if(!target)break;
      if(target.land==='rock'||target.land==='coast'||wet(target.land)||woody(target.land))target.land='meadow';
      target.building=type;
      s.factories[type]=true;
      if(deadline){
        delete s.relocations[type];
        s.stock[type]=Math.max(0,(s.stock[type]||0)-1);
        if(s.active===type&&!s.stock[type])s.active='shovel';
        returned.push(OBJECTS[type][0]);
      }else{
        built=OBJECTS[type][0];
        s.nextFactoryAt=s.elapsed+FACTORY_BUILD_GAP;
      }
    }
    return {built,returned};
  }
  const CRAFT = [
    [2,134,'farm',3],[2,155,'hut',1],[3,400,'hut',2],[3,433,'farm',1],
    [4,623,'hut',1],[6,1210,'solar',1],[6,1235,'wind',1],[6,1260,'recycle',1],[7,1500,'park',1]
  ];
  function tick(s,dt,realDt=dt){
    if(s.result)return [];
    const messages=[];
    const m=model(s);
    const previousEra=s.era;
    s.elapsed+=dt;
    s.realTime+=realDt;
    if(s.era>=1&&s.realTime>=s.market.nextDelivery)restock(s);
    s.stars+=m.income*dt;
    Object.keys(s.effects).forEach(key=>{s.effects[key]=Math.max(0,s.effects[key]-dt);});
    if(s.population){
      s.foodStock=Math.max(0,s.foodStock+(m.foodSupply-m.foodDemand)*dt/60);
      const hungry=m.foodDeficit&&s.foodStock===0;
      gainResearch(s,dt*(1+Math.min(.13,(m.food+m.huts)*.013))*(hungry?.85:1));
      const housingCapacity=4+m.huts*development(s.era).homes+m.food*3;
      const foodCapacity=Math.max(4,m.foodSupported);
      const capacity=Math.min(housingCapacity,foodCapacity);
      s.population+=Math.min(Math.max(0,capacity-s.population),dt*(.046+m.food*.004)*(hungry?.45:1));
    }
    if(s.era>=2&&!s.crafted['tool:'+s.era]){
      s.crafted['tool:'+s.era]=true;give(s,'axe');
      messages.push('居民送來了'+itemView(s,'axe')[0]+'，已放入道具欄。');
    }
    if(s.era>=5){
      const {built,returned}=buildFactories(s);
      if(built)messages.push('居民已在球面建成'+built+'，工廠開始排放。');
      if(returned.length)messages.push('改放時間已過，居民已重新建好'+returned.join('與')+'。');
    }
    CRAFT.forEach(([era,time,item,amount],i)=>{
      // Keep the saved craft IDs for existing solar, wind, recycling and park items.
      const id=i>=5?i+2:i;
      if(s.era>=era&&s.science>=time&&!s.crafted[id]){
        s.crafted[id]=true;give(s,item,amount);messages.push('居民製作了 '+amount+' 件'+itemView(s,item)[0]+'，已存入道具欄。');
      }
    });
    s.carbon=clamp(s.carbon+(m.net*CARBON_RATE)*dt,0,170);
    const damage=Math.max(0,s.carbon-34)*.002;
    const recovery=s.carbon<24?.027:0;
    s.health=clamp(s.health+dt*(recovery-damage),0,100);
    s.lowest=Math.min(s.lowest,s.health);
    s.tiles.forEach((tile,i)=>{
      if(!woody(tile.land))return;
      const nearby=neighbors(i).map(n=>s.tiles[n]);
      const factories=nearby.filter(t=>dirty(t.building)).length;
      const growth=(nearby.some(t=>t.land==='river')?.006:.003)*(s.effects.grow>0?3:1);
      tile.growth=clamp((tile.growth||.3)+dt*(growth-factories*.011-(s.carbon>103?.006:0)),.001,1);
      if(tile.growth<=.001){tile.land='meadow';messages.push('污染讓一格森林枯萎了。');}
    });
    const updated=model(s);
    recordCombos(s,updated.combos);
    advanceQuests(s,dt,updated,previousEra);
    if(s.health<=0)s.result='loss';
    else if(s.era>=7&&updated.goals.every(Boolean))s.result='win';
    return messages;
  }
  return {COLS,ROWS,ERAS,PLANET_EGGS,LAND,SPECIAL_LANDS,OBJECTS,FACTORY_COUNT,COMBOS,SPECIES,SPECIES_HABITATS,JOURNAL_NOTES,ITEMS,CONSUMABLES,SHOP,QUESTS,clamp,neighbors,fresh,restore,drawPlanetEgg,model,research,eraGoals,populationGoal,buildingGoals,development,itemView,flooded,dirty,factoryInfo,factoryOverview,beginFactoryQuiz,checkFactoryQuiz,cancelFactoryQuiz,convertFactory,terrainUnlocked,advanceEra,products,stockLeft,shop,useItem,place,isAnimalEgg,speciesInfo,habitatProgress,interactAnimal,cloudReward,cloud,claim,questReady,postQuests,tick};
})();
