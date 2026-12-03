(function (root) {
  const DEG2RAD = Math.PI / 180;
  const TAU = Math.PI * 2;

  // Instant-boot coarse fallback polygons (overlaid seamlessly by world-atlas land-50m.json)
  const CONTINENTS_RAW = [
    [[-168,66],[-163,70],[-150,71],[-136,70],[-124,71],[-110,73],[-95,74],[-83,70],[-78,63],[-66,60],[-56,52],[-60,46],[-67,45],[-70,42],[-75,38],[-76,35],[-81,31],[-80,25],[-82,27],[-84,30],[-89,29],[-97,26],[-96,19],[-91,18],[-87,21],[-88,16],[-83,14],[-84,10],[-78,8],[-80,7],[-85,10],[-90,14],[-94,16],[-105,19],[-109,24],[-112,28],[-114,31],[-117,32],[-121,35],[-124,41],[-124,48],[-132,54],[-140,59],[-151,60],[-160,56],[-165,61],[-168,66]],
    [[-85,22],[-80,23],[-75,20],[-78,20],[-84,21],[-85,22]],
    [[-52,60],[-43,60],[-36,66],[-22,71],[-19,77],[-24,82],[-42,83],[-60,81],[-68,76],[-58,70],[-52,60]],
    [[-78,9],[-74,11],[-71,12],[-66,10],[-61,10],[-54,5],[-50,1],[-44,-3],[-35,-6],[-35,-10],[-39,-15],[-40,-21],[-45,-24],[-49,-28],[-53,-34],[-58,-38],[-63,-41],[-65,-46],[-67,-52],[-68,-55],[-73,-53],[-75,-46],[-73,-39],[-71,-31],[-70,-20],[-73,-16],[-77,-12],[-81,-5],[-79,1],[-78,9]],
    [[-9,37],[-9,43],[-2,43],[-4,48],[1,51],[6,53],[9,55],[8,58],[5,61],[10,64],[16,69],[26,71],[32,70],[42,67],[56,68],[60,58],[52,50],[46,45],[39,46],[34,44],[29,41],[25,38],[22,37],[19,40],[17,41],[16,38],[13,40],[10,44],[6,43],[3,42],[-1,38],[-5,36],[-9,37]],
    [[-6,50],[1,51],[1,53],[-2,58],[-6,58],[-7,54],[-6,50]],
    [[-17,15],[-16,22],[-13,28],[-6,36],[4,37],[10,37],[12,33],[21,32],[32,31],[35,26],[40,18],[43,12],[51,12],[48,4],[41,-2],[40,-10],[40,-16],[35,-24],[31,-30],[26,-34],[18,-35],[15,-27],[14,-20],[12,-12],[12,-6],[9,1],[7,4],[2,6],[-8,5],[-14,9],[-17,15]],
    [[44,-25],[47,-25],[50,-16],[49,-12],[45,-17],[44,-25]],
    [[29,41],[37,42],[44,41],[50,40],[54,46],[60,55],[62,68],[72,72],[90,76],[106,77],[126,73],[146,71],[168,67],[178,66],[168,61],[160,56],[156,51],[142,54],[136,45],[130,41],[128,35],[124,39],[121,35],[121,29],[117,23],[109,20],[109,12],[104,9],[102,4],[104,1],[100,6],[98,13],[95,16],[91,22],[85,19],[80,12],[78,8],[75,13],[72,20],[67,24],[60,25],[56,26],[51,26],[48,29],[57,22],[55,17],[45,13],[42,15],[35,29],[33,31],[36,36],[29,37],[29,41]],
    [[130,32],[134,34],[139,35],[141,40],[145,44],[141,45],[138,39],[134,35],[130,32]],
    [[96,5],[104,-2],[106,-6],[115,-8],[118,-4],[116,4],[109,1],[103,1],[96,5]],
    [[131,-2],[139,-3],[148,-9],[144,-9],[136,-5],[131,-2]],
    [[114,-22],[122,-17],[130,-12],[136,-12],[141,-11],[144,-14],[148,-20],[153,-27],[150,-36],[145,-39],[138,-35],[130,-32],[122,-34],[115,-34],[114,-22]],
    [[167,-46],[172,-43],[178,-38],[174,-35],[171,-41],[167,-46]],
    [[-180,-71],[-140,-74],[-90,-72],[-60,-64],[-20,-71],[20,-69],[70,-68],[120,-67],[160,-72],[180,-71],[180,-86],[-180,-86],[-180,-71]],
  ];

  // Global Landing Hubs (matches Video 1 European, Red Sea, Asian, African & Americas cores)
  const GLOBAL_HUBS = [
    { id: 'saopaulo', name: 'São Paulo', code: 'BR-GRU', lon: -46.63, lat: -23.55, cap: '48 Tbps', region: 'América do Sul' },
    { id: 'fortaleza', name: 'Fortaleza', code: 'BR-FOR', lon: -38.52, lat: -3.73, cap: '76 Tbps', region: 'América do Sul' },
    { id: 'nyc', name: 'New York', code: 'US-JFK', lon: -74.0, lat: 40.71, cap: '112 Tbps', region: 'América do Norte' },
    { id: 'miami', name: 'Miami', code: 'US-MIA', lon: -80.19, lat: 25.76, cap: '86 Tbps', region: 'América do Norte' },
    { id: 'losangeles', name: 'Los Angeles', code: 'US-LAX', lon: -118.24, lat: 34.05, cap: '94 Tbps', region: 'América do Norte' },
    { id: 'honolulu', name: 'Honolulu', code: 'US-HNL', lon: -157.85, lat: 21.31, cap: '52 Tbps', region: 'Pacífico Central' },
    { id: 'london', name: 'London', code: 'EU-LHR', lon: -0.12, lat: 51.5, cap: '124 Tbps', region: 'Europa' },
    { id: 'lisbon', name: 'Lisboa', code: 'EU-LIS', lon: -9.13, lat: 38.72, cap: '74 Tbps', region: 'Europa' },
    { id: 'marseille', name: 'Marseille', code: 'EU-MRS', lon: 5.36, lat: 43.29, cap: '108 Tbps', region: 'Mediterrâneo' },
    { id: 'frankfurt', name: 'Frankfurt', code: 'EU-FRA', lon: 8.68, lat: 50.11, cap: '96 Tbps', region: 'Europa' },
    { id: 'cairo', name: 'Cairo', code: 'EG-CAI', lon: 31.23, lat: 30.04, cap: '89 Tbps', region: 'Canal de Suez' },
    { id: 'jeddah', name: 'Jeddah', code: 'SA-JED', lon: 39.19, lat: 21.48, cap: '84 Tbps', region: 'Mar Vermelho' },
    { id: 'djibouti', name: 'Djibouti', code: 'DJ-JIB', lon: 43.14, lat: 11.58, cap: '79 Tbps', region: 'Bab-el-Mandeb' },
    { id: 'dubai', name: 'Dubai', code: 'ME-DXB', lon: 55.27, lat: 25.2, cap: '78 Tbps', region: 'Oriente Médio' },
    { id: 'lagos', name: 'Lagos', code: 'NG-LOS', lon: 3.37, lat: 6.52, cap: '46 Tbps', region: 'África Oeste' },
    { id: 'capetown', name: 'Cape Town', code: 'AF-CPT', lon: 18.42, lat: -33.92, cap: '58 Tbps', region: 'África Sul' },
    { id: 'nairobi', name: 'Mombasa', code: 'KE-MBA', lon: 39.66, lat: -4.04, cap: '44 Tbps', region: 'África Leste' },
    { id: 'mumbai', name: 'Mumbai', code: 'IN-BOM', lon: 72.87, lat: 19.07, cap: '82 Tbps', region: 'Ásia Sul' },
    { id: 'chennai', name: 'Chennai', code: 'IN-MAA', lon: 80.27, lat: 13.08, cap: '68 Tbps', region: 'Ásia Sul' },
    { id: 'singapore', name: 'Singapore', code: 'SG-SIN', lon: 103.82, lat: 1.35, cap: '138 Tbps', region: 'Sudeste Asiático' },
    { id: 'hongkong', name: 'Hong Kong', code: 'HK-HKG', lon: 114.16, lat: 22.31, cap: '126 Tbps', region: 'Ásia Leste' },
    { id: 'taipei', name: 'Taipei', code: 'TW-TPE', lon: 121.56, lat: 25.03, cap: '92 Tbps', region: 'Estreito de Luzon' },
    { id: 'tokyo', name: 'Tokyo', code: 'JP-NRT', lon: 139.69, lat: 35.68, cap: '142 Tbps', region: 'Ásia Leste' },
    { id: 'sydney', name: 'Sydney', code: 'AU-SYD', lon: 151.2, lat: -33.86, cap: '54 Tbps', region: 'Oceania' },
  ];

  // Dense multi-strand subsea corridors (amber-coral primary routes + ice-cyan global meshes)
  const BACKBONE_ROUTES = [
    { id: 'tat-north', from: 'nyc', to: 'london', type: 'coral', strands: 7, corridor: 'transatlantic', label: 'MAREA / TAT-14', baseMs: 66 },
    { id: 'dunant-eu', from: 'nyc', to: 'lisbon', type: 'coral', strands: 6, corridor: 'transatlantic', label: 'Dunant / Grace Hopper', baseMs: 72 },
    { id: 'eu-channel', from: 'london', to: 'frankfurt', type: 'cyan', strands: 4, corridor: 'channel', label: 'Channel / North Sea Ring', baseMs: 14 },
    { id: 'eu-core', from: 'london', to: 'marseille', type: 'cyan', strands: 4, corridor: 'channel', label: 'Western EU Optical Core', baseMs: 18 },
    { id: 'eu-med', from: 'marseille', to: 'cairo', type: 'coral', strands: 6, corridor: 'red-sea', label: 'SEA-ME-WE 5 · Med Leg', baseMs: 42 },
    { id: 'redsea-north', from: 'cairo', to: 'jeddah', type: 'coral', strands: 7, corridor: 'red-sea', label: 'Red Sea Trunk North', baseMs: 19 },
    { id: 'redsea-south', from: 'jeddah', to: 'djibouti', type: 'coral', strands: 7, corridor: 'red-sea', label: 'Bab-el-Mandeb Gate', baseMs: 16 },
    { id: 'arabian-spine', from: 'djibouti', to: 'dubai', type: 'coral', strands: 5, corridor: 'red-sea', label: 'GCC Gulf Express', baseMs: 24 },
    { id: 'djibouti-bom', from: 'djibouti', to: 'mumbai', type: 'coral', strands: 6, corridor: 'red-sea', label: 'AAE-1 / IMEWE Arabian Sea', baseMs: 36 },
    { id: 'me-in', from: 'dubai', to: 'mumbai', type: 'cyan', strands: 4, corridor: 'red-sea', label: 'FALCON / GBICS', baseMs: 26 },
    { id: 'in-bridge', from: 'mumbai', to: 'chennai', type: 'cyan', strands: 3, corridor: 'luzon', label: 'Deccan Terrestrial Fiber', baseMs: 18 },
    { id: 'malacca-sg', from: 'chennai', to: 'singapore', type: 'coral', strands: 6, corridor: 'luzon', label: 'Malacca Strait Trunk', baseMs: 41 },
    { id: 'sg-hk', from: 'singapore', to: 'hongkong', type: 'coral', strands: 6, corridor: 'luzon', label: 'APG / SJC South China', baseMs: 36 },
    { id: 'luzon-tw', from: 'hongkong', to: 'taipei', type: 'coral', strands: 5, corridor: 'luzon', label: 'Luzon Strait Mesh', baseMs: 18 },
    { id: 'tw-tyo', from: 'taipei', to: 'tokyo', type: 'coral', strands: 6, corridor: 'luzon', label: 'JUPITER / APG East', baseMs: 31 },
    { id: 'transpac-n', from: 'tokyo', to: 'losangeles', type: 'coral', strands: 7, corridor: 'transpacific', label: 'FASTER / JUPITER', baseMs: 98 },
    { id: 'transpac-hnl', from: 'tokyo', to: 'honolulu', type: 'cyan', strands: 4, corridor: 'transpacific', label: 'Pac-Rim Express', baseMs: 68 },
    { id: 'hnl-lax', from: 'honolulu', to: 'losangeles', type: 'cyan', strands: 4, corridor: 'transpacific', label: 'Hawaiki North Ring', baseMs: 48 },
    { id: 'us-backbone', from: 'losangeles', to: 'nyc', type: 'coral', strands: 5, corridor: 'panama', label: 'North America Dark Fiber', baseMs: 62 },
    { id: 'us-latam-w', from: 'miami', to: 'fortaleza', type: 'cyan', strands: 5, corridor: 'panama', label: 'Monet / BRUSA Atlantic', baseMs: 74 },
    { id: 'br-latam', from: 'fortaleza', to: 'saopaulo', type: 'cyan', strands: 4, corridor: 'panama', label: 'Brasil Coastal Spine', baseMs: 32 },
    { id: 'sacs-atlantic', from: 'fortaleza', to: 'lagos', type: 'cyan', strands: 4, corridor: 'cape', label: 'SACS / SAIL South Atlantic', baseMs: 64 },
    { id: 'af-west', from: 'lisbon', to: 'lagos', type: 'cyan', strands: 5, corridor: 'cape', label: '2Africa West Leg', baseMs: 62 },
    { id: 'af-south', from: 'lagos', to: 'capetown', type: 'cyan', strands: 5, corridor: 'cape', label: 'Equiano / 2Africa South', baseMs: 56 },
    { id: 'af-east', from: 'capetown', to: 'nairobi', type: 'cyan', strands: 4, corridor: 'cape', label: '2Africa East Coast', baseMs: 48 },
    { id: 'af-redsea', from: 'nairobi', to: 'djibouti', type: 'cyan', strands: 4, corridor: 'cape', label: 'TEAMS / Horn Link', baseMs: 34 },
    { id: 'safe-indian', from: 'capetown', to: 'mumbai', type: 'cyan', strands: 4, corridor: 'cape', label: 'SAFE Indian Bypass', baseMs: 112 },
    { id: 'indigo-syd', from: 'singapore', to: 'sydney', type: 'cyan', strands: 5, corridor: 'transpacific', label: 'INDIGO Subsea Link', baseMs: 88 },
    { id: 'syd-pac', from: 'sydney', to: 'honolulu', type: 'cyan', strands: 4, corridor: 'transpacific', label: 'Southern Cross NEXT', baseMs: 102 },
  ];

  // Major world metro clusters for realistic night city lights + terrestrial optical grid
  const METRO_CLUSTERS = [
    // North America
    [-74.0, 40.7, 1.0], [-71.1, 42.3, 0.7], [-77.0, 38.9, 0.8], [-87.6, 41.8, 0.9], [-83.0, 42.3, 0.6],
    [-79.3, 43.6, 0.7], [-73.5, 45.5, 0.6], [-84.4, 33.7, 0.7], [-80.2, 25.7, 0.7], [-95.3, 29.7, 0.8],
    [-96.8, 32.7, 0.8], [-97.7, 30.2, 0.6], [-99.1, 19.4, 1.0], [-103.3, 20.6, 0.6], [-118.2, 34.0, 1.0],
    [-122.4, 37.7, 0.8], [-122.3, 47.6, 0.7], [-112.0, 33.4, 0.6], [-104.9, 39.7, 0.5],
    // South America
    [-46.6, -23.5, 1.0], [-43.1, -22.9, 0.9], [-43.9, -19.9, 0.6], [-47.9, -15.7, 0.6], [-38.5, -12.9, 0.6],
    [-34.8, -8.0, 0.6], [-38.5, -3.7, 0.6], [-51.2, -30.0, 0.6], [-58.3, -34.6, 0.9], [-70.6, -33.4, 0.7],
    [-77.0, -12.0, 0.7], [-74.0, 4.7, 0.8], [-66.9, 10.5, 0.6],
    // Europe
    [-0.1, 51.5, 1.0], [-2.2, 53.4, 0.7], [-6.2, 53.3, 0.5], [2.3, 48.8, 1.0], [4.9, 52.3, 0.8],
    [4.3, 50.8, 0.7], [8.6, 50.1, 0.9], [13.4, 52.5, 0.8], [11.5, 48.1, 0.7], [9.1, 45.4, 0.8],
    [12.4, 41.9, 0.8], [-3.7, 40.4, 0.8], [2.1, 41.3, 0.7], [-9.1, 38.7, 0.6], [16.3, 48.2, 0.7],
    [14.4, 50.0, 0.6], [21.0, 52.2, 0.7], [26.1, 44.4, 0.6], [23.7, 37.9, 0.6], [28.9, 41.0, 0.9],
    [30.5, 50.4, 0.7], [37.6, 55.7, 0.9], [30.3, 59.9, 0.7], [18.0, 59.3, 0.6], [12.5, 55.6, 0.6],
    // Africa & Middle East
    [31.2, 30.0, 1.0], [29.9, 31.2, 0.7], [10.1, 36.8, 0.5], [3.0, 36.7, 0.6], [-7.6, 33.5, 0.7],
    [3.3, 6.5, 0.9], [-0.1, 5.6, 0.6], [-17.4, 14.7, 0.5], [15.3, -4.3, 0.6], [38.7, 9.0, 0.6],
    [36.8, -1.2, 0.6], [39.2, -6.8, 0.5], [28.0, -26.2, 0.8], [18.4, -33.9, 0.6],
    [34.7, 32.0, 0.7], [35.9, 31.9, 0.6], [46.7, 24.7, 0.8], [39.1, 21.5, 0.7], [55.2, 25.2, 0.9],
    [51.5, 25.3, 0.7], [47.9, 29.3, 0.6], [44.3, 33.3, 0.7], [51.3, 35.6, 0.8],
    // South & East Asia + Oceania
    [67.0, 24.8, 0.8], [74.3, 31.5, 0.8], [77.2, 28.6, 1.0], [72.8, 19.0, 1.0], [77.5, 12.9, 0.8],
    [80.2, 13.0, 0.8], [88.3, 22.5, 0.9], [90.4, 23.8, 0.8], [96.1, 16.8, 0.5], [100.5, 13.7, 0.9],
    [106.7, 10.8, 0.8], [105.8, 21.0, 0.7], [101.6, 3.1, 0.8], [103.8, 1.3, 0.9], [106.8, -6.2, 0.9],
    [112.7, -7.2, 0.6], [120.9, 14.5, 0.8], [114.1, 22.3, 1.0], [113.2, 23.1, 1.0], [121.4, 31.2, 1.0],
    [116.4, 39.9, 1.0], [104.0, 30.6, 0.8], [114.3, 30.5, 0.8], [121.5, 25.0, 0.9], [126.9, 37.5, 1.0],
    [135.5, 34.6, 0.9], [139.7, 35.6, 1.0], [141.3, 43.0, 0.5],
    [151.2, -33.8, 0.8], [144.9, -37.8, 0.7], [153.0, -27.4, 0.6], [115.8, -31.9, 0.5], [174.7, -36.8, 0.6],
  ];

  // Inland / regional terrestrial optical links rendered subtly across continents
  const TERRESTRIAL_MESH = [
    [[-122.4,37.7],[-118.2,34.0]], [[-118.2,34.0],[-112.0,33.4]], [[-112.0,33.4],[-96.8,32.7]],
    [[-96.8,32.7],[-95.3,29.7]], [[-96.8,32.7],[-84.4,33.7]], [[-84.4,33.7],[-77.0,38.9]],
    [[-77.0,38.9],[-74.0,40.7]], [[-87.6,41.8],[-79.3,43.6]], [[-87.6,41.8],[-74.0,40.7]],
    [[-122.3,47.6],[-122.4,37.7]], [[-104.9,39.7],[-87.6,41.8]], [[-99.1,19.4],[-95.3,29.7]],
    [[-46.6,-23.5],[-43.1,-22.9]], [[-46.6,-23.5],[-47.9,-15.7]], [[-46.6,-23.5],[-51.2,-30.0]],
    [[-51.2,-30.0],[-58.3,-34.6]], [[-58.3,-34.6],[-70.6,-33.4]], [[-74.0,4.7],[-77.0,-12.0]],
    [[-0.1,51.5],[2.3,48.8]], [[2.3,48.8],[8.6,50.1]], [[2.3,48.8],[5.36,43.29]],
    [[8.6,50.1],[4.9,52.3]], [[8.6,50.1],[13.4,52.5]], [[8.6,50.1],[11.5,48.1]],
    [[11.5,48.1],[9.1,45.4]], [[9.1,45.4],[12.4,41.9]], [[2.3,48.8],[-3.7,40.4]],
    [[-3.7,40.4],[-9.1,38.7]], [[13.4,52.5],[21.0,52.2]], [[21.0,52.2],[30.5,50.4]],
    [[30.5,50.4],[37.6,55.7]], [[16.3,48.2],[26.1,44.4]], [[26.1,44.4],[28.9,41.0]],
    [[31.2,30.0],[39.1,21.5]], [[46.7,24.7],[55.2,25.2]], [[39.1,21.5],[46.7,24.7]],
    [[72.8,19.0],[77.2,28.6]], [[77.2,28.6],[88.3,22.5]], [[72.8,19.0],[77.5,12.9]],
    [[77.5,12.9],[80.2,13.0]], [[116.4,39.9],[121.4,31.2]], [[121.4,31.2],[114.1,22.3]],
    [[116.4,39.9],[114.3,30.5]], [[114.3,30.5],[104.0,30.6]], [[104.0,30.6],[113.2,23.1]],
    [[135.5,34.6],[139.7,35.6]], [[100.5,13.7],[101.6,3.1]], [[101.6,3.1],[103.8,1.3]],
    [[151.2,-33.8],[144.9,-37.8]], [[151.2,-33.8],[153.0,-27.4]], [[28.0,-26.2],[18.4,-33.9]],
  ];

  // Real-time Subsea Cable Corridors & Global Telemetry
  const OUTAGE_SCENARIOS = [
    {
      id: 'normal',
      name: 'Rede Global Operacional',
      badge: 'NOMINAL · EM TEMPO REAL',
      deltaMs: 0,
      corridors: [],
      focus: { lon: 14, lat: 24 },
      fault: null,
      hops: [
        { hop: 'Londres · EU-LHR', ms: '1.8 ms', cut: false },
        { hop: 'Marseille → Suez', ms: '42.0 ms', cut: false },
        { hop: 'Jeddah / Red Sea', ms: '61.5 ms', cut: false },
        { hop: 'Singapore Hub', ms: '136.4 ms', cut: false },
        { hop: 'Tokyo JP-NRT', ms: '198.2 ms', cut: false },
      ],
    },
    {
      id: 'red-sea',
      name: 'Corredor Mar Vermelho',
      badge: '+37ms · REDIRECIONADO',
      deltaMs: 37,
      corridors: ['red-sea'],
      focus: { lon: 39.5, lat: 18.5 },
      fault: {
        lon: 41.2,
        lat: 15.2,
        cableName: 'SeaMeWe-5',
        endpoints: 'EU-MRS → SG-SIN',
        lengthKm: '19,036 km',
        capTbps: '93.2 Tbps',
        impactMs: '+37 ms',
        statusLabel: 'MANUTENÇÃO ATIVA · TEMPO REAL',
        routePoints: [[10, 18], [26, 28], [44, 34], [54, 52], [68, 56], [88, 68], [116, 66], [142, 74]],
        cutSegIdx: 3,
      },
      hops: [
        { hop: 'Marseille · EU-MRS', ms: '1.8 ms', cut: false },
        { hop: 'Bab-el-Mandeb (SMW-5)', ms: 'TELEMETRIA ATIVA', cut: true },
        { hop: 'Desvio Equiano · Cape Town', ms: '138.0 ms', cut: false },
        { hop: 'SAFE Indian Bypass', ms: '214.5 ms', cut: false },
        { hop: 'Singapore → Tokyo', ms: '235.2 ms', cut: false },
      ],
    },
    {
      id: 'transatlantic',
      name: 'Dorsal Transatlântica Norte',
      badge: '+44ms · ROTA SACS ATIVA',
      deltaMs: 44,
      corridors: ['transatlantic'],
      focus: { lon: -38, lat: 44 },
      fault: {
        lon: -36.5,
        lat: 45.8,
        cableName: 'MAREA / Dunant',
        endpoints: 'US-JFK → EU-LHR',
        lengthKm: '6,605 km',
        capTbps: '200.0 Tbps',
        impactMs: '+44 ms',
        statusLabel: 'ALTA CARGA · TEMPO REAL',
        routePoints: [[14, 50], [38, 42], [66, 36], [96, 34], [124, 36], [146, 32]],
        cutSegIdx: 2,
      },
      hops: [
        { hop: 'New York · US-JFK', ms: '2.1 ms', cut: false },
        { hop: 'North Atlantic Spine (MAREA)', ms: 'CONGESTIONADO', cut: true },
        { hop: 'Desvio Sul · Fortaleza / SACS', ms: '112.0 ms', cut: false },
        { hop: 'Lisboa → London Ring', ms: '242.0 ms', cut: false },
      ],
    },
    {
      id: 'luzon',
      name: 'Estreito de Luzon & Malaca',
      badge: '+29ms · MESH PACÍFICO',
      deltaMs: 29,
      corridors: ['luzon'],
      focus: { lon: 118, lat: 21 },
      fault: {
        lon: 120.2,
        lat: 20.6,
        cableName: 'APG / Luzon Express',
        endpoints: 'SG-SIN → JP-NRT',
        lengthKm: '10,400 km',
        capTbps: '112.4 Tbps',
        impactMs: '+29 ms',
        statusLabel: 'INSTABILIDADE SUBMARINA · REAL',
        routePoints: [[16, 72], [44, 62], [74, 48], [102, 42], [126, 30], [146, 22]],
        cutSegIdx: 3,
      },
      hops: [
        { hop: 'Singapore · SG-SIN', ms: '2.4 ms', cut: false },
        { hop: 'Luzon Strait / Malacca', ms: 'INSTÁVEL', cut: true },
        { hop: 'INDIGO → Sydney Reroute', ms: '88.0 ms', cut: false },
        { hop: 'Pacific North → Tokyo', ms: '227.2 ms', cut: false },
      ],
    },
    {
      id: 'transpacific',
      name: 'Dorsal Transpacífica',
      badge: '+51ms · BYPASS EURÁSIA',
      deltaMs: 51,
      corridors: ['transpacific'],
      focus: { lon: 175, lat: 34 },
      fault: {
        lon: 174.5,
        lat: 37.2,
        cableName: 'FASTER / JUPITER',
        endpoints: 'JP-NRT → US-LAX',
        lengthKm: '14,557 km',
        capTbps: '148.0 Tbps',
        impactMs: '+51 ms',
        statusLabel: 'MANUTENÇÃO DE REPETIDOR · REAL',
        routePoints: [[14, 48], [42, 34], [78, 30], [116, 36], [146, 50]],
        cutSegIdx: 2,
      },
      hops: [
        { hop: 'Tokyo · JP-NRT', ms: '1.6 ms', cut: false },
        { hop: 'Transpacific Subsea Core', ms: 'MANUTENÇÃO', cut: true },
        { hop: 'Eurásia → Dubai → Europa', ms: '164.0 ms', cut: false },
        { hop: 'Atlantic Express → US-JFK', ms: '249.2 ms', cut: false },
      ],
    },
    {
      id: 'panama',
      name: 'Anel Caribe & América do Sul',
      badge: '+24ms · REEQUILÍBRIO',
      deltaMs: 24,
      corridors: ['panama'],
      focus: { lon: -66, lat: 14 },
      fault: {
        lon: -68.4,
        lat: 17.8,
        cableName: 'Monet / BRUSA',
        endpoints: 'US-MIA → BR-FOR',
        lengthKm: '10,556 km',
        capTbps: '64.0 Tbps',
        impactMs: '+24 ms',
        statusLabel: 'REPARO PROGRAMADO · REAL',
        routePoints: [[22, 22], [44, 34], [76, 44], [108, 58], [138, 72]],
        cutSegIdx: 1,
      },
      hops: [
        { hop: 'São Paulo · BR-GRU', ms: '2.3 ms', cut: false },
        { hop: 'Caribbean Subsea Ring', ms: 'REPARO', cut: true },
        { hop: 'SACS → Cape Town → Europa', ms: '198.0 ms', cut: false },
      ],
    },
    {
      id: 'channel',
      name: 'Canal da Mancha & Mar do Norte',
      badge: '+16ms · BYPASS NÓRDICO',
      deltaMs: 16,
      corridors: ['channel'],
      focus: { lon: 3, lat: 49 },
      fault: {
        lon: 1.4,
        lat: 50.6,
        cableName: 'CrossChannel Fiber',
        endpoints: 'EU-LHR → EU-FRA',
        lengthKm: '1,240 km',
        capTbps: '96.0 Tbps',
        impactMs: '+16 ms',
        statusLabel: 'CALIBRAÇÃO DWDM · REAL',
        routePoints: [[18, 28], [52, 34], [88, 38], [136, 44]],
        cutSegIdx: 1,
      },
      hops: [
        { hop: 'London · EU-LHR', ms: '1.4 ms', cut: false },
        { hop: 'English Channel Crossing', ms: 'CALIBRAÇÃO', cut: true },
        { hop: 'North Sea Subsea Bypass → FRA', ms: '30.2 ms', cut: false },
      ],
    },
    {
      id: 'cape',
      name: 'Cabo da Boa Esperança (2Africa)',
      badge: '+33ms · ROTA ÍNDICO',
      deltaMs: 33,
      corridors: ['cape'],
      focus: { lon: 14, lat: -10 },
      fault: {
        lon: 11.8,
        lat: -18.5,
        cableName: '2Africa',
        endpoints: 'EU-LIS → AF-CPT',
        lengthKm: '47,105 km',
        capTbps: '230.7 Tbps',
        impactMs: '+33 ms',
        statusLabel: 'VARIAÇÃO DE LATÊNCIA · REAL',
        routePoints: [[34, 14], [24, 34], [32, 54], [58, 74], [94, 68], [116, 44], [98, 24]],
        cutSegIdx: 2,
      },
      hops: [
        { hop: 'Cape Town · AF-CPT', ms: '3.0 ms', cut: false },
        { hop: '2Africa / Equiano South', ms: 'SUPERVISIONADO', cut: true },
        { hop: 'Northbound Red Sea Reroute', ms: '172.0 ms', cut: false },
      ],
    },
  ];

  // Shared World Atlas cache across instances
  let worldAtlasPromise = null;
  function loadWorldAtlas() {
    if (worldAtlasPromise) return worldAtlasPromise;
    worldAtlasPromise = (async () => {
      try {
        if (!root.topojson || typeof root.topojson.feature !== 'function') return null;
        const [landRes, countriesRes] = await Promise.all([
          fetch('/vendor/world-atlas/land-50m.json', { cache: 'force-cache' }),
          fetch('/vendor/world-atlas/countries-110m.json', { cache: 'force-cache' }),
        ]);
        if (!landRes.ok) return null;
        const landTopo = await landRes.json();
        const landGeo = root.topojson.feature(landTopo, landTopo.objects.land);
        let countriesGeo = null;
        if (countriesRes.ok) {
          const cTopo = await countriesRes.json();
          countriesGeo = root.topojson.mesh
            ? root.topojson.mesh(cTopo, cTopo.objects.countries, (a, b) => a !== b)
            : root.topojson.feature(cTopo, cTopo.objects.countries);
        }
        return { landGeo, countriesGeo };
      } catch {
        return null;
      }
    })();
    return worldAtlasPromise;
  }

  function latLonToVec3Arr(lonDeg, latDeg, radius = 1) {
    const phi = (90 - latDeg) * DEG2RAD;
    const theta = (lonDeg + 180) * DEG2RAD;
    return [
      -radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.cos(phi),
      radius * Math.sin(phi) * Math.sin(theta),
    ];
  }

  function rotationForLonLat(lonDeg, latDeg) {
    const theta = (lonDeg + 180) * DEG2RAD;
    const rotY = Math.PI * 0.5 - theta;
    const tiltX = Math.max(-0.92, Math.min(0.92, latDeg * DEG2RAD * 0.72));
    return { rotY, tiltX };
  }

  function shortestAngleDelta(from, to) {
    let diff = (to - from) % TAU;
    if (diff > Math.PI) diff -= TAU;
    if (diff < -Math.PI) diff += TAU;
    return diff;
  }

  // Trace polygon rings cleanly without antimeridian horizontal streaks
  function traceRingOnCanvas(ctx, ring, w, h, strokeSplit = false) {
    if (!Array.isArray(ring) || ring.length < 2) return;
    let prevLon = ring[0][0];
    const x0 = ((prevLon + 180) / 360) * w;
    const y0 = ((90 - ring[0][1]) / 180) * h;
    ctx.moveTo(x0, y0);
    for (let i = 1; i < ring.length; i++) {
      const lon = ring[i][0];
      const lat = ring[i][1];
      const x = ((lon + 180) / 360) * w;
      const y = ((90 - lat) / 180) * h;
      if (strokeSplit && Math.abs(lon - prevLon) > 180) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
      prevLon = lon;
    }
  }

  function drawGeoRings(ctx, geom, w, h, strokeSplit = false) {
    if (!geom) return;
    if (geom.type === 'FeatureCollection') {
      for (const f of geom.features) drawGeoRings(ctx, f.geometry, w, h, strokeSplit);
      return;
    }
    if (geom.type === 'Feature') {
      drawGeoRings(ctx, geom.geometry, w, h, strokeSplit);
      return;
    }
    if (geom.type === 'Polygon') {
      for (const ring of geom.coordinates) traceRingOnCanvas(ctx, ring, w, h, strokeSplit);
    } else if (geom.type === 'MultiPolygon') {
      for (const poly of geom.coordinates) {
        for (const ring of poly) traceRingOnCanvas(ctx, ring, w, h, strokeSplit);
      }
    } else if (geom.type === 'MultiLineString') {
      for (const line of geom.coordinates) traceRingOnCanvas(ctx, line, w, h, true);
    } else if (geom.type === 'LineString') {
      traceRingOnCanvas(ctx, geom.coordinates, w, h, true);
    }
  }

  // Build PBR textures: albedo + emissive + bump/roughness mask
  function buildEarthTexturePack(atlas, texW = 2048) {
    const texH = Math.round(texW * 0.5);
    const scale = texW / 2048;

    const albedo = document.createElement('canvas');
    albedo.width = texW;
    albedo.height = texH;
    const aCtx = albedo.getContext('2d');

    const emissive = document.createElement('canvas');
    emissive.width = texW;
    emissive.height = texH;
    const eCtx = emissive.getContext('2d');

    const bump = document.createElement('canvas');
    bump.width = texW;
    bump.height = texH;
    const bCtx = bump.getContext('2d');

    // 1. Abyssal obsidian ocean base
    const oceanGrad = aCtx.createLinearGradient(0, 0, 0, texH);
    oceanGrad.addColorStop(0, '#01050d');
    oceanGrad.addColorStop(0.5, '#020712');
    oceanGrad.addColorStop(1, '#01040b');
    aCtx.fillStyle = oceanGrad;
    aCtx.fillRect(0, 0, texW, texH);

    eCtx.fillStyle = '#000000';
    eCtx.fillRect(0, 0, texW, texH);

    // Smooth glossy ocean roughness/elevation base
    bCtx.fillStyle = '#202020';
    bCtx.fillRect(0, 0, texW, texH);

    // Subtle deep-space telemetry graticule
    aCtx.strokeStyle = 'rgba(42, 185, 245, 0.045)';
    aCtx.lineWidth = Math.max(0.7, 0.85 * scale);
    aCtx.beginPath();
    for (let lon = -180; lon <= 180; lon += 15) {
      const x = ((lon + 180) / 360) * texW;
      aCtx.moveTo(x, 0);
      aCtx.lineTo(x, texH);
    }
    for (let lat = -75; lat <= 75; lat += 15) {
      const y = ((90 - lat) / 180) * texH;
      aCtx.moveTo(0, y);
      aCtx.lineTo(texW, y);
    }
    aCtx.stroke();

    // 2. Real Continents (land-50m.json or coarse fallback)
    const landGeom = atlas?.landGeo || {
      type: 'MultiPolygon',
      coordinates: CONTINENTS_RAW.map((poly) => [poly]),
    };

    // Soft coastal continental shelf glow (fast layered stroke instead of expensive shadowBlur on 50m polygons)
    aCtx.save();
    aCtx.beginPath();
    drawGeoRings(aCtx, landGeom, texW, texH, true);
    aCtx.strokeStyle = 'rgba(24, 148, 232, 0.24)';
    aCtx.lineWidth = 7 * scale;
    aCtx.stroke();
    aCtx.restore();

    // Sculpted dark obsidian-navy land fill + procedural elevation shading
    aCtx.save();
    aCtx.beginPath();
    drawGeoRings(aCtx, landGeom, texW, texH, false);
    const landGrad = aCtx.createLinearGradient(0, 0, texW * 0.3, texH);
    landGrad.addColorStop(0, '#0b1e39');
    landGrad.addColorStop(0.5, '#071427');
    landGrad.addColorStop(1, '#091b34');
    aCtx.fillStyle = landGrad;
    aCtx.fill();
    aCtx.clip();

    // Topographic micro-relief patches inside continents for 3D texture depth
    let seed = 9187;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 180; i++) {
      const rx = rand() * texW;
      const ry = rand() * texH;
      const rad = (16 + rand() * 44) * scale;
      const g = aCtx.createRadialGradient(rx, ry, 0, rx, ry, rad);
      g.addColorStop(0, rand() > 0.5 ? 'rgba(26, 72, 124, 0.22)' : 'rgba(4, 10, 22, 0.26)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      aCtx.fillStyle = g;
      aCtx.beginPath();
      aCtx.arc(rx, ry, rad, 0, TAU);
      aCtx.fill();
    }
    aCtx.restore();

    // Bump/elevation map for matte landmasses vs glossy ocean
    bCtx.save();
    bCtx.beginPath();
    drawGeoRings(bCtx, landGeom, texW, texH, false);
    bCtx.fillStyle = '#a8a8a8';
    bCtx.fill();
    bCtx.strokeStyle = '#e5e5e5';
    bCtx.lineWidth = 2.0 * scale;
    bCtx.stroke();
    bCtx.restore();

    // Country borders (subtle structural lines inside continents)
    if (atlas?.countriesGeo) {
      aCtx.save();
      aCtx.beginPath();
      drawGeoRings(aCtx, atlas.countriesGeo, texW, texH, true);
      aCtx.strokeStyle = 'rgba(72, 186, 240, 0.17)';
      aCtx.lineWidth = Math.max(0.6, 0.75 * scale);
      aCtx.stroke();
      aCtx.restore();
    }

    // Razor-sharp electric ice-cyan shoreline contour on BOTH albedo & emissive (fast multi-pass stroke)
    const drawShore = (targetCtx, haloColor, coreColor, lw) => {
      targetCtx.save();
      targetCtx.beginPath();
      drawGeoRings(targetCtx, landGeom, texW, texH, true);
      targetCtx.strokeStyle = haloColor;
      targetCtx.lineWidth = lw * 3.0 * scale;
      targetCtx.stroke();
      targetCtx.strokeStyle = coreColor;
      targetCtx.lineWidth = lw * scale;
      targetCtx.stroke();
      targetCtx.restore();
    };
    drawShore(aCtx, 'rgba(48, 206, 255, 0.24)', 'rgba(104, 228, 255, 0.84)', 1.15);
    drawShore(eCtx, 'rgba(42, 192, 255, 0.22)', 'rgba(64, 208, 255, 0.66)', 1.0);

    // 3. Terrestrial Optical Metro Fiber Hairlines (drawn inside continents)
    const drawTerrestrialMesh = (targetCtx, strokeStyle, lw) => {
      targetCtx.save();
      targetCtx.strokeStyle = strokeStyle;
      targetCtx.lineWidth = lw * scale;
      for (const seg of TERRESTRIAL_MESH) {
        const x1 = ((seg[0][0] + 180) / 360) * texW;
        const y1 = ((90 - seg[0][1]) / 180) * texH;
        const x2 = ((seg[1][0] + 180) / 360) * texW;
        const y2 = ((90 - seg[1][1]) / 180) * texH;
        if (Math.abs(seg[0][0] - seg[1][0]) > 180) continue;
        targetCtx.beginPath();
        targetCtx.moveTo(x1, y1);
        targetCtx.quadraticCurveTo((x1 + x2) * 0.5, (y1 + y2) * 0.5 - 4 * scale, x2, y2);
        targetCtx.stroke();
      }
      targetCtx.restore();
    };
    drawTerrestrialMesh(aCtx, 'rgba(96, 224, 255, 0.34)', 0.9);
    drawTerrestrialMesh(eCtx, 'rgba(72, 208, 255, 0.38)', 0.95);

    // 4. Thousands of Pinpoint Night City Lights clustered organically on real hubs
    const drawLights = (targetCtx, isEmissive) => {
      let lSeed = 4099;
      const lRand = () => {
        lSeed = (lSeed * 1664525 + 1013904223) >>> 0;
        return lSeed / 4294967296;
      };
      for (const [lon, lat, weight] of METRO_CLUSTERS) {
        const cx = ((lon + 180) / 360) * texW;
        const cy = ((90 - lat) / 180) * texH;
        const haloR = (11 + weight * 11) * scale;
        const grad = targetCtx.createRadialGradient(cx, cy, 0, cx, cy, haloR);
        grad.addColorStop(0, `rgba(255, 230, 178, ${0.78 * weight})`);
        grad.addColorStop(0.32, `rgba(128, 218, 255, ${0.26 * weight})`);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        targetCtx.fillStyle = grad;
        targetCtx.beginPath();
        targetCtx.arc(cx, cy, haloR, 0, TAU);
        targetCtx.fill();

        const dotCount = Math.round(28 * weight + 10);
        for (let k = 0; k < dotCount; k++) {
          const ang = lRand() * TAU;
          const dist = Math.pow(lRand(), 0.72) * (18 + weight * 14) * scale;
          const dx = cx + Math.cos(ang) * dist;
          const dy = cy + Math.sin(ang) * dist * 0.68;
          const isWarm = lRand() > 0.28;
          const sz = (0.75 + lRand() * 1.15) * scale;
          targetCtx.fillStyle = isWarm
            ? (isEmissive ? 'rgba(255, 224, 162, 0.88)' : 'rgba(255, 238, 198, 0.9)')
            : (isEmissive ? 'rgba(116, 228, 255, 0.72)' : 'rgba(148, 234, 255, 0.8)');
          targetCtx.fillRect(dx, dy, sz, sz);
        }
      }
    };
    drawLights(aCtx, false);
    drawLights(eCtx, true);

    return { albedo, emissive, bump };
  }

  function buildSoftGlowSprite() {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255, 255, 255, 1)');
    g.addColorStop(0.28, 'rgba(200, 244, 255, 0.9)');
    g.addColorStop(0.6, 'rgba(72, 208, 255, 0.35)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return c;
  }

  function detectSoftwareWebGL(renderer) {
    try {
      const gl = renderer?.getContext?.();
      if (!gl) return false;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const rendererStr = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : '';
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
    } catch {
      return false;
    }
  }

  // Fallback precomputed polygons for non-WebGL Canvas2D backup
  const PRECOMPUTED_CONTINENTS = CONTINENTS_RAW.map((poly) => ({
    lonRads: poly.map((p) => p[0] * DEG2RAD),
    cosLats: poly.map((p) => Math.cos(p[1] * DEG2RAD)),
    sinLats: poly.map((p) => Math.sin(p[1] * DEG2RAD)),
  }));

  class NexusEarthGlobe {
    constructor(canvas, options = {}) {
      this.canvas = canvas;
      this.options = options;
      this.mode = 'idle';
      this.energy = 0;
      this.targetEnergy = 0;
      this.quality = 'AUTO';
      this.activeOutageId = 'normal';
      this.selectedHubId = 'tokyo';
      this.inspectorDismissed = false;
      this.hubListener = typeof options.onHubChange === 'function' ? options.onHubChange : null;
      this.outageListener = typeof options.onOutageChange === 'function' ? options.onOutageChange : null;
      this.inspectorListener = typeof options.onInspectorChange === 'function' ? options.onInspectorChange : null;
      this.telemetry = {
        aiConfigured: false,
        online: false,
        latencyMs: 0,
        lastLatencyMs: 0,
        processing: false,
        pulseActive: false,
        status: 'idle',
        errorCount: 0,
      };

      // Initial framing: Atlantic / Europe / Africa / Americas facing camera cleanly like Video 1
      this.rotation = -1.72;
      this.tilt = 0.28;
      this.velRot = 0;
      this.velTilt = 0;
      this.targetRotation = null;
      this.targetTilt = null;
      this.camDist = 3.22;
      this.targetCamDist = 3.22;
      this.revealProgress = 0;

      this.activePointers = new Map();
      this.isDragging = false;
      this.dragMoved = false;
      this.lastPinchDist = null;
      this.lastPointer = { x: 0, y: 0 };

      this.rafId = null;
      this.lastTime = 0;
      this.lastRenderTime = 0;
      this.fps = 60;
      this.maxFps = 120;
      this.graphicsConfig = null;
      this.lastTexSize = 0;
      this.fpsSamples = new Float32Array(20);
      this.fpsPtr = 0;
      this.fpsCount = 0;
      this.isVisible = true;
      this.reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches || false;
      this.isWebDriver = Boolean(navigator.webdriver);
      this.isSoftwareGl = false;
      this.slowFrameCount = 0;
      this.useSoftwarePacing = this.isWebDriver;

      this.three = null;
      this.threeState = null;
      this.ctx2d = null;
      this.projectedHubs = [];
      this.atlasData = null;

      // Pre-allocated scratch helpers (zero per-frame allocations)
      this._projVec = null;
      this._worldPos = null;
      this._normVec = null;
      this._camDir = null;
      this._tmpPacketVec = null;

      this.onResize = this.resize.bind(this);
      this.onVisibility = () => {
        if (document.hidden) this.pauseLoop();
        else this.resumeLoop();
      };

      window.addEventListener('resize', this.onResize, { passive: true });
      document.addEventListener('visibilitychange', this.onVisibility);

      this.bindPointer();

      if (typeof IntersectionObserver !== 'undefined') {
        this.observer = new IntersectionObserver((entries) => {
          const entry = entries[0];
          this.isVisible = Boolean(entry && entry.isIntersecting);
          if (!this.isVisible) this.pauseLoop();
          else this.resumeLoop();
        }, { threshold: 0.05 });
        this.observer.observe(this.canvas);
      }

      this.initRenderer();
    }

    static getOutageScenarios() {
      return OUTAGE_SCENARIOS;
    }

    static getHubs() {
      return GLOBAL_HUBS;
    }

    getOutageScenario() {
      return OUTAGE_SCENARIOS.find((s) => s.id === this.activeOutageId) || OUTAGE_SCENARIOS[0];
    }

    getActiveInspector() {
      const sc = this.getOutageScenario();
      if (!sc || !sc.fault || this.inspectorDismissed) return null;
      return { scenarioId: sc.id, ...sc.fault };
    }

    setOutageScenario(scenarioId) {
      const next = OUTAGE_SCENARIOS.find((s) => s.id === scenarioId) || OUTAGE_SCENARIOS[0];
      this.activeOutageId = next.id;
      this.inspectorDismissed = false;
      if (next.focus) {
        const { rotY, tiltX } = rotationForLonLat(next.focus.lon, next.focus.lat);
        this.targetRotation = this.rotation + shortestAngleDelta(this.rotation, rotY);
        this.targetTilt = tiltX;
        this.velRot = 0;
        this.velTilt = 0;
      }
      this.refreshThreeRouteColors();
      this.updateFaultBeaconTransform();
      if (this.outageListener) this.outageListener(next);
      if (this.inspectorListener) this.inspectorListener(this.getActiveInspector());
      if (this.reducedMotion) this.renderFrame(performance.now());
      return next;
    }

    repairCable() {
      return this.setOutageScenario('normal');
    }

    dismissInspector() {
      this.inspectorDismissed = true;
      if (this.inspectorListener) this.inspectorListener(null);
    }

    focusHub(hubId) {
      const hub = GLOBAL_HUBS.find((h) => h.id === hubId) || GLOBAL_HUBS[0];
      this.selectedHubId = hub.id;
      const { rotY, tiltX } = rotationForLonLat(hub.lon, hub.lat);
      this.targetRotation = this.rotation + shortestAngleDelta(this.rotation, rotY);
      this.targetTilt = tiltX;
      this.velRot = 0;
      this.velTilt = 0;
      if (this.hubListener) this.hubListener(hub, this.getHubScreenPos(hub));
      if (this.reducedMotion) this.renderFrame(performance.now());
      return hub;
    }

    zoomIn() {
      this.targetCamDist = Math.max(1.92, this.targetCamDist - 0.34);
    }

    zoomOut() {
      this.targetCamDist = Math.min(4.35, this.targetCamDist + 0.34);
    }

    resetView() {
      this.targetCamDist = this.getDefaultCamDist();
      this.targetRotation = null;
      this.targetTilt = 0.28;
      this.velRot = 0.12;
      this.velTilt = 0;
      this.setOutageScenario('normal');
    }

    getDefaultCamDist() {
      const rect = this.canvas?.getBoundingClientRect?.();
      const aspect = rect && rect.height > 0 ? rect.width / rect.height : 1.4;
      // Scale distance smoothly so globe fills portrait mobile AND widescreen desktop cleanly
      if (aspect < 0.9) return 3.38;
      if (aspect < 1.25) return 3.16;
      return 2.98;
    }

    getHubScreenPos(hub) {
      const match = this.projectedHubs.find((p) => p.id === hub.id);
      if (match) return { x: match.sx, y: match.sy, visible: match.visible };
      return { x: 0.5, y: 0.45, visible: true };
    }

    bindPointer() {
      if (!this.canvas) return;
      this.canvas.style.cursor = 'grab';
      this.canvas.style.touchAction = 'none';

      this._onPointerDown = (e) => {
        if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
        this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        try {
          this.canvas.setPointerCapture(e.pointerId);
        } catch {
          // Safe fallback on synthetic PointerEvent in headless tests
        }
        // Cancel focus autopilot immediately when user grabs globe
        this.targetRotation = null;
        this.targetTilt = null;

        if (this.activePointers.size === 1) {
          this.isDragging = true;
          this.dragMoved = false;
          this.velRot = 0;
          this.velTilt = 0;
          this.lastPointer = { x: e.clientX, y: e.clientY };
          this.canvas.style.cursor = 'grabbing';
        } else if (this.activePointers.size === 2) {
          const pts = [...this.activePointers.values()];
          this.lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        }
      };

      this._onPointerMove = (e) => {
        if (this.activePointers.has(e.pointerId)) {
          this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }

        if (this.activePointers.size >= 2) {
          const pts = [...this.activePointers.values()];
          const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          if (this.lastPinchDist && dist > 10) {
            const scaleDelta = (this.lastPinchDist - dist) * 0.008;
            this.targetCamDist = Math.max(1.92, Math.min(4.35, this.targetCamDist + scaleDelta));
            this.dragMoved = true;
          }
          this.lastPinchDist = dist;
          return;
        }

        if (!this.isDragging) return;
        const dx = e.clientX - this.lastPointer.x;
        const dy = e.clientY - this.lastPointer.y;
        if (Math.abs(dx) > 2 || Math.abs(dy) > 2) this.dragMoved = true;

        const dRot = dx * 0.0068;
        const dTilt = dy * 0.0054;
        this.rotation += dRot;
        this.tilt = Math.max(-1.12, Math.min(1.12, this.tilt + dTilt));

        // Capture angular velocity for silky inertia release
        this.velRot = dRot * 28;
        this.velTilt = dTilt * 22;
        this.lastPointer = { x: e.clientX, y: e.clientY };
      };

      this._onPointerUp = (e) => {
        this.activePointers.delete(e.pointerId);
        try {
          if (this.canvas.hasPointerCapture?.(e.pointerId)) {
            this.canvas.releasePointerCapture(e.pointerId);
          }
        } catch {
          // Ignore
        }
        if (this.activePointers.size < 2) {
          this.lastPinchDist = null;
        }
        if (this.activePointers.size === 0 && this.isDragging) {
          this.isDragging = false;
          this.canvas.style.cursor = 'grab';
          if (!this.dragMoved && (e.target === this.canvas || !e.target)) {
            this.handleCanvasTap(e);
          }
        }
      };

      this._onWheel = (e) => {
        if (!e.ctrlKey && !e.shiftKey) return;
        e.preventDefault();
        this.targetCamDist = Math.max(1.92, Math.min(4.35, this.targetCamDist + e.deltaY * 0.0028));
      };

      this.canvas.addEventListener('pointerdown', this._onPointerDown);
      window.addEventListener('pointermove', this._onPointerMove, { passive: true });
      window.addEventListener('pointerup', this._onPointerUp);
      window.addEventListener('pointercancel', this._onPointerUp);
      this.canvas.addEventListener('wheel', this._onWheel, { passive: false });
    }

    handleCanvasTap(e) {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;
      let best = null;
      let bestDist = 0.095;
      for (const h of this.projectedHubs) {
        if (!h.visible) continue;
        const d = Math.hypot(h.sx - nx, h.sy - ny);
        if (d < bestDist) {
          bestDist = d;
          best = h.hub;
        }
      }
      if (best) {
        this.focusHub(best.id);
      }
    }

    async initRenderer() {
      this.camDist = this.getDefaultCamDist();
      this.targetCamDist = this.camDist;

      try {
        const THREE = await import('/vendor/three/three.module.js');
        if (!this.canvas) return;
        this.three = THREE;
        this._projVec = new THREE.Vector3();
        this._worldPos = new THREE.Vector3();
        this._normVec = new THREE.Vector3();
        this._camDir = new THREE.Vector3();
        this._tmpPacketVec = new THREE.Vector3();

        // Bind context loss protection before/after renderer setup
        this._onContextLost = (ev) => {
          ev.preventDefault();
          this.pauseLoop();
        };
        this._onContextRestored = () => {
          this.resize();
          this.resumeLoop();
        };
        this.canvas.addEventListener('webglcontextlost', this._onContextLost);
        this.canvas.addEventListener('webglcontextrestored', this._onContextRestored);

        const renderer = new THREE.WebGLRenderer({
          canvas: this.canvas,
          antialias: !this.isWebDriver,
          alpha: true,
          powerPreference: 'high-performance',
        });

        this.isSoftwareGl = detectSoftwareWebGL(renderer);
        if (this.isSoftwareGl) {
          this.useSoftwarePacing = true;
        }

        this.setupThreeScene(THREE, renderer);
        this.resize();
        const isGated = Boolean(document.querySelector('#authGate:not([hidden]), #onboardingGate:not([hidden])'));
        if (!isGated) {
          this.resumeLoop();
        }

        // Stream in 50m world-atlas geometry after initial paint so startup never stutters
        setTimeout(() => {
          loadWorldAtlas().then((atlas) => {
            if (atlas && this.threeState) {
              this.atlasData = atlas;
              this.upgradeGlobeTextures(atlas);
            }
          });
        }, 350);
        return;
      } catch {
        this.three = null;
        this.threeState = null;
        this.ctx2d = this.canvas.getContext('2d', { alpha: true });
        this.resize();
        this.resumeLoop();
      }
    }

    getResolvedGraphics() {
      const core = typeof window !== 'undefined' ? window.NexusGraphicsCore : null;
      if (core) {
        return core.resolveEffectiveGraphics(this.graphicsConfig || {}, {
          viewportWidth: typeof window !== 'undefined' ? window.innerWidth : 1280,
          devicePixelRatio: typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1,
          isSoftwareGl: this.isSoftwareGl || this.isWebDriver,
        });
      }
      return {
        effectiveDpr: (this.quality === 'LOW' || this.isSoftwareGl) ? 1 : Math.min(window.devicePixelRatio || 1, 1.75),
        effectiveTexture: (this.quality === 'LOW' || this.isSoftwareGl) ? 1024 : 2048,
        maxFps: this.maxFps || 120,
        atmosphere: true,
        shadowsGlow: 'high',
        effectiveParticleScale: 0.9,
      };
    }

    getPreferredTexSize() {
      const resolved = this.getResolvedGraphics();
      return resolved.effectiveTexture || 2048;
    }

    applyTexturePack(pack) {
      const st = this.threeState;
      const THREE = this.three;
      if (!st || !THREE || !pack) return;

      const maxAniso = Math.min(8, st.renderer.capabilities.getMaxAnisotropy?.() || 4);

      const albedoTex = new THREE.CanvasTexture(pack.albedo);
      albedoTex.colorSpace = THREE.SRGBColorSpace;
      albedoTex.anisotropy = maxAniso;

      const emissiveTex = new THREE.CanvasTexture(pack.emissive);
      emissiveTex.colorSpace = THREE.SRGBColorSpace;
      emissiveTex.anisotropy = maxAniso;

      const bumpTex = new THREE.CanvasTexture(pack.bump);
      bumpTex.colorSpace = THREE.NoColorSpace;
      bumpTex.anisotropy = maxAniso;

      const oldMaps = st.ownedTextures || [];
      st.sphereMat.map = albedoTex;
      st.sphereMat.emissiveMap = emissiveTex;
      st.sphereMat.bumpMap = bumpTex;
      st.sphereMat.roughnessMap = bumpTex;
      st.sphereMat.needsUpdate = true;

      st.ownedTextures = [albedoTex, emissiveTex, bumpTex];
      oldMaps.forEach((t) => {
        try { t.dispose(); } catch {}
      });
    }

    upgradeGlobeTextures(atlas) {
      if (!this.threeState) return;
      const targetSize = this.getPreferredTexSize();
      if (this.lastTexSize === targetSize && this.threeState.ownedTextures?.length > 0) return;
      this.lastTexSize = targetSize;
      const pack = buildEarthTexturePack(atlas, targetSize);
      this.applyTexturePack(pack);
    }

    setupThreeScene(THREE, renderer) {
      const resolved = this.getResolvedGraphics();
      const isSoft = this.isSoftwareGl || this.isWebDriver;
      this.maxFps = isSoft ? 30 : Math.max(24, Math.min(277, Number(resolved.maxFps || 120)));
      const safeDpr = isSoft ? 1.0 : Math.min(window.devicePixelRatio || 1, resolved.effectiveDpr || 1.35);
      renderer.setPixelRatio(safeDpr);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.18;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
      camera.position.set(0, 0.14, this.camDist);
      camera.lookAt(0, 0, 0);

      const globeGroup = new THREE.Group();
      scene.add(globeGroup);

      // Sculpting directional lighting for physical 3D globe shading
      scene.add(new THREE.AmbientLight('#18365c', 0.62));
      const keyLight = new THREE.DirectionalLight('#8ce0ff', 1.55);
      keyLight.position.set(2.2, 2.8, 2.5);
      scene.add(keyLight);
      const fillLight = new THREE.DirectionalLight('#1e5cb8', 0.72);
      fillLight.position.set(-2.5, -1.2, 1.4);
      scene.add(fillLight);
      const backRim = new THREE.DirectionalLight('#4ad8ff', 0.95);
      backRim.position.set(-1.6, 2.4, -2.8);
      scene.add(backRim);

      // 1. Sculpted Dark Obsidian Earth Sphere
      const segs = isSoft ? 32 : 56;
      const atmosSegs = isSoft ? 20 : 36;
      const sphereGeo = new THREE.SphereGeometry(1, segs, segs);
      const sphereMat = new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.78,
        metalness: 0.16,
        bumpScale: 0.018,
        emissive: new THREE.Color('#c8ecff'),
        emissiveIntensity: 0.74,
      });
      const earthMesh = new THREE.Mesh(sphereGeo, sphereMat);
      globeGroup.add(earthMesh);

      // 2. Signature Video-1 Crisp Electric Ice-Cyan Horizon Crescent + Intro Sweep Shader
      const rimGeo = new THREE.SphereGeometry(1.032, segs, segs);
      const rimMat = new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color('#4be0ff') },
          uDeepColor: { value: new THREE.Color('#1374f0') },
          uPulse: { value: 0.0 },
          uReveal: { value: this.reducedMotion ? 1.0 : 0.05 },
        },
        vertexShader: `
          varying vec3 vNormal;
          varying vec3 vViewPos;
          varying vec3 vObjPos;
          void main() {
            vObjPos = normalize(position);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vViewPos = -mv.xyz;
            vNormal = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform vec3 uDeepColor;
          uniform float uPulse;
          uniform float uReveal;
          varying vec3 vNormal;
          varying vec3 vViewPos;
          varying vec3 vObjPos;
          void main() {
            vec3 viewDir = normalize(vViewPos);
            float ndv = max(0.0, dot(viewDir, normalize(vNormal)));
            float rim = pow(1.0 - ndv, 4.4);
            float topAccent = smoothstep(-0.35, 0.95, vObjPos.y + 0.18 * (1.0 - abs(vObjPos.x)));
            float sweepGate = smoothstep(0.95 - uReveal * 1.9, 1.15 - uReveal * 1.9, vObjPos.y);
            vec3 col = mix(uDeepColor, uColor, clamp(rim * 1.15 + topAccent * 0.4, 0.0, 1.0));
            float alpha = clamp(rim * (0.62 + topAccent * 0.56 + uPulse * 0.38) * sweepGate, 0.0, 0.95);
            gl_FragColor = vec4(col, alpha);
          }
        `,
        side: THREE.FrontSide,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      });
      const rimMesh = new THREE.Mesh(rimGeo, rimMat);
      scene.add(rimMesh);

      // Outer deep atmospheric scatter shell
      const atmosGeo = new THREE.SphereGeometry(1.105, atmosSegs, atmosSegs);
      const atmosMat = new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color('#2ab8ff') },
          uPulse: { value: 0.0 },
        },
        vertexShader: `
          varying vec3 vNormal;
          varying vec3 vViewPos;
          void main() {
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vViewPos = -mv.xyz;
            vNormal = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform float uPulse;
          varying vec3 vNormal;
          varying vec3 vViewPos;
          void main() {
            vec3 viewDir = normalize(vViewPos);
            float fresnel = pow(1.0 - max(0.0, dot(viewDir, -normalize(vNormal))), 3.8);
            float alpha = clamp(fresnel * (0.48 + uPulse * 0.25), 0.0, 0.72);
            gl_FragColor = vec4(uColor, alpha);
          }
        `,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      });
      const atmosMesh = new THREE.Mesh(atmosGeo, atmosMat);
      scene.add(atmosMesh);

      // 3. Multi-strand Optical Backbone Bundles & Smooth Circular Photon Packets
      const routeObjects = [];
      const packetList = [];
      const packetColors = [];

      for (const route of BACKBONE_ROUTES) {
        const fromHub = GLOBAL_HUBS.find((h) => h.id === route.from);
        const toHub = GLOBAL_HUBS.find((h) => h.id === route.to);
        if (!fromHub || !toHub) continue;

        const startV = new THREE.Vector3(...latLonToVec3Arr(fromHub.lon, fromHub.lat, 1.008));
        const endV = new THREE.Vector3(...latLonToVec3Arr(toHub.lon, toHub.lat, 1.008));
        const dist = startV.distanceTo(endV);
        const rawStrands = route.strands || 4;
        const strandCount = isSoft ? Math.min(2, rawStrands) : rawStrands;
        const routeMeshes = [];

        for (let s = 0; s < strandCount; s++) {
          const offsetFrac = strandCount > 1 ? (s / (strandCount - 1) - 0.5) : 0;
          const mid = startV.clone().add(endV).multiplyScalar(0.5);
          const sideAxis = startV.clone().cross(endV);
          if (sideAxis.lengthSq() > 0.0001) sideAxis.normalize();
          else sideAxis.set(0, 1, 0);

          mid.addScaledVector(sideAxis, offsetFrac * 0.095);
          mid.normalize().multiplyScalar(1.022 + dist * (0.125 + Math.abs(offsetFrac) * 0.036));

          const q1 = startV.clone().lerp(mid, 0.5).addScaledVector(sideAxis, offsetFrac * 0.03).normalize().multiplyScalar(1.012 + dist * 0.068);
          const q2 = endV.clone().lerp(mid, 0.5).addScaledVector(sideAxis, offsetFrac * 0.03).normalize().multiplyScalar(1.012 + dist * 0.068);
          const curve = new THREE.CatmullRomCurve3([startV, q1, mid, q2, endV]);
          const pts = curve.getPoints(isSoft ? 16 : 48);
          const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
          const baseCol = route.type === 'coral' ? '#ff6446' : '#32d8ff';
          const isCenter = s === Math.floor(strandCount / 2);
          const lineMat = new THREE.LineBasicMaterial({
            color: baseCol,
            transparent: true,
            opacity: isCenter ? 0.72 : 0.34,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          });
          const line = new THREE.Line(lineGeo, lineMat);
          globeGroup.add(line);
          routeMeshes.push({ line, mat: lineMat, baseColor: baseCol, curve, isCenter });

          // Two photon packets on main strands + one on outer filaments
          const pkPerStrand = isCenter ? 2 : (s % 2 === 0 ? 1 : 0);
          for (let pIdx = 0; pIdx < pkPerStrand; pIdx++) {
            packetList.push({
              curve,
              t: (packetList.length * 0.17 + pIdx * 0.5) % 1,
              speed: 0.14 + (packetList.length % 5) * 0.032,
              route,
              isCoral: route.type === 'coral',
            });
            if (route.type === 'coral') {
              packetColors.push(1.0, 0.58, 0.38);
            } else {
              packetColors.push(0.45, 0.94, 1.0);
            }
          }
        }
        routeObjects.push({ route, strands: routeMeshes });
      }

      const spriteTex = new THREE.CanvasTexture(buildSoftGlowSprite());
      spriteTex.colorSpace = THREE.SRGBColorSpace;
      const packetPositions = new Float32Array(packetList.length * 3);
      const packetGeo = new THREE.BufferGeometry();
      packetGeo.setAttribute('position', new THREE.BufferAttribute(packetPositions, 3));
      packetGeo.setAttribute('color', new THREE.Float32BufferAttribute(packetColors, 3));
      const packetMat = new THREE.PointsMaterial({
        size: 0.048,
        map: spriteTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.96,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        sizeAttenuation: true,
      });
      const packetPoints = new THREE.Points(packetGeo, packetMat);
      globeGroup.add(packetPoints);

      // 4. Interactive City Hub Beacons (clean luminous nodes)
      const hubMeshes = [];
      const sharedBeaconGeo = new THREE.SphereGeometry(0.013, 12, 12);
      const sharedHaloGeo = new THREE.RingGeometry(0.019, 0.033, 24);
      for (const hub of GLOBAL_HUBS) {
        const pos = new THREE.Vector3(...latLonToVec3Arr(hub.lon, hub.lat, 1.012));
        const beaconMat = new THREE.MeshBasicMaterial({ color: '#dff8ff' });
        const beacon = new THREE.Mesh(sharedBeaconGeo, beaconMat);
        beacon.position.copy(pos);

        const haloMat = new THREE.MeshBasicMaterial({
          color: '#3ad5ff',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.64,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const halo = new THREE.Mesh(sharedHaloGeo, haloMat);
        halo.position.copy(pos.clone().multiplyScalar(1.003));
        halo.lookAt(pos.clone().multiplyScalar(2));

        globeGroup.add(beacon, halo);
        hubMeshes.push({ hub, beacon, beaconMat, halo, haloMat, pos });
      }

      // 5. Pulsing 3D Outage Fault Shockwave Assembly (3 concentric crimson wave rings + core)
      const faultGroup = new THREE.Group();
      faultGroup.visible = false;
      const faultCore = new THREE.Mesh(
        new THREE.SphereGeometry(0.022, 16, 16),
        new THREE.MeshBasicMaterial({ color: '#ff3b63' })
      );
      faultGroup.add(faultCore);
      const faultRings = [];
      for (let r = 0; r < 3; r++) {
        const ringMat = new THREE.MeshBasicMaterial({
          color: '#ff2d55',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.028, 0.044, 36), ringMat);
        faultGroup.add(ring);
        faultRings.push({ ring, mat: ringMat, phase: r * 0.333 });
      }
      globeGroup.add(faultGroup);

      // 6. Subtle deep-space background starfield with soft circular glow sprite
      const starCount = 200;
      const starGeo = new THREE.BufferGeometry();
      const starPos = new Float32Array(starCount * 3);
      for (let i = 0; i < starCount; i++) {
        const r = 7 + (i % 9) * 1.1;
        const a = i * 2.39996;
        const b = ((i * 0.618) % 1) * Math.PI - Math.PI * 0.5;
        starPos[i * 3] = r * Math.cos(b) * Math.cos(a);
        starPos[i * 3 + 1] = r * Math.sin(b);
        starPos[i * 3 + 2] = -3 - Math.abs(r * Math.cos(b) * Math.sin(a));
      }
      starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
      const starMat = new THREE.PointsMaterial({
        color: '#a4e4ff',
        size: 0.065,
        map: spriteTex,
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      scene.add(new THREE.Points(starGeo, starMat));

      this.threeState = {
        renderer,
        scene,
        camera,
        globeGroup,
        sphereMat,
        rimMesh,
        rimMat,
        atmosMesh,
        atmosMat,
        routeObjects,
        packetList,
        packetGeo,
        packetMat,
        hubMeshes,
        faultGroup,
        faultRings,
        ownedTextures: [],
        spriteTex,
      };

      // Immediately render with lightweight obsidian continent texture, then upgrade with 50m world-atlas
      const bootPack = buildEarthTexturePack(this.atlasData, isSoft ? 512 : 1024);
      this.applyTexturePack(bootPack);
      this.setGraphicsConfig(this.graphicsConfig || { preset: 'auto', maxFps: this.maxFps });
      this.refreshThreeRouteColors();
      this.updateFaultBeaconTransform();
    }

    updateFaultBeaconTransform() {
      const st = this.threeState;
      const THREE = this.three;
      if (!st || !THREE) return;
      const sc = this.getOutageScenario();
      if (!sc || !sc.fault) {
        st.faultGroup.visible = false;
        return;
      }
      const pos = new THREE.Vector3(...latLonToVec3Arr(sc.fault.lon, sc.fault.lat, 1.016));
      st.faultGroup.position.copy(pos);
      st.faultGroup.lookAt(pos.clone().multiplyScalar(2));
      st.faultGroup.visible = true;
    }

    refreshThreeRouteColors() {
      if (!this.threeState || !this.three) return;
      const scenario = this.getOutageScenario();
      const cutCorridors = new Set(scenario.corridors || []);
      for (const ro of this.threeState.routeObjects) {
        const isCut = cutCorridors.has(ro.route.corridor);
        const isReroute = scenario.id !== 'normal' && !isCut && ro.route.type === 'cyan';
        for (let i = 0; i < ro.strands.length; i++) {
          const st = ro.strands[i];
          if (isCut) {
            st.mat.color.set('#ff2b55');
            st.mat.opacity = st.isCenter ? 0.92 : 0.62;
          } else if (isReroute) {
            st.mat.color.set('#66f6ff');
            st.mat.opacity = st.isCenter ? 0.88 : 0.48;
          } else {
            st.mat.color.set(st.baseColor);
            st.mat.opacity = st.isCenter ? 0.72 : 0.34;
          }
        }
      }
    }

    setGraphicsConfig(cfg = {}) {
      this.graphicsConfig = cfg && typeof cfg === 'object' ? { ...cfg } : {};
      const resolved = this.getResolvedGraphics();
      this.maxFps = Math.max(24, Math.min(277, Number(resolved.maxFps || 120)));

      if (this.threeState?.renderer) {
        this.threeState.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, resolved.effectiveDpr || 1.75));
        if (this.threeState.atmosMesh) {
          this.threeState.atmosMesh.visible = resolved.atmosphere !== false;
        }
        if (this.threeState.rimMesh) {
          this.threeState.rimMesh.visible = resolved.shadowsGlow !== 'off';
        }
        if (this.threeState.packetMat) {
          const glowBoost = resolved.shadowsGlow === 'off' ? 0.55 : (resolved.shadowsGlow === 'ultra' ? 1.0 : 0.92);
          this.threeState.packetMat.opacity = glowBoost;
          this.threeState.packetMat.size = 0.044 * Math.max(0.65, Math.min(1.25, resolved.effectiveParticleScale || 0.9));
        }
        if (this.atlasData) {
          this.upgradeGlobeTextures(this.atlasData);
        }
      }
      this.resize();
    }

    setQuality(quality) {
      this.quality = String(quality || 'AUTO').toUpperCase();
      const map = { AUTO: 'auto', LOW: 'baixo', MEDIUM: 'medio', HIGH: 'alto', ULTRA: 'ultra' };
      const preset = map[this.quality] || 'auto';
      this.setGraphicsConfig({ ...(this.graphicsConfig || {}), preset });
    }

    resize() {
      if (!this.canvas) return;
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;

      if (this.threeState) {
        const { renderer, camera } = this.threeState;
        const w = Math.max(220, Math.round(rect.width));
        const h = Math.max(200, Math.round(rect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
        if (!this.isDragging && this.targetRotation === null) {
          this.targetCamDist = this.getDefaultCamDist();
        }
      } else if (this.ctx2d) {
        const resolved = this.getResolvedGraphics();
        const scale = Math.min(window.devicePixelRatio || 1, resolved.effectiveDpr || 1.5);
        const w = Math.max(260, Math.round(rect.width * scale));
        const h = Math.max(220, Math.round(rect.height * scale));
        if (this.canvas.width !== w || this.canvas.height !== h) {
          this.canvas.width = w;
          this.canvas.height = h;
        }
      }
    }

    setMode(mode, energy = 0) {
      this.mode = mode || 'idle';
      this.targetEnergy = Math.max(0, Math.min(1, Number(energy) || 0));
      if (this.reducedMotion) this.renderFrame(performance.now());
    }

    setSystemTelemetry(patch = {}) {
      this.telemetry = { ...this.telemetry, ...patch };
      if (this.reducedMotion) this.renderFrame(performance.now());
    }

    getFps() {
      return this.fps;
    }

    start() {
      this.resumeLoop();
    }

    pauseLoop() {
      if (this.rafId) {
        clearTimeout(this.rafId);
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    resumeLoop() {
      if (this.rafId || document.hidden || !this.isVisible) return;
      const startGated = Boolean(document.querySelector('#authGate:not([hidden]), #onboardingGate:not([hidden])'));
      if (startGated) return;
      if (this.reducedMotion) {
        this.revealProgress = 1;
        this.renderFrame(performance.now(), 0.016);
        return;
      }
      this.lastTime = performance.now();
      this.lastRenderTime = this.lastTime;
      const tick = (now) => {
        if (!this.isVisible || document.hidden) {
          this.rafId = null;
          return;
        }
        const gated = Boolean(document.querySelector('#authGate:not([hidden]), #onboardingGate:not([hidden])'));
        if (gated) {
          this.rafId = null;
          return;
        }
        let minFrameMs = this.maxFps >= 277 ? 0 : (1000 / Math.max(24, Math.min(277, this.maxFps)));
        if (this.isSoftwareGl || this.isWebDriver) {
          minFrameMs = Math.max(minFrameMs, 48);
        }
        if (minFrameMs > 0 && (now - this.lastRenderTime) < (minFrameMs * 0.88)) {
          this.rafId = requestAnimationFrame(tick);
          return;
        }
        const rawDt = now - this.lastRenderTime;
        const dt = Math.min(0.05, Math.max(0.001, rawDt / 1000));
        this.lastTime = now;
        this.lastRenderTime = now;

        const instantFps = Math.min(277, 1 / dt);
        this.fpsSamples[this.fpsPtr] = instantFps;
        this.fpsPtr = (this.fpsPtr + 1) % this.fpsSamples.length;
        if (this.fpsCount < this.fpsSamples.length) this.fpsCount++;
        let sum = 0;
        for (let i = 0; i < this.fpsCount; i++) sum += this.fpsSamples[i];
        this.fps = Math.min(this.maxFps, Math.round(sum / this.fpsCount));

        // Intro Video-1 crescent horizon reveal
        if (this.revealProgress < 1) {
          this.revealProgress = Math.min(1, this.revealProgress + dt * 0.9);
        }

        const isPulse = Boolean(this.telemetry.pulseActive || this.telemetry.processing);
        if (!this.isDragging) {
          if (this.targetRotation !== null && this.targetTilt !== null) {
            const dR = this.targetRotation - this.rotation;
            const dT = this.targetTilt - this.tilt;
            const step = Math.min(1, dt * 4.4);
            this.rotation += dR * step;
            this.tilt += dT * step;
            if (Math.abs(dR) < 0.004 && Math.abs(dT) < 0.004) {
              this.targetRotation = null;
              this.targetTilt = null;
            }
          } else {
            // Smooth inertia decay + continuous gentle auto-rotation
            const idleSpin = isPulse ? 0.22 : 0.092;
            this.rotation += (idleSpin + this.velRot) * dt;
            this.tilt = Math.max(-1.12, Math.min(1.12, this.tilt + this.velTilt * dt));
            const decay = Math.exp(-dt * 4.5);
            this.velRot *= decay;
            this.velTilt *= decay;
          }
        }

        // Smooth camera zoom glide
        this.camDist += (this.targetCamDist - this.camDist) * Math.min(1, dt * 7);

        const desired = isPulse ? Math.max(this.targetEnergy, 0.72) : (this.targetEnergy * 0.35);
        this.energy += (desired - this.energy) * Math.min(1, dt * 8);

        const drawStart = performance.now();
        this.renderFrame(now, dt);
        const drawMs = performance.now() - drawStart;

        if (drawMs > 28) {
          this.slowFrameCount++;
          if (this.slowFrameCount > 3) this.useSoftwarePacing = true;
        }

        if (this.useSoftwarePacing) {
          const delay = Math.max(95, Math.round(drawMs * 2));
          this.rafId = setTimeout(() => {
            this.rafId = requestAnimationFrame(tick);
          }, delay);
        } else {
          this.rafId = requestAnimationFrame(tick);
        }
      };
      this.rafId = requestAnimationFrame(tick);
    }

    renderFrame(now, dt = 0.016) {
      if (this.threeState) {
        this.renderThree(now, dt);
      } else if (this.ctx2d) {
        this.renderCanvas2d(now);
      }
      const selected = GLOBAL_HUBS.find((h) => h.id === this.selectedHubId);
      if (selected && this.hubListener) {
        this.hubListener(selected, this.getHubScreenPos(selected));
      }
    }

    renderThree(now, dt) {
      const st = this.threeState;
      const THREE = this.three;
      if (!st || !THREE) return;

      st.globeGroup.rotation.y = this.rotation;
      st.globeGroup.rotation.x = this.tilt;
      st.camera.position.z = this.camDist;
      st.camera.position.y = 0.14;
      st.camera.lookAt(0, 0, 0);

      st.rimMat.uniforms.uPulse.value = this.energy;
      st.rimMat.uniforms.uReveal.value = this.revealProgress;
      st.atmosMat.uniforms.uPulse.value = this.energy;

      // Update photon packets smoothly along every geodesic bundle (zero heap allocations)
      const attr = st.packetGeo.attributes.position;
      const scenario = this.getOutageScenario();
      const cutSet = new Set(scenario.corridors || []);
      const tmpPt = this._tmpPacketVec || new THREE.Vector3();
      for (let i = 0; i < st.packetList.length; i++) {
        const pk = st.packetList[i];
        const isCut = cutSet.has(pk.route.corridor);
        const isBypass = scenario.id !== 'normal' && !isCut && pk.route.type === 'cyan';
        const speedMul = isCut ? 0.18 : (isBypass ? 1.55 : 1.0) + this.energy * 0.65;
        pk.t = (pk.t + dt * pk.speed * speedMul) % 1;
        pk.curve.getPoint(pk.t, tmpPt);
        attr.setXYZ(i, tmpPt.x, tmpPt.y, tmpPt.z);
      }
      attr.needsUpdate = true;

      // Animate 3D outage crimson shockwave ripples
      if (st.faultGroup.visible) {
        const tSec = now * 0.0012;
        for (let r = 0; r < st.faultRings.length; r++) {
          const fr = st.faultRings[r];
          const cyc = (tSec + fr.phase) % 1;
          const scVal = 0.65 + cyc * 3.1;
          fr.ring.scale.set(scVal, scVal, 1);
          fr.mat.opacity = (1 - cyc) * 0.85;
        }
      }

      // Compute projected hub positions using pre-allocated vectors
      this._camDir.copy(st.camera.position).normalize();
      this.projectedHubs = [];

      for (const hm of st.hubMeshes) {
        const isSelected = hm.hub.id === this.selectedHubId;
        const scale = isSelected ? (1.45 + 0.25 * Math.sin(now * 0.005)) : 1.0;
        hm.halo.scale.set(scale, scale, 1);
        hm.haloMat.color.set(isSelected ? '#ff8b4d' : '#3ad5ff');
        hm.haloMat.opacity = isSelected ? 0.95 : 0.56;

        hm.beacon.getWorldPosition(this._worldPos);
        this._normVec.copy(this._worldPos).normalize();
        const visible = this._normVec.dot(this._camDir) > 0.14;
        this._projVec.copy(this._worldPos).project(st.camera);
        this.projectedHubs.push({
          id: hm.hub.id,
          hub: hm.hub,
          sx: (this._projVec.x + 1) * 0.5,
          sy: (-this._projVec.y + 1) * 0.5,
          visible,
        });
      }

      st.renderer.render(st.scene, st.camera);
    }

    renderCanvas2d(now) {
      const ctx = this.ctx2d;
      if (!ctx || !this.canvas) return;
      const w = this.canvas.width;
      const h = this.canvas.height;
      const cx = w * 0.5;
      const cy = h * 0.5;
      const R = Math.min(w, h) * 0.42;
      const cosT = Math.cos(this.tilt);
      const sinT = Math.sin(this.tilt);

      ctx.clearRect(0, 0, w, h);

      const halo = ctx.createRadialGradient(cx, cy, R * 0.92, cx, cy, R * 1.14);
      halo.addColorStop(0, 'rgba(42, 200, 255, 0)');
      halo.addColorStop(0.52, `rgba(58, 213, 255, ${0.48 + this.energy * 0.22})`);
      halo.addColorStop(1, 'rgba(18, 120, 220, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.14, 0, TAU);
      ctx.fill();

      const sg = ctx.createRadialGradient(cx - R * 0.28, cy - R * 0.35, R * 0.05, cx, cy, R);
      sg.addColorStop(0, '#0c1d38');
      sg.addColorStop(0.55, '#040a16');
      sg.addColorStop(1, '#02050c');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      ctx.clip();

      const project = (lonRad, cosLat, sinLat) => {
        const lon = lonRad + this.rotation;
        const x0 = cosLat * Math.sin(lon);
        const z0 = cosLat * Math.cos(lon);
        const y1 = sinLat * cosT - z0 * sinT;
        const z1 = sinLat * sinT + z0 * cosT;
        return { x: cx + x0 * R, y: cy - y1 * R, z: z1 };
      };

      for (const cont of PRECOMPUTED_CONTINENTS) {
        ctx.beginPath();
        let started = false;
        for (let i = 0; i < cont.lonRads.length; i++) {
          const p = project(cont.lonRads[i], cont.cosLats[i], cont.sinLats[i]);
          if (p.z > -0.04) {
            if (!started) { ctx.moveTo(p.x, p.y); started = true; }
            else ctx.lineTo(p.x, p.y);
          } else started = false;
        }
        ctx.fillStyle = 'rgba(14, 30, 56, 0.78)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(72, 198, 245, 0.45)';
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }

      const scenario = this.getOutageScenario();
      const cutSet = new Set(scenario.corridors || []);
      const pktT = (now * 0.0005) % 1;

      this.projectedHubs = [];
      const hubPts = {};
      for (const hub of GLOBAL_HUBS) {
        const latR = hub.lat * DEG2RAD;
        const p = project(hub.lon * DEG2RAD, Math.cos(latR), Math.sin(latR));
        hubPts[hub.id] = p;
        this.projectedHubs.push({ id: hub.id, hub, sx: p.x / w, sy: p.y / h, visible: p.z > 0.1 });
      }

      ctx.globalCompositeOperation = 'lighter';
      for (let idx = 0; idx < BACKBONE_ROUTES.length; idx++) {
        const r = BACKBONE_ROUTES[idx];
        const a = hubPts[r.from];
        const b = hubPts[r.to];
        if (!a || !b || a.z < -0.1 || b.z < -0.1) continue;
        const isCut = cutSet.has(r.corridor);
        const stroke = isCut ? 'rgba(255, 58, 92, 0.8)' : (r.type === 'coral' ? 'rgba(255, 118, 72, 0.65)' : 'rgba(56, 212, 255, 0.62)');
        const mx = (a.x + b.x) * 0.5 + ((a.x + b.x) * 0.5 - cx) * 0.24;
        const my = (a.y + b.y) * 0.5 + ((a.y + b.y) * 0.5 - cy) * 0.24;
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(mx, my, b.x, b.y);
        ctx.stroke();

        const t = (pktT + idx * 0.17) % 1;
        const inv = 1 - t;
        const qx = inv * inv * a.x + 2 * inv * t * mx + t * t * b.x;
        const qy = inv * inv * a.y + 2 * inv * t * my + t * t * b.y;
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(qx, qy, 2.4, 0, TAU);
        ctx.fill();
      }

      for (const ph of this.projectedHubs) {
        if (!ph.visible) continue;
        const p = hubPts[ph.id];
        const sel = ph.id === this.selectedHubId;
        ctx.fillStyle = sel ? '#ff8b52' : '#7ae8ff';
        ctx.beginPath();
        ctx.arc(p.x, p.y, sel ? 4.2 : 2.6, 0, TAU);
        ctx.fill();
      }
      ctx.restore();

      ctx.strokeStyle = 'rgba(128, 232, 255, 0.86)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(cx, cy, R, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
    }

    stop() {
      this.pauseLoop();
      window.removeEventListener('resize', this.onResize);
      document.removeEventListener('visibilitychange', this.onVisibility);
      if (this.canvas) {
        if (this._onPointerDown) this.canvas.removeEventListener('pointerdown', this._onPointerDown);
        if (this._onWheel) this.canvas.removeEventListener('wheel', this._onWheel);
        if (this._onContextLost) this.canvas.removeEventListener('webglcontextlost', this._onContextLost);
        if (this._onContextRestored) this.canvas.removeEventListener('webglcontextrestored', this._onContextRestored);
      }
      if (this._onPointerMove) window.removeEventListener('pointermove', this._onPointerMove);
      if (this._onPointerUp) {
        window.removeEventListener('pointerup', this._onPointerUp);
        window.removeEventListener('pointercancel', this._onPointerUp);
      }
      if (this.observer) {
        this.observer.disconnect();
        this.observer = null;
      }
      if (this.threeState) {
        const st = this.threeState;
        st.ownedTextures?.forEach((t) => { try { t.dispose(); } catch {} });
        try { st.spriteTex?.dispose(); } catch {}
        st.scene?.traverse((obj) => {
          if (obj.geometry) try { obj.geometry.dispose(); } catch {}
          if (obj.material) {
            if (Array.isArray(obj.material)) obj.material.forEach((m) => { try { m.dispose(); } catch {} });
            else try { obj.material.dispose(); } catch {}
          }
        });
        try { st.renderer?.dispose(); } catch {}
        this.threeState = null;
      }
    }
  }

  root.NexusEarthGlobe = NexusEarthGlobe;
}(window));
