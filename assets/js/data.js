// Museum content, spatial metadata, stations (S1-S5), explorations (X1-X8),
// 21 collectable exhibits, 4 paper-plane guided tours, and waypoint navigation graph.

export const MUSEUM_INFO = {
  school: '大埔舊墟公立學校',
  name: '六樓童話科學館',
  subtitle: '3D 虛擬科學展館',
  spawn: { x: 0, y: 1.65, z: 16.4, yaw: 0, pitch: -0.02 }
};

export const ROOMS = [
  { id: 'lobby', name: '六樓升降機大堂', short: '6F 升降機大堂', minX: -6.2, maxX: 6.2, minZ: 10.0, maxZ: 19.5 },
  { id: 'central', name: '中央科學大堂', short: '中央科學大堂', minX: -12.0, maxX: 12.0, minZ: -14.0, maxZ: 10.0 },
  { id: 'dragon', name: '巨龍骨架廳', short: '巨龍骨架廳', minX: -14.5, maxX: 14.5, minZ: -32.5, maxZ: -14.0 },
  { id: 'animal', name: '動物生態廳', short: '動物生態廳', minX: -30.5, maxX: -12.0, minZ: -12.5, maxZ: 10.5 },
  { id: 'botanical', name: '植物溫室廳', short: '植物溫室廳', minX: 12.0, maxX: 30.5, minZ: -12.5, maxZ: 10.5 }
];

export const STATIONS = [
  {
    code: 'S1',
    name: 'S1 能源小偵探',
    hall: '中央科學大堂',
    exhibitId: 's1_energy',
    summary: '認識風能與太陽能等再生能源如何轉換成電力。',
    mission: '觀察風力發電機的葉片和太陽能板，找一找乾淨能源的來源！'
  },
  {
    code: 'S2',
    name: 'S2 隔熱小專家',
    hall: '中央科學大堂',
    exhibitId: 's2_insulation',
    summary: '比較木材、隔熱綿與金屬玻璃的導熱快慢。',
    mission: '比較測試屋三面牆的溫度計讀數，找出最能阻隔熱力的物料！'
  },
  {
    code: 'S3',
    name: 'S3 水循環小工程師',
    hall: '動物生態廳',
    exhibitId: 's3_water',
    summary: '探索蒸發、凝結、降水與匯流的自然水循環過程。',
    mission: '沿著海洋、白雲、高山和河流，追蹤一滴水在地球上的旅程！'
  },
  {
    code: 'S4',
    name: 'S4 氣象小預報員',
    hall: '植物溫室廳',
    exhibitId: 's4_weather',
    summary: '運用風速計、風向標與雨量筒觀測每日天氣變化。',
    mission: '觀察轉動的風杯和百葉箱，學習氣象員如何記錄天氣數據！'
  },
  {
    code: 'S5',
    name: 'S5 植物小園丁',
    hall: '植物溫室廳',
    exhibitId: 's5_gardener',
    summary: '了解陽光、水分、空氣與土壤對植物茁壯成長的重要。',
    mission: '細看溫室種植台中的幼苗和土壤分層，認識植物生長的條件！'
  }
];

export const EXPLORATIONS = [
  {
    code: 'X1',
    name: 'X1 菊石密碼',
    hall: '巨龍骨架廳',
    exhibitId: 'ammonite',
    mission: '細心觀察菊石化石螺旋狀的外殼，數一數它的螺紋，找出古代海洋生物的秘密！'
  },
  {
    code: 'X2',
    name: 'X2 海龜救援',
    hall: '動物生態廳',
    exhibitId: 'ocean_guard',
    mission: '閱讀海洋守護展板，找出三個能在日常生活中保護海龜與海洋的方法！'
  },
  {
    code: 'X3',
    name: 'X3 植物生長偵探',
    hall: '植物溫室廳',
    exhibitId: 'hibiscus_flower',
    mission: '觀察扶桑花的花瓣與雄蕊，並留意旁邊的葉片和松果，探索植物繁殖的奧秘！'
  },
  {
    code: 'X4',
    name: 'X4 龍骨拼圖',
    hall: '巨龍骨架廳',
    exhibitId: 'triceratops',
    mission: '觀察三角龍頭骨上的三隻角和寬大頸盾，想想牠們怎樣保護自己！'
  },
  {
    code: 'X5',
    name: 'X5 光影科學家',
    hall: '中央科學大堂',
    exhibitId: 'x5_prism',
    mission: '看看白色光線穿過三稜鏡後，怎樣折射成美麗的七色光譜！'
  },
  {
    code: 'X6',
    name: 'X6 昆蟲探險家',
    hall: '動物生態廳',
    exhibitId: 'insects',
    mission: '數一數昆蟲標本有多少對腳，並辨認牠們的頭、胸、腹三個部分！'
  },
  {
    code: 'X7',
    name: 'X7 生物分類大師',
    hall: '動物生態廳',
    exhibitId: 'taxonomy',
    mission: '比較展櫃中不同動物的特徵，分辨哺乳類、鳥類、爬蟲類和魚類！'
  },
  {
    code: 'X8',
    name: 'X8 科學小記者',
    hall: '中央科學大堂',
    exhibitId: 'x8_reporter',
    mission: '站在小記者播報台前，回顧今天最令你驚喜的科學展品，準備和同學分享！'
  }
];

export const EXHIBITS = [
  {
    id: 'brachiosaurus',
    name: '泰坦巨龍（無畏龍）骨架',
    shortName: '泰坦巨龍（無畏龍）',
    hall: '中央科學大堂',
    category: '化石與標本',
    modelType: 'brachiosaurus',
    pos: { x: 0, y: 0, z: -2.0 },
    viewPos: { x: 0, z: 3.4 },
    frontDir: { x: -0.343, z: 0.939 },
    showcaseDir: { x: 0.48, z: 0.88 },
    isLongProfile: true,
    collider: { halfX: 2.75, halfZ: 2.75 },
    tags: ['中央鎮館之寶', '泰坦巨龍類', '植食恐龍', '真實化石掃描', '巨龍尋蹤'],
    description: '泰坦巨龍（無畏龍）屬於泰坦巨龍類植食性恐龍，是地球歷史上體型最龐大的陸地動物之一，全身長度超過 26 米，相當於兩輛雙層巴士首尾相接！展廳中這座立體模型是根據真實恐龍化石骨架進行 3D 掃描重建而成的。',
    funFact: '「無畏龍」（Dreadnoughtus）這個名字意思是「無所畏懼」，因為牠體型巨大得幾乎沒有天敵！',
    boardLines: ['分類：泰坦巨龍類（植食性恐龍）', '體長：超過 26 米，史上最大陸地動物之一', '模型：根據真實恐龍化石骨架 3D 掃描製作']
  },
  {
    id: 'triceratops',
    name: '三角龍骨架',
    shortName: '三角龍骨架',
    hall: '巨龍骨架廳',
    category: '探索點',
    explorationCode: 'X4',
    modelType: 'triceratops',
    pos: { x: -8.2, y: 0, z: -25.8 },
    viewPos: { x: -4.4, z: -24.2 },
    frontDir: { x: 0.497, z: 0.868 },
    showcaseDir: { x: 0.93, z: 0.37 },
    isLongProfile: true,
    collider: { halfX: 2.1, halfZ: 1.7 },
    tags: ['X4 龍骨拼圖', '角龍類', '白堊紀', '化石大探險'],
    description: '三角龍生活在白堊紀晚期，頭上長有兩隻長額角和一隻鼻角，後方還有一片堅硬的骨質頸盾。這副威武的「頭盔」不但能幫助牠抵禦掠食者，也能調節體溫和向同伴傳遞訊號。',
    funFact: '三角龍的頭骨幾乎佔了牠整個身體長度的三分之一！',
    mission: '觀察三角龍頭骨上的三隻角和寬大頸盾，想想牠們怎樣保護自己！',
    boardLines: ['任務：X4 龍骨拼圖', '特徵：三隻角與寬大骨質頸盾', '食性：以低矮蕨類和灌木為食']
  },
  {
    id: 'ammonite',
    name: '菊石化石',
    shortName: '菊石化石',
    hall: '巨龍骨架廳',
    category: '探索點',
    explorationCode: 'X1',
    modelType: 'ammonite',
    pos: { x: 0, y: 0, z: -28.6 },
    viewPos: { x: 0, z: -25.2 },
    frontDir: { x: 0, z: 1 },
    showcaseDir: { x: 0.56, z: 0.83 },
    collider: { halfX: 1.3, halfZ: 1.1 },
    tags: ['X1 菊石密碼', '海洋化石', '螺旋外殼', '化石大探險'],
    description: '菊石是遠古海洋中的頭足類動物，與今天的魷魚和鸚鵡螺是遠房親戚。牠們螺旋形的外殼內部分隔成許多小氣室，透過調節氣室內的氣體和水分，就能像小小潛水艇般自由上浮或下潛。',
    funFact: '科學家常利用菊石化石來判斷地層的年代，因此牠被稱為「指準化石」！',
    mission: '細心觀察菊石化石螺旋狀的外殼，數一數它的螺紋，找出古代海洋生物的秘密！',
    boardLines: ['任務：X1 菊石密碼', '結構：螺旋外殼與浮力氣室', '棲息：中生代遠古海洋']
  },
  {
    id: 'ichthyosaur',
    name: '魚龍化石',
    shortName: '魚龍化石',
    hall: '巨龍骨架廳',
    category: '化石與標本',
    modelType: 'ichthyosaur',
    pos: { x: 8.2, y: 0, z: -25.8 },
    viewPos: { x: 4.4, z: -24.2 },
    frontDir: { x: 0.9, z: 0.435 },
    showcaseDir: { x: 0.5, z: 0.866 },
    isLongProfile: true,
    collider: { halfX: 2.1, halfZ: 1.6 },
    tags: ['海洋爬蟲類', '流線身軀', '化石大探險'],
    description: '魚龍的外形酷似現代的海豚，但其實牠是生活在恐龍時代的海洋爬蟲類。流線型的身體、寬大的鰭肢與新月形尾鰭讓牠成為出色的游泳健將，牠的大眼睛更有助在幽暗深海中尋找獵物。',
    funFact: '魚龍不是魚，牠需要定期游到海面呼吸空氣！',
    boardLines: ['分類：中生代海洋爬蟲類', '特徵：流線型身軀與特大眼眶', '習性：在海中高速追捕魚類與菊石']
  },
  {
    id: 'dino_egg',
    name: '龍蛋化石',
    shortName: '龍蛋化石',
    hall: '巨龍骨架廳',
    category: '化石與標本',
    modelType: 'dino_egg',
    pos: { x: -8.6, y: 0, z: -18.6 },
    viewPos: { x: -5.4, z: -18.6 },
    frontDir: { x: 1, z: 0 },
    showcaseDir: { x: 0.82, z: -0.57 },
    collider: { halfX: 1.25, halfZ: 1.25 },
    tags: ['恐龍繁殖', '巢穴化石', '巨龍尋蹤'],
    description: '恐龍和鳥類、龜類一樣都是卵生動物，會把蛋產在溫暖的泥沙巢穴中孵化。這些呈橢圓形排列的龍蛋化石，經過數千萬年的礦物質滲入而變成岩石，幫助科學家認識恐龍如何照顧幼龍。',
    funFact: '龍蛋外殼上有肉眼幾乎看不見的微小氣孔，讓蛋內的恐龍寶寶可以呼吸！',
    boardLines: ['發現：成窩排列的橢圓龍蛋', '結構：堅硬碳酸鈣蛋殼與透氣微孔', '意義：揭示恐龍築巢與育幼行為']
  },
  {
    id: 'dino_claw',
    name: '龍爪化石',
    shortName: '龍爪化石',
    hall: '巨龍骨架廳',
    category: '化石與標本',
    modelType: 'dino_claw',
    pos: { x: 8.6, y: 0, z: -18.6 },
    viewPos: { x: 5.4, z: -18.6 },
    frontDir: { x: -1, z: 0 },
    showcaseDir: { x: -0.82, z: -0.57 },
    collider: { halfX: 1.25, halfZ: 1.25 },
    tags: ['恐龍肢骨', '防禦與抓握', '巨龍尋蹤'],
    description: '這枚彎曲而強壯的龍爪化石，展示了恐龍足部與前肢的演化智慧。不同種類的恐龍擁有不同形狀的爪子：有的用來穩固抓地支撐龐大身軀，有的用來撥開樹枝、挖掘泥土或保護自己。',
    funFact: '活著的恐龍在骨質爪芯外面，還會包覆一層像指甲般堅韌的角質鞘！',
    boardLines: ['形狀：弧形強壯骨爪', '功能：抓地平衡、覓食與防禦', '觀察：留意爪側的血管凹槽']
  },
  {
    id: 'turtle_skull',
    name: '蠵龜頭骨',
    shortName: '蠵龜頭骨',
    hall: '動物生態廳',
    category: '化石與標本',
    modelType: 'turtle_skull',
    pos: { x: -17.8, y: 0, z: -8.2 },
    viewPos: { x: -17.8, z: -5.0 },
    frontDir: { x: 0, z: 1 },
    showcaseDir: { x: -0.59, z: 0.81 },
    collider: { halfX: 1.15, halfZ: 1.15 },
    tags: ['海龜救援隊', '骨骼結構', '海洋生物'],
    description: '蠵龜又稱紅海龜，頭骨特別寬大厚實，配有一張堅硬而沒有牙齒的角質喙嘴。強健的下顎肌肉讓牠能輕易咬碎螃蟹、海膽和貝殼類的硬殼，是大海裡出色的「硬殼美食家」。',
    funFact: '海龜雖然沒有牙齒，但喙邊鋒利得像剪刀一樣！',
    boardLines: ['特徵：寬大頭骨與強健角質喙', '食性：貝類、蟹類、海膽與水母', '知識：透過頭骨形狀可推測食性']
  },
  {
    id: 'sea_turtle',
    name: '蠵龜',
    shortName: '蠵龜',
    hall: '動物生態廳',
    category: '化石與標本',
    modelType: 'sea_turtle',
    pos: { x: -25.4, y: 0, z: -1.2 },
    viewPos: { x: -21.8, z: -1.2 },
    frontDir: { x: 1, z: 0 },
    showcaseDir: { x: 0.77, z: -0.64 },
    isLongProfile: true,
    collider: { halfX: 1.8, halfZ: 1.8 },
    tags: ['海龜救援隊', '瀕危物種', '海洋爬蟲類'],
    description: '蠵龜擁有流線型紅褐色背甲與宛如船槳般修長的前鰭，能在遼闊的大洋中長途遷徙數千公里。每逢繁殖季節，雌性海龜會憑藉地球磁場的指引，回到自己當年出生的沙灘上產卵。',
    funFact: '海龜流「眼淚」並不是傷心，而是透過鹽腺排出體內多餘的鹽分！',
    boardLines: ['外型：流線背甲與槳狀前鰭', '習性：長途海洋遷徙，回原生沙灘產卵', '保育：受香港及國際法例保護']
  },
  {
    id: 'ocean_guard',
    name: '海洋守護展板',
    shortName: '海洋守護展板',
    hall: '動物生態廳',
    category: '探索點',
    explorationCode: 'X2',
    modelType: 'ocean_guard',
    pos: { x: -26.0, y: 0, z: -8.8 },
    viewPos: { x: -24.2, z: -5.6 },
    frontDir: { x: 0, z: 1 },
    showcaseDir: { x: 0.34, z: 0.94 },
    collider: { halfX: 1.8, halfZ: 0.9 },
    tags: ['X2 海龜救援', '海龜救援隊', '環保行動'],
    description: '飄浮在海面上的透明膠袋十分像水母，容易令海龜誤食而受傷，棄置的漁網也可能纏住牠們的鰭肢。只要我們減少使用即棄塑膠、妥善回收垃圾並參與淨灘行動，每位同學都能成為海洋守護小英雄！',
    funFact: '香港南丫島深灣沙灘是珍貴的綠海龜產卵地，每年繁殖期都會封灘保護！',
    mission: '閱讀海洋守護展板，找出三個能在日常生活中保護海龜與海洋的方法！',
    boardLines: ['任務：X2 海龜救援', '行動 1：自備水樽與環保袋，減少膠袋', '行動 2：到海灘遊玩時「自己垃圾自己帶走」']
  },
  {
    id: 'insects',
    name: '昆蟲標本櫃',
    shortName: '昆蟲標本櫃',
    hall: '動物生態廳',
    category: '探索點',
    explorationCode: 'X6',
    modelType: 'insects',
    pos: { x: -15.2, y: 0, z: 6.4 },
    viewPos: { x: -15.8, z: 3.3 },
    collider: { halfX: 1.35, halfZ: 1.1 },
    tags: ['X6 昆蟲探險家', '節肢動物', '生態觀察'],
    description: '昆蟲是地球上種類最豐富的動物群體，成蟲的身體都分為頭、胸、腹三個部分，並長有三對（共六隻）足和一對觸角。像蝴蝶的彩翅與獨角仙堅硬的外骨骼，都是牠們在大自然中生存的巧妙裝備。',
    funFact: '蜘蛛有八隻腳，所以牠不是昆蟲，而是蛛形綱動物喔！',
    mission: '數一數昆蟲標本有多少對腳，並辨認牠們的頭、胸、腹三個部分！',
    boardLines: ['任務：X6 昆蟲探險家', '特徵：頭、胸、腹三部分 + 六隻腳', '標本：彩蝶與獨角仙放大模型']
  },
  {
    id: 'taxonomy',
    name: '生物分類展櫃',
    shortName: '生物分類展櫃',
    hall: '動物生態廳',
    category: '探索點',
    explorationCode: 'X7',
    modelType: 'taxonomy',
    pos: { x: -26.8, y: 0, z: 5.2 },
    viewPos: { x: -23.6, z: 3.6 },
    collider: { halfX: 1.3, halfZ: 1.5 },
    tags: ['X7 生物分類大師', '脊椎動物', '科學分類'],
    description: '科學家根據動物的身體結構、體溫調節與繁殖方式，把脊椎動物分成魚類、兩棲類、爬蟲類、鳥類和哺乳類五大群組。學會觀察羽毛、鱗片、鰓或毛髮等特徵，就能快速幫大自然裡的朋友分門別類！',
    funFact: '蝙蝠雖然會飛，但牠長有毛髮並以乳汁哺育幼崽，所以是哺乳類！',
    mission: '比較展櫃中不同動物的特徵，分辨哺乳類、鳥類、爬蟲類和魚類！',
    boardLines: ['任務：X7 生物分類大師', '魚類：用鰓呼吸｜鳥類：長羽毛產卵', '哺乳類：有毛髮哺乳｜爬蟲類：乾鱗甲']
  },
  {
    id: 'hibiscus_leaf',
    name: '扶桑的葉',
    shortName: '扶桑的葉',
    hall: '植物溫室廳',
    category: '化石與標本',
    modelType: 'hibiscus_leaf',
    pos: { x: 18.0, y: 0, z: -7.8 },
    viewPos: { x: 18.0, z: -4.6 },
    frontDir: { x: 0, z: 1 },
    showcaseDir: { x: 0.59, z: 0.81 },
    collider: { halfX: 1.3, halfZ: 1.2 },
    tags: ['植物生長偵探', '光合作用', '植物構造'],
    description: '扶桑（又稱大紅花）的葉片呈卵形，邊緣有明顯的鋸齒，表面光滑翠綠。葉片就像植物的「太陽能廚房」，裡面的葉綠素能吸收陽光，把水和二氧化碳製造成植物成長所需的養分，同時釋出氧氣！',
    funFact: '葉背有許多微小的「氣孔」，負責讓植物吸收空氣與蒸散水分！',
    boardLines: ['特徵：卵形葉片、邊緣呈鋸齒狀', '功用：吸收陽光進行光合作用', '觀察：細看葉脈如何輸送水分']
  },
  {
    id: 'hibiscus_flower',
    name: '扶桑花',
    shortName: '扶桑花',
    hall: '植物溫室廳',
    category: '探索點',
    explorationCode: 'X3',
    modelType: 'hibiscus_flower',
    pos: { x: 25.4, y: 0, z: -1.0 },
    viewPos: { x: 21.8, z: -1.0 },
    frontDir: { x: -1, z: 0 },
    showcaseDir: { x: -0.77, z: 0.64 },
    collider: { halfX: 1.7, halfZ: 1.7 },
    tags: ['X3 植物生長偵探', '植物生長偵探', '開花植物'],
    description: '扶桑花擁有五片鮮豔寬大的花瓣，花心伸出一根長長的花柱，頂端綴滿金黃色花粉。鮮明的花色和香甜花蜜能吸引蝴蝶與蜜蜂前來採蜜，順道幫花朵傳播花粉，讓植物得以結果繁殖。',
    funFact: '每朵扶桑花通常只在清晨綻放，到傍晚就會悄悄閉合，但整棵樹幾乎全年都有新花接力盛開！',
    mission: '觀察扶桑花的花瓣與雄蕊，並留意旁邊的葉片和松果，探索植物繁殖的奧秘！',
    boardLines: ['任務：X3 植物生長偵探', '構造：五片大花瓣與長伸雄蕊柱', '作用：吸引昆蟲協助傳粉繁殖']
  },
  {
    id: 'pinecone',
    name: '松果',
    shortName: '松果',
    hall: '植物溫室廳',
    category: '化石與標本',
    modelType: 'pinecone',
    pos: { x: 17.8, y: 0, z: 6.0 },
    viewPos: { x: 17.8, z: 2.8 },
    frontDir: { x: 0, z: -1 },
    showcaseDir: { x: 0.59, z: -0.81 },
    collider: { halfX: 1.25, halfZ: 1.25 },
    tags: ['植物生長偵探', '裸子植物', '種子傳播'],
    description: '松果是松樹用來保護種子的天然「鎧甲」，由許多木質鱗片按優美的螺旋規律層層排列而成。神奇的是，松果會感應空氣濕度：天氣乾燥時鱗片會打開讓帶翅種子隨風飄散，下雨潮濕時則會緊緊閉合保護種子！',
    funFact: '把乾燥張開的松果放進清水中浸一會兒，鱗片竟然會慢慢合起來！',
    boardLines: ['植物：松樹（裸子植物）', '奧秘：乾燥張開、潮濕閉合保護種子', '觀察：留意木質鱗片的螺旋排列']
  },
  {
    id: 's1_energy',
    name: 'S1 能源小偵探',
    shortName: 'S1 能源小偵探',
    hall: '中央科學大堂',
    category: '科學站',
    stationCode: 'S1',
    modelType: 's1_energy',
    pos: { x: -8.8, y: 0, z: 6.2 },
    viewPos: { x: -5.8, z: 4.8 },
    collider: { halfX: 1.8, halfZ: 1.6 },
    tags: ['S1 科學站', '再生能源', '風能與太陽能'],
    description: '歡迎來到能源小偵探站！風力發電機利用流動的空氣推動葉片旋轉發電，太陽能板則直接將陽光轉換成電能。這些再生能源清潔環保又不會耗盡，是減緩氣候變化的重要好幫手。',
    funFact: '隨手關燈和調校冷氣至攝氏 25.5 度，每天都能節省大量電力！',
    mission: '觀察風力發電機的葉片和太陽能板，找一找乾淨能源的來源！',
    boardLines: ['科學站 S1：能源小偵探', '風力發電：動能 → 電能', '太陽能板：光能 → 電能，零廢氣']
  },
  {
    id: 's2_insulation',
    name: 'S2 隔熱小專家',
    shortName: 'S2 隔熱小專家',
    hall: '中央科學大堂',
    category: '科學站',
    stationCode: 'S2',
    modelType: 's2_insulation',
    pos: { x: 8.8, y: 0, z: 6.2 },
    viewPos: { x: 5.8, z: 4.8 },
    collider: { halfX: 1.8, halfZ: 1.6 },
    tags: ['S2 科學站', '熱傳導', '綠色建築'],
    description: '在炎熱的夏天，為什麼有些房子特別涼快？不同物料的導熱能力各有不同：金屬導熱最快，而木材與多孔隔熱綿因為困住了大量靜止空氣，能有效減慢熱力傳入室內，讓建築物更節能舒適。',
    funFact: '保溫壺裡面的真空夾層幾乎沒有空氣分子，所以能長時間保持飲品冷熱！',
    mission: '比較測試屋三面牆的溫度計讀數，找出最能阻隔熱力的物料！',
    boardLines: ['科學站 S2：隔熱小專家', '良導體：金屬（導熱快）', '不良導體：隔熱綿、木材、靜止空氣']
  },
  {
    id: 's3_water',
    name: 'S3 水循環小工程師',
    shortName: 'S3 水循環小工程師',
    hall: '動物生態廳',
    category: '科學站',
    stationCode: 'S3',
    modelType: 's3_water',
    pos: { x: -20.6, y: 0, z: 7.2 },
    viewPos: { x: -20.6, z: 3.8 },
    collider: { halfX: 2.0, halfZ: 1.5 },
    tags: ['S3 科學站', '水循環', '地球科學'],
    description: '地球上的水一直在不停旅行！太陽照暖海洋和湖泊，水「蒸發」成看不見的水蒸氣升上高空，遇冷後「凝結」成小水滴聚成雲朵，累積夠重便化作雨水「降落」山川，再沿河流匯回大海。',
    funFact: '你今天喝的一杯水，可能億萬年前也曾被恐龍喝過呢！',
    mission: '沿著海洋、白雲、高山和河流，追蹤一滴水在地球上的旅程！',
    boardLines: ['科學站 S3：水循環小工程師', '步驟：蒸發 → 凝結成雲 → 降水 → 匯流', '珍惜食水：每一滴淡水都得來不易']
  },
  {
    id: 's4_weather',
    name: 'S4 氣象小預報員',
    shortName: 'S4 氣象小預報員',
    hall: '植物溫室廳',
    category: '科學站',
    stationCode: 'S4',
    modelType: 's4_weather',
    pos: { x: 26.0, y: 0, z: 6.5 },
    viewPos: { x: 23.0, z: 4.2 },
    collider: { halfX: 1.8, halfZ: 1.6 },
    tags: ['S4 科學站', '天氣觀測', '氣象儀器'],
    description: '氣象學家每天借助各種儀器監測大氣變化：三杯式風速計轉得越快代表風力越強，風向標指出風吹來的方向，雨量筒量度降雨毫米數，而白色百葉箱則為溫度計遮擋陽光直射，測出準確氣溫。',
    funFact: '香港天文台在 1883 年成立，每天為市民提供天氣預報和風暴警告！',
    mission: '觀察轉動的風杯和百葉箱，學習氣象員如何記錄天氣數據！',
    boardLines: ['科學站 S4：氣象小預報員', '儀器：風速計、風向標、百葉箱、雨量筒', '觀察：綜合數據就能預報晴雨變化']
  },
  {
    id: 's5_gardener',
    name: 'S5 植物小園丁',
    shortName: 'S5 植物小園丁',
    hall: '植物溫室廳',
    category: '科學站',
    stationCode: 'S5',
    modelType: 's5_gardener',
    pos: { x: 26.0, y: 0, z: -8.2 },
    viewPos: { x: 23.0, z: -5.6 },
    collider: { halfX: 1.9, halfZ: 1.6 },
    tags: ['S5 科學站', '植物種植', '溫室栽培'],
    description: '小小種子要長成健壯植物，需要陽光、適量水分、流通空氣和肥沃土壤四大要素。溫室能保持溫暖濕潤的小氣候，而土壤底層的碎石與腐殖土能幫助排水和提供礦物質，讓植物根部健康呼吸。',
    funFact: '植物具有「向光性」，莖和葉會慢慢向有陽光的方向彎曲生長！',
    mission: '細看溫室種植台中的幼苗和土壤分層，認識植物生長的條件！',
    boardLines: ['科學站 S5：植物小園丁', '四大要素：陽光、水分、空氣、養分', '小貼士：澆水要適量，避免積水爛根']
  },
  {
    id: 'x5_prism',
    name: '三稜鏡光影實驗台',
    shortName: '光影三稜鏡',
    hall: '中央科學大堂',
    category: '探索點',
    explorationCode: 'X5',
    modelType: 'x5_prism',
    pos: { x: -8.8, y: 0, z: -10.2 },
    viewPos: { x: -6.2, z: -7.8 },
    collider: { halfX: 1.5, halfZ: 1.3 },
    tags: ['X5 光影科學家', '光的色散', '七色光譜'],
    description: '看起來純白的陽光，其實是由紅、橙、黃、綠、藍、靛、紫七種色光混合而成的！當白光射進透明玻璃三稜鏡時，不同色光的折射角度略有差異，就會展開成為一道絢麗的彩虹光譜。',
    funFact: '雨後天空出現彩虹，就是空氣中無數小水滴把陽光當成三稜鏡折射出來的！',
    mission: '看看白色光線穿過三稜鏡後，怎樣折射成美麗的七色光譜！',
    boardLines: ['任務：X5 光影科學家', '現象：白光經三稜鏡色散成七色光', '原理：不同色光在玻璃中的折射角不同']
  },
  {
    id: 'x8_reporter',
    name: '科學小記者播報台',
    shortName: '科學小記者台',
    hall: '中央科學大堂',
    category: '探索點',
    explorationCode: 'X8',
    modelType: 'x8_reporter',
    pos: { x: 8.8, y: 0, z: -10.2 },
    viewPos: { x: 6.2, z: -7.8 },
    collider: { halfX: 1.5, halfZ: 1.3 },
    tags: ['X8 科學小記者', '科學傳播', '參觀分享'],
    description: '科學發現除了細心觀察和動手實驗，還要懂得用清晰有趣的語言和大家分享！站在「六樓童話科學館」小記者播報台前，試著像新聞主播般介紹你今天最喜愛的展品和學到的科學小知識吧。',
    funFact: '善用「觀察到了甚麼？」「為甚麼會這樣？」「生活中有甚麼應用？」三個問題，就能寫出精彩科學報導！',
    mission: '站在小記者播報台前，回顧今天最令你驚喜的科學展品，準備和同學分享！',
    boardLines: ['任務：X8 科學小記者', '步驟：觀察 → 記錄 → 向同學分享發現', '口號：大埔舊墟小小科學家，出發！']
  }
];

export const EXHIBIT_MAP = Object.fromEntries(EXHIBITS.map((e) => [e.id, e]));

// Paper-plane guided tours: 4 routes x 3 stops each (exact names from SPEC.md)
export const TOURS = [
  {
    id: 'tour_01',
    code: '01',
    name: '化石大探險',
    subtitle: '穿越中生代，尋找陸地與海洋的遠古化石',
    accent: '#c97b2b',
    stops: [
      {
        exhibitId: 'triceratops',
        label: '三角龍骨架',
        narration: '我們來到第一站「三角龍骨架」！看那三隻威武的長角和巨大的骨質頸盾，牠正是白堊紀晚期的草食守護者。'
      },
      {
        exhibitId: 'ammonite',
        label: '菊石化石',
        narration: '第二站是「菊石化石」！螺旋狀外殼裡面藏著許多氣室，讓這種遠古海洋動物可以像潛水艇般自由浮沉。'
      },
      {
        exhibitId: 'ichthyosaur',
        label: '魚龍化石',
        narration: '終點站「魚龍化石」！牠外型像海豚，卻是恐龍時代的海洋爬蟲類，擁有超大的眼睛和飛快的泳速。'
      }
    ],
    congrats: '太棒了！你跟著紙燕完成了「01 化石大探險」，成為小小古生物學家！'
  },
  {
    id: 'tour_02',
    code: '02',
    name: '海龜救援隊',
    subtitle: '認識海洋旅人蠵龜，一起守護蔚藍大海',
    accent: '#1d8a99',
    stops: [
      {
        exhibitId: 'turtle_skull',
        label: '蠵龜頭骨',
        narration: '第一站來到「蠵龜頭骨」！蠵龜沒有牙齒，卻有厚實頭骨和鋒利的角質喙嘴，可以輕鬆咬開貝類和螃蟹的硬殼。'
      },
      {
        exhibitId: 'sea_turtle',
        label: '蠵龜',
        narration: '第二站是優美游動的「蠵龜」！流線型背甲和長長的槳狀前鰭，陪牠在汪洋大海中橫越數千公里。'
      },
      {
        exhibitId: 'ocean_guard',
        label: '海洋守護展板',
        narration: '終點站「海洋守護展板」！只要減少使用即棄膠袋、把垃圾帶走，我們就能守護海龜和所有海洋生命！'
      }
    ],
    congrats: '恭喜你完成「02 海龜救援隊」導賞！感謝你加入守護海洋的行列！'
  },
  {
    id: 'tour_03',
    code: '03',
    name: '植物生長偵探',
    subtitle: '走進陽光滿溢的溫室，細看葉片、花朵與松果',
    accent: '#2f8c56',
    stops: [
      {
        exhibitId: 'hibiscus_leaf',
        label: '扶桑的葉',
        narration: '第一站是「扶桑的葉」！翠綠帶鋸齒的葉片是植物的太陽能廚房，每天吸收陽光為植物製造養分。'
      },
      {
        exhibitId: 'hibiscus_flower',
        label: '扶桑花',
        narration: '第二站「扶桑花」！火紅的花瓣配上長長的花蕊，吸引蝴蝶與蜜蜂前來幫忙傳播花粉。'
      },
      {
        exhibitId: 'pinecone',
        label: '松果',
        narration: '終點站「松果」！乾燥時鱗片會展開放飛種子，潮濕下雨時則會合上保護種子，真是大自然的智慧！'
      }
    ],
    congrats: '出色！你完成了「03 植物生長偵探」導賞，解開了植物成長的奧秘！'
  },
  {
    id: 'tour_04',
    code: '04',
    name: '巨龍尋蹤',
    subtitle: '從中央巨龍出發，追尋龍蛋與龍爪的蹤跡',
    accent: '#8a5a3b',
    stops: [
      {
        exhibitId: 'brachiosaurus',
        label: '泰坦巨龍（無畏龍）',
        narration: '第一站是大堂中央的「泰坦巨龍（無畏龍）」！牠是體長超過 26 米的泰坦巨龍類巨獸，這座展品更是根據真實化石骨架掃描而成！'
      },
      {
        exhibitId: 'dino_egg',
        label: '龍蛋化石',
        narration: '第二站我們來到巨龍骨架廳的「龍蛋化石」！整齊排在巢穴裡的龍蛋，見證了恐龍媽媽細心築巢的故事。'
      },
      {
        exhibitId: 'dino_claw',
        label: '龍爪化石',
        narration: '終點站「龍爪化石」！彎曲堅實的骨爪能幫助恐龍牢牢抓地、撥開枝葉或保護自己。'
      }
    ],
    congrats: '精彩萬分！你完成了「04 巨龍尋蹤」導賞，成功追蹤遠古巨龍的足跡！'
  }
];

// Waypoint graph for smooth obstacle-free paper-plane & multi-room navigation.
export const NAV_NODES = {
  lobby_center: { x: 0, z: 14.2 },
  door_south: { x: 0, z: 11.4 },
  door_north: { x: 0, z: 8.2 },
  central_s: { x: 0, z: 4.5 },
  central_sw: { x: -5.4, z: 4.5 },
  central_se: { x: 5.4, z: 4.5 },
  central_w: { x: -6.2, z: -1.0 },
  central_e: { x: 6.2, z: -1.0 },
  central_nw: { x: -5.8, z: -7.5 },
  central_ne: { x: 5.8, z: -7.5 },
  central_n: { x: 0, z: -8.6 },

  arch_dragon_s: { x: 0, z: -12.2 },
  arch_dragon_n: { x: 0, z: -16.0 },
  dragon_mid: { x: 0, z: -19.2 },
  dragon_far: { x: 0, z: -24.2 },
  dragon_w: { x: -4.8, z: -21.5 },
  dragon_e: { x: 4.8, z: -21.5 },

  arch_animal_e: { x: -10.2, z: -1.0 },
  arch_animal_w: { x: -14.2, z: -1.0 },
  animal_center: { x: -18.5, z: -1.0 },
  animal_n: { x: -20.5, z: -5.2 },
  animal_s: { x: -19.5, z: 3.4 },

  arch_botanical_w: { x: 10.2, z: -1.0 },
  arch_botanical_e: { x: 14.2, z: -1.0 },
  botanical_center: { x: 18.8, z: -1.0 },
  botanical_n: { x: 20.5, z: -5.0 },
  botanical_s: { x: 20.5, z: 3.4 }
};

export const NAV_EDGES = [
  ['lobby_center', 'door_south'],
  ['door_south', 'door_north'],
  ['door_north', 'central_s'],
  ['central_s', 'central_sw'],
  ['central_s', 'central_se'],
  ['central_sw', 'central_w'],
  ['central_se', 'central_e'],
  ['central_w', 'central_nw'],
  ['central_e', 'central_ne'],
  ['central_nw', 'central_n'],
  ['central_ne', 'central_n'],
  ['central_n', 'arch_dragon_s'],

  ['arch_dragon_s', 'arch_dragon_n'],
  ['arch_dragon_n', 'dragon_mid'],
  ['dragon_mid', 'dragon_far'],
  ['dragon_mid', 'dragon_w'],
  ['dragon_mid', 'dragon_e'],
  ['dragon_far', 'dragon_w'],
  ['dragon_far', 'dragon_e'],

  ['central_w', 'arch_animal_e'],
  ['arch_animal_e', 'arch_animal_w'],
  ['arch_animal_w', 'animal_center'],
  ['animal_center', 'animal_n'],
  ['animal_center', 'animal_s'],

  ['central_e', 'arch_botanical_w'],
  ['arch_botanical_w', 'arch_botanical_e'],
  ['arch_botanical_e', 'botanical_center'],
  ['botanical_center', 'botanical_n'],
  ['botanical_center', 'botanical_s']
];

export function getRoomForPoint(x, z, yaw = null) {
  let px = x;
  let pz = z;

  // When crossing any doorway threshold, probe slightly ahead along the camera heading
  // so the location label updates immediately upon entering the doorway rather than lagging.
  if (typeof yaw === 'number') {
    const inWoodenDoor = Math.abs(x) <= 2.4 && z >= 9.1 && z <= 10.9;
    const inDragonArch = Math.abs(x) <= 3.2 && z >= -14.9 && z <= -13.1;
    const inAnimalArch = z >= -4.2 && z <= 2.2 && x >= -12.9 && x <= -11.1;
    const inBotanicalArch = z >= -4.2 && z <= 2.2 && x >= 11.1 && x <= 12.9;
    if (inWoodenDoor || inDragonArch || inAnimalArch || inBotanicalArch) {
      px += -Math.sin(yaw) * 0.55;
      pz += -Math.cos(yaw) * 0.55;
    }
  }

  if (pz > 10.0) return ROOMS[0]; // 六樓升降機大堂
  if (pz < -14.0) return ROOMS[2]; // 巨龍骨架廳
  if (px < -12.0) return ROOMS[3]; // 動物生態廳
  if (px > 12.0) return ROOMS[4]; // 植物溫室廳
  return ROOMS[1]; // 中央科學大堂
}
