// The Turning: Shelter. Where a game can start and who can play it. Data only.
// Code: MIT, see LICENSE. The story text in this file: © 2026 Jan Dvorak, all rights reserved, see COPYRIGHT.md.
// Climates and the fate of each region follow the encyclopedia entry "The Turning". People, firms and sites are invented for the game.
// How far the sea comes follows the crustal displacement simulation by polewanderer (https://x.com/polewanderer/status/2138068598673572019). Baikal leaving its bed is an addition.
const WORLD = (() => {
const PLACES = {
  hida: { n: 'Hida Mountains', land: 'Japan', fate: 'Becomes temperate. The Emperor is alive somewhere to the south.',
    d: 'Deep snow covers the hard rock of Hida. The government has begun to take the warnings seriously. The sea will sweep inland along the valleys, leaving the high ground above water. Recovery here should be quicker than in most places.',
    at: [36.3, 137.5], water: 1, grow: 1.1, turb: 1, cold: 0, temp: [9, 14, 9], out: 0, raid: 1, auth: 70, court: 'the court',
    cover: 'seismic laboratory', gov: 'Facility 7', govline: 'The ministry puts you in charge of a mountain in Hida. You have the funds to start digging. If anyone asks, you\'re building a seismic laboratory.',
    org: { n: 'Tanigawa Mutual', d: 'A life insurer whose own figures convinced the directors to start digging.', fx: { off: 10, archive: 15 } },
    sur: 'Mori', m: ['Kenji', 'Takumi', 'Hiroshi', 'Shōta', 'Daichi', 'Satoru', 'Ryō', 'Isamu', 'Kazuo', 'Noboru', 'Tetsuya', 'Makoto', 'Yūta', 'Osamu', 'Shin', 'Haruki', 'Ren'], f: ['Yuki', 'Haruka', 'Setsuko', 'Aoi', 'Naoko', 'Emi', 'Chiyo', 'Midori', 'Sakura', 'Fumiko', 'Rin', 'Tomoko', 'Hina', 'Kaede', 'Ayumi', 'Michiko'],
    wave: ['The water rises', 'The sea comes up the valley carrying whole towns with it. At the last bend below the gate the water stops rising. For a day only the high ground of Japan shows above the sea. Then the current reverses, dragging the wreckage back down the valley.'],
    sub: {} },
  lipno: { n: 'Hills above Lipno', land: 'Bohemia', fate: 'Moves close to the new equator. Expect humid heat and outbreaks of fever.',
    d: 'Villages surround this granite hill. The nearest sea is three hundred kilometres away. Though the land will move relatively little, the sea will cover the hill for a day. When the water recedes you\'ll be on an island, in heat that rots the familiar crops.',
    at: [48.6, 14], water: 2, grow: 1.15, turb: .9, cold: -1, temp: [24, 26, 2], out: 10, raid: 1, auth: 55, fever: .12, court: 'the market towns',
    cover: 'state archive', gov: 'Object 12', govline: 'You have funds to convert an old army tunnel above Lipno. The ministry wants the neighbours to believe you\'re storing government records.',
    org: { n: 'the Lipno Cooperative', d: 'Local farmers and a brewery pool their land and stores.', fx: { farmer: 14, food: 800, bond: 12, outside: 8 } },
    sur: 'Kovář', m: ['Tomáš', 'Jirka', 'Marek', 'Vojta', 'Pavel', 'Honza', 'Petr', 'Ondra', 'Karel', 'Matěj', 'Luboš', 'Radek', 'Štěpán', 'Filip', 'Josef', 'Vašek', 'Kuba'], f: ['Hana', 'Klára', 'Zdena', 'Anežka', 'Lucie', 'Eva', 'Jana', 'Tereza', 'Markéta', 'Věra', 'Barbora', 'Alena', 'Jitka', 'Šárka', 'Bára', 'Ludmila'],
    wave: ['The water rises', 'From the northwest a broad front of brown water rolls over the plains. The church towers go under. For a day the sea flows over the roof of your shelter, south as far as the Alps. When Šumava comes back into view it\'s an island.'],
    sub: { 'Ogata Reiko': 'Jana Krejčová', 'Ogata': 'Krejčová', 'Captain Kuroda': 'Captain Šebek', 'Kuroda': 'Šebek', 'Hayami': 'Dušková', 'Nagase Tōru': 'Ivo Brabec', 'Nagase': 'Brabec', 'Fujino': 'Kubeš', 'Arai Chie': 'Lenka Marešová', 'Arai': 'Marešová', 'Shimizu Tome': 'Božena Hájková', 'Shimizus': 'Hájeks', 'Shimizu': 'Hájek', 'Tome': 'Božena', 'Toyosaki': 'Procházka', 'Mio': 'Magda', 'Sakai': 'Beran', 'Hara': 'Kučera',
      'Takahara': 'Šumava', 'Tokyo': 'Prague', 'Nagoya': 'Brno', 'Toyama': 'Písek', 'Gifu': 'Tábor', 'Matsumoto': 'Strakonice', 'Takayama': 'Krumlov', 'Kyoto': 'Linz', 'the prefecture': 'the region', 'shrine': 'chapel', 'rice': 'barley', 'Rice': 'Barley' } },
  alps: { n: 'Southern Alps', land: 'New Zealand', fate: 'Moves to the new equator. Tropical coasts, spring all year in the mountains.',
    d: 'Sheep graze above shelters built for the very rich. Of the seven sites, this one will travel the shortest distance. The seas on either side will flood the coasts. High in the mountains the rivers will still turn the turbines.',
    at: [-43.6, 170.3], water: 1, grow: .95, turb: 1.05, cold: 0, temp: [17, 17, 1], out: 0, raid: 1, auth: 60, fever: .15, south: 1, court: 'the dam crews',
    cover: 'data centre', gov: 'Site Kea', govline: 'Cabinet has set aside money and a site beside a hydro station. The plans you\'re allowed to show the public are for a data centre.',
    org: { n: 'Longview Shelters', d: 'Sells places underground to people who live a long way away.', fx: { funds: 20, off: 10, parts: 40, outside: -8 } },
    sur: 'Harding', m: ['Tom', 'Wiremu', 'Jack', 'Alan', 'Finn', 'Callum', 'Rawiri', 'Hugh', 'Liam', 'Nikau', 'Bruce', 'Oscar', 'Tane', 'Ross', 'Angus', 'Hemi', 'Neil'], f: ['Kate', 'Mere', 'Joan', 'Sophie', 'Ruth', 'Isla', 'Aroha', 'Grace', 'Helen', 'Ngaio', 'Lucy', 'Anahera', 'Fiona', 'Marama', 'Zoe', 'Beryl'],
    wave: ['The water rises', 'The two seas come at once, one from each side of the island, and climb the valleys until the mountains stop them. The sound arrives a while after the wave does.'],
    sub: { 'Ogata Reiko': 'Helen Marsh', 'Ogata': 'Marsh', 'Captain Kuroda': 'Captain Pratt', 'Kuroda': 'Pratt', 'Hayami': 'Lowe', 'Nagase Tōru': 'Simon Fell', 'Nagase': 'Fell', 'Fujino': 'Paki', 'Arai Chie': 'Ruth Callow', 'Arai': 'Callow', 'Shimizu Tome': 'Mavis Orbell', 'Shimizus': 'Orbells', 'Shimizu': 'Orbell', 'Tome': 'Mavis', 'Toyosaki': 'Brandt', 'Mio': 'Tessa', 'Sakai': 'Doyle', 'Hara': 'Webb',
      'Takahara': 'McCabe', 'Tokyo': 'Wellington', 'Nagoya': 'Dunedin', 'Toyama': 'Timaru', 'Gifu': 'Ashburton', 'Matsumoto': 'Oamaru', 'Takayama': 'Twizel', 'Kyoto': 'Christchurch', 'the prefecture': 'the council', 'shrine': 'chapel', 'rice': 'oats', 'Rice': 'Oats', 'Black rice': 'Black oats' } },
  swiss: { n: 'Swiss Alps', land: 'Switzerland', fate: 'Moves into the tropics. The valleys turn warm, the high pastures stay mild and only the highest peaks keep their ice.',
    d: 'Long before anyone knew about the Turning, the Swiss army dug fortresses into the mountains here. The sea will cover the lowlands and rise almost to your gate. Few people in the rest of Europe will live through the Turning. Those who make it over the pass will ask you for shelter in many different languages.',
    at: [46.6, 8.5], water: 1, grow: 1, turb: 1.05, cold: 0, temp: [15, 17, 1], out: 0, raid: 1.1, auth: 60, court: 'the valley assembly',
    cover: 'rail tunnel repair crew', gov: 'Fort 9', govline: 'The army closed the fortress under the Gotthard years ago. Now it hands you the keys. If anyone asks about the lorries, you\'re repairing the rail tunnel.',
    org: { n: 'the Furka Savings Bank', d: 'A small bank with vaults in old army tunnels. Its customers have asked for beds where they used to keep their gold.', fx: { funds: 18, archive: 12, parts: 20, outside: -5 } },
    sur: 'Furrer', m: ['Reto', 'Urs', 'Beat', 'Luca', 'Andri', 'Matteo', 'Hansruedi', 'Marco', 'Flurin', 'Jonas', 'Werner', 'Gian', 'Stefan', 'Dario', 'Ueli', 'Noah', 'Kaspar'], f: ['Ursina', 'Regula', 'Chiara', 'Heidi', 'Seraina', 'Nadja', 'Vreni', 'Giulia', 'Annina', 'Lea', 'Silvia', 'Ladina', 'Trudi', 'Elena', 'Mirjam', 'Corina'],
    wave: ['The water rises', 'In one afternoon the sea covers the lowlands. It sweeps up the valley carrying barges and the roofs of railway stations. The water stops rising just below the last hairpin bend. By morning every peak you can see is an island.'],
    sub: { 'Ogata Reiko': 'Barbara Zgraggen', 'Ogata': 'Zgraggen', 'Captain Kuroda': 'Captain Arnold', 'Kuroda': 'Arnold', 'Hayami': 'Bernasconi', 'Nagase Tōru': 'Thomas Wyss', 'Nagase': 'Wyss', 'Fujino': 'Caduff', 'Arai Chie': 'Laura Pedrini', 'Arai': 'Pedrini', 'Shimizu Tome': 'Rosmarie Gisler', 'Shimizus': 'Gislers', 'Shimizu': 'Gisler', 'Tome': 'Rosmarie', 'Toyosaki': 'Brunner', 'Mio': 'Alina', 'Sakai': 'Keller', 'Hara': 'Meier',
      'Takahara': 'Gotthard', 'Tokyo': 'Bern', 'Nagoya': 'Basel', 'Toyama': 'Luzern', 'Gifu': 'Altdorf', 'Matsumoto': 'Bellinzona', 'Takayama': 'Andermatt', 'Kyoto': 'Zürich', 'the prefecture': 'the canton', 'shrine': 'chapel', 'rice': 'rye', 'Rice': 'Rye' } },
  rock: { n: 'Rocky Mountains', land: 'North America', fate: 'Moves into the southern half of the globe. Cool, high and lawless.',
    d: 'The Rockies offer solid rock well beyond the reach of the sea. The ground beneath you will travel nearly a quarter of the way round the world. Ash from the northern volcanoes will blot out the sun. Expect little protection from what\'s left of the government.',
    at: [39.3, -106.5], water: 0, grow: 1.35, turb: 1, cold: 0, fever: 0, temp: [7, 14, 10], out: 0, raid: 1.2, auth: 40, south: 1, flip: 1, court: 'the President in the hills',
    cover: 'records annex', gov: 'Annex 9', govline: 'An agency you\'ve never heard of puts you in charge of a mountain in Colorado. The money comes through under the heading "Records annex".',
    org: { n: 'the Church of the Morning', d: 'Four hundred believers, a valley of their own and a prophecy with a date in it.', fx: { faith: 25, lis: 25, guard: 10, food: 600, funds: -10 } },
    sur: 'Callahan', m: ['Dale', 'Luis', 'Eli', 'Walt', 'Cody', 'Wade', 'Hank', 'Mateo', 'Silas', 'Roy', 'Caleb', 'Jesse', 'Owen', 'Rafael', 'Curtis', 'Amos', 'Lee'], f: ['Nora', 'Teresa', 'June', 'Beth', 'Ada', 'Ruby', 'Rosa', 'Hazel', 'Maggie', 'Lena', 'Dolores', 'Iris', 'Carol', 'Abby', 'Marisol', 'Faye'],
    wave: ['Two days of wind', 'The sea stops in Kansas. The wind ahead of it scours the plains all the way to the mountains. For two days topsoil rattles against the gate.'],
    sub: { 'Ogata Reiko': 'Ruth Delgado', 'Ogata': 'Delgado', 'Captain Kuroda': 'Captain Boone', 'Kuroda': 'Boone', 'Hayami': 'Osei', 'Nagase Tōru': 'Warren Pike', 'Nagase': 'Pike', 'Fujino': 'Whitlock', 'Arai Chie': 'Ellen Yazzie', 'Arai': 'Yazzie', 'Shimizu Tome': 'Opal Jensen', 'Shimizus': 'Jensens', 'Shimizu': 'Jensen', 'Tome': 'Opal', 'Toyosaki': 'Creed', 'Mio': 'Marcy', 'Sakai': 'Reyes', 'Hara': 'Dunn',
      'Takahara': 'Lindqvist', 'Tokyo': 'Washington', 'Nagoya': 'Omaha', 'Toyama': 'Pueblo', 'Gifu': 'Greeley', 'Matsumoto': 'Durango', 'Takayama': 'Gunnison', 'Kyoto': 'Denver', 'the prefecture': 'the state', 'shrine': 'chapel', 'rice': 'corn', 'Rice': 'Corn', 'from the coast': 'from the plains', 'readings from the coast': 'readings from both coasts', 'as far as the sea, which is now eleven kilometres away': 'as far as the new shore, which is in Kansas', 'nineteen kilometres': 'nineteen miles' } },
  kunlun: { n: 'Edge of the Tibetan Plateau', land: 'China', fate: 'Moves close to the new North Pole and slowly freezes.',
    d: 'No wave can reach this high. Almost nowhere on Earth will travel as far. Vast shelters have been dug into the plateau, many with dangerously weak walls. People outside know who could afford a place.',
    at: [36, 95], water: 0, grow: 1.35, turb: 1, cold: 1, fever: 0, temp: [-3, 12, 10], out: 0, raid: 1.2, auth: 95, rot: .03, court: 'the Committee',
    gov: 'Project 416', govline: 'The Commission gives you a cavern for thousands, a budget and the names of the contractors you will be using.',
    org: { n: 'White Cliff Monastery', d: 'Ninety monks, a library cut into the rock and very little money.', fx: { archive: 35, faith: 22, lis: 18, bond: 15, hope: 6 } },
    sur: 'Ma', m: ['Tashi', 'Wei', 'Dorje', 'Jun', 'Lobsang', 'Tenzin', 'Gang', 'Norbu', 'Hao', 'Rinchen', 'Bo', 'Sonam', 'Ming', 'Gyatso', 'Tao', 'Nyima', 'Feng'], f: ['Pema', 'Lin', 'Dolma', 'Mei', 'Yangchen', 'Xue', 'Lhamo', 'Yan', 'Tsering', 'Hua', 'Drolma', 'Qing', 'Metok', 'Lan', 'Choden', 'Ying'],
    wave: ['Two days of wind', 'The sea never reaches the plateau. For two days the wind drives gravel against the rock so hard you can hear it deep underground.'],
    sub: { 'Ogata Reiko': 'Han Lijuan', 'Ogata': 'Han', 'Captain Kuroda': 'Captain Deng', 'Kuroda': 'Deng', 'Hayami': 'Shen', 'Nagase Tōru': 'Zhou Weimin', 'Nagase': 'Zhou', 'Fujino': 'Tenzin', 'Arai Chie': 'Fang Yu', 'Arai': 'Fang', 'Shimizu Tome': 'Ama Drolma', 'Shimizus': 'Drolmas', 'Shimizu': 'Drolma', 'Tome': 'Drolma', 'Toyosaki': 'Qiu', 'Mio': 'Xiaomei', 'Sakai': 'Gao', 'Hara': 'Luo',
      'Takahara': 'Red Willow', 'Tokyo': 'Beijing', 'Nagoya': 'Chengdu', 'Toyama': 'Xining', 'Gifu': 'Lanzhou', 'Matsumoto': 'Golmud', 'Takayama': 'Tongren', 'Kyoto': 'Xi\'an', 'the prefecture': 'the province', 'rice': 'barley', 'Rice': 'Barley', 'from the coast': 'from the lowlands', 'as far as the sea, which is now eleven kilometres away': 'as far as the edge of the plateau, below which there is only water' } },
  angara: { n: 'Hills above the Angara', land: 'Siberia', fate: 'Turns mild. Some of the best farmland left on Earth.',
    d: 'The land will travel almost the full quarter turn. Upstream, Lake Baikal will spill into the river. If you survive the first two years you\'ll have some of the richest soil on Earth. The families who control the river are already armed.',
    at: [53, 104], water: 1, grow: .8, turb: 1, cold: 3, temp: [11, 24, 9], out: -4, raid: 1.2, auth: 60, court: 'the families',
    cover: 'closed mine', gov: 'Post 31', govline: 'The governor releases funds to reopen a mine above the Angara. As far as the public is concerned, it remains closed.',
    org: { n: 'Voronin Grain and River', d: 'One family, forty barges and every elevator between here and the lake.', fx: { food: 2500, guard: 10, rule: 14, fuel: 80, trust: -5 } },
    sur: 'Belkin', m: ['Pavel', 'Ilya', 'Semyon', 'Nikolai', 'Grisha', 'Misha', 'Fyodor', 'Anton', 'Yegor', 'Lev', 'Stepan', 'Timur', 'Kolya', 'Bair', 'Gleb', 'Roman', 'Zhenya'], f: ['Darya', 'Olga', 'Vera', 'Nina', 'Katya', 'Zoya', 'Tanya', 'Lida', 'Masha', 'Sveta', 'Raisa', 'Ayuna', 'Polina', 'Galya', 'Tamara', 'Sonya'],
    wave: ['The water rises', 'In a single night Lake Baikal pours down the Angara under a broken sheet of ice. Along the banks whole stands of pine topple at once. The ice drives the trunks ahead of it down the valley.'],
    sub: { 'Ogata Reiko': 'Irina Sokolova', 'Ogata': 'Sokolova', 'Captain Kuroda': 'Captain Belov', 'Kuroda': 'Belov', 'Hayami': 'Yusupova', 'Nagase Tōru': 'Gennady Lapin', 'Nagase': 'Lapin', 'Fujino': 'Innokenty', 'Arai Chie': 'Tamara Orlova', 'Arai': 'Orlova', 'Shimizu Tome': 'Agafya Zueva', 'Shimizus': 'Zuevs', 'Shimizu': 'Zuev', 'Tome': 'Agafya', 'Toyosaki': 'Kruglov', 'Mio': 'Lyuba', 'Sakai': 'Gurin', 'Hara': 'Fomin',
      'Takahara': 'Baikal', 'Tokyo': 'Moscow', 'Nagoya': 'Bratsk', 'Toyama': 'Usolye', 'Gifu': 'Tulun', 'Matsumoto': 'Zima', 'Takayama': 'Irkutsk', 'Kyoto': 'Irkutsk', 'the prefecture': 'the governor', 'shrine': 'chapel', 'rice': 'buckwheat', 'Rice': 'Buckwheat', 'from the coast': 'from the north', 'as far as the sea, which is now eleven kilometres away': 'as far as the lake, which now has no far side' } },
};
// How hard a place is follows from two facts: what the water does there, and how far the land travels.
// The crust makes a quarter turn that ends with the poles in the Bay of Bengal and off Peru, so it pivots on the equator at 0 and 180 degrees.
const WATER = ['Stays well below you. Much of the soil survives and so do many of your neighbours.', 'Floods the valley. Water may reach the lower levels of the shelter.', 'Covers the hill. Every level can flood. Salt water damages rooms for years and few neighbours survive to trade with you.'];
for (const p of Object.values(PLACES)) {
  const [a, o] = p.at.map(x => x * Math.PI / 180), c = Math.cos(a) * Math.cos(o), far = Math.sqrt(1 - c * c), m = (far - .7) / .3; // m is 0 near the pivot, 1 for the full quarter turn
  p.km = Math.round(far * 100) * 100;
  p.q = .72 + m * .42 + [0, .08, .28][p.water] + p.water * m * .04; // how hard the ground shakes, in the Turning and in every aftershock; soaked ground shakes harder, and most of all where it is thrown far
  p.ash = 9 + m * 4;                            // months the ash takes to thin out: a long slide wakes more volcanoes
  p.grow = [[10, 17, 25][p.water], p.grow];     // month of the first fields: the sea takes the soil with it
  p.salv = [1.5, 1.1, .6][p.water];               // what is left to find outside
  p.alive = [1.6, 1.2, .55][p.water];             // how many neighbours are left to trade with
  p.wear = [.25, .4, 1.1][p.water];              // what a room loses in a month: salt water in the rock never stops eating
  const h = [0, 1, 2.4][p.water] + m * 1.6; p.hard = h < 1.4 ? 'Gentle' : h < 2 ? 'Fair' : h < 2.7 ? 'Hard' : 'Very hard';
}
// words that change when the player runs an organization instead of a state shelter
const ORGSUB = { 'The ministry men': 'The head office men', 'The officials': 'The head office people', 'the officials': 'the head office people', 'The families of the officials': 'The families from head office', 'the ministry': 'head office', 'ministry': 'company', 'Forty officials': 'Forty members', 'officials': 'members' };

const ROLES = {
  gov: { n: 'Government', who: 'State director', d: 'You direct a state shelter for hundreds, with soldiers at your disposal and the largest budget. Every season there\'s less of a state behind your orders.',
    own: 'Spend authority to requisition grain, draft specialists or inspect the work.', cols: 5, rows: 4, k: 1, funds: 120, income: [120, 100, 95, 80, 60, 45],
    builders: { army: { n: 'Army engineers', mul: 1.25, q: [.85, 1], max: 1, d: 'One room a season. Reliable construction.' }, taka: { n: 'Takahara Builders', mul: 1, q: [.65, .92], max: 2, d: 'Two rooms a season. An old family firm.' }, toyo: { n: 'Toyosaki Group', mul: .6, q: [.15, .75], max: 9, d: 'Any number of rooms. Low prices, little time for inspections.' } } },
  org: { n: 'Organization', who: 'Head of the organization', d: 'You sell places to finance a shelter for hundreds. Once the doors close you\'ll have to live with the people you made those promises to.',
    own: 'The board sets targets and can vote you out.', cols: 5, rows: 4, k: 1, funds: 95, income: [68, 58, 50, 42, 30, 18],
    builders: { army: { n: 'Our own people', mul: 1.05, q: [.8, .97], max: 1, d: 'One room a season, by people who will sleep in it.' }, taka: { n: 'Takahara Builders', mul: 1, q: [.65, .92], max: 2, d: 'Two rooms a season. An old family firm.' }, toyo: { n: 'Toyosaki Group', mul: .6, q: [.15, .75], max: 9, d: 'Any number of rooms. Low prices, little time for inspections.' } } },
  one: { n: 'Individual', who: 'You and whoever you bring', d: 'You spend your weekends digging a shelter for a dozen people. You decide who to tell and what work each person will do.',
    own: 'You know everyone by name. If word spreads, the whole road may turn up at your door.', cols: 4, rows: 3, k: 1 / 30, funds: 40, income: [26, 24, 20, 16, 10, 5],
    builders: { self: { n: 'Your own hands', mul: .35, q: [.5, .88], max: 1, talk: 1, d: 'One room a season, two if you give up your job.' }, local: { n: 'A local builder', mul: .85, q: [.68, .95], max: 1, talk: 7, d: 'One room a season. Good work, and people hear about it.' }, firm: { n: 'City contractors', mul: 1.2, q: [.45, .92], max: 2, talk: 14, d: 'Two rooms a season. Lorries, noise and questions.' } } },
};
const WARN = [ // how much of the preparation is still in the player's hands
  { t: 0, n: 'Eighteen months', d: 'You choose what to build from the start.' }, { t: 2, n: 'A year', d: 'Construction began without you. You have a year to finish the shelter.' },
  { t: 4, n: 'One season', d: 'Most rooms are built. The Turning could come any day.' }, { t: 6, n: 'None', d: 'The sirens are already sounding.' },
];
const TRADES = { eng: 'Electrician', farm: 'Farmer', medic: 'Nurse', guard: 'Soldier', off: 'Teacher' };
// a household is small, so its rooms are too
const ROOMS1 = {
  gate: ['Hatch', 'The only way in or out. If it is wrecked, nobody gets outside.'], control: ['Air and radio', 'The fan, the filters and a radio that mostly hisses.'], dorm: ['Bunk room', 'Beds for four.'],
  stores: ['Larder', 'Keeps 200 rations dry. A ration feeds one person for a month.'], well: ['Well', 'Clean water for sixteen people.'], turbine: ['Water wheel', 'Runs on the underground stream. Makes 45 units of power.'],
  farm: ['Grow room', 'Feeds about five people if it has power and one person tending it.'], clinic: ['Sick room', 'A place to treat the sick with your supply of medicine.'], shop: ['Workbench', 'Speeds up repairs and makes a few parts each month.'],
  school: ['Study', 'Keeps the books dry and gives somebody a place to teach.'], vault: ['Strongroom', 'Keeps seed, books, tools and the rifle dry for the time after. Without it they are lost to shaking, water and damp.'], hall: ['Kitchen', 'One table for everybody. Keeps hope up.'],
};
const TRAITS = {
  cook: ['cooks', 'Food goes further.'], singer: ['sings', 'Raises hope.'], strong: ['strong', 'Does the work of more than one.'], watchful: ['light sleeper', 'Counts double on watch.'],
  gentle: ['gentle', 'People trust each other more.'], proud: ['proud', 'Makes it harder for others to get along.'], stubborn: ['stubborn', 'Does not give up easily.'], frail: ['frail', 'Falls ill more often.'], quick: ['quick', 'Good at whatever they are given.'],
};
// people the household can invite; g: gender, r: trade, t: trait, with: who comes along, bring: what they carry
const CAND = [
  { id: 'sis', g: 'f', a: 36, r: 'gen', t: 'gentle', d: 'Your sister. She will not come without her two children.', with: [{ g: 'f', a: 9, r: 'gen', t: 'quick' }, { g: 'm', a: 5, r: 'gen', t: 'singer' }], talk: 1 },
  { id: 'vet', g: 'f', a: 54, r: 'medic', t: 'stubborn', d: 'The vet. She says people are only badly designed cattle.', bring: { med: 25 }, talk: 3 },
  { id: 'spark', g: 'm', a: 41, r: 'eng', t: 'strong', d: 'An old workmate. You\'ve never seen him beaten by a repair. He likes a drink.', bring: { parts: 25 }, talk: 5 },
  { id: 'farmer', g: 'm', a: 67, r: 'farm', t: 'stubborn', d: 'The farmer next door. He has noticed the digging and said nothing.', bring: { seed: 20, food: 40 }, talk: -4 },
  { id: 'soldier', g: 'm', a: 58, r: 'guard', t: 'watchful', d: 'A retired sergeant who lives alone. He still has his rifle. His knee gives him trouble on stairs.', bring: { arms: 1 }, talk: 2 },
  { id: 'rich', g: 'm', a: 61, r: 'gen', t: 'proud', d: 'Your old boss has guessed what you\'re building. He offers to pay for a place.', bring: { funds: 45 }, talk: 8 },
  { id: 'teacher', g: 'f', a: 33, r: 'off', t: 'singer', d: 'Your child\'s teacher. She would bring the school library in her car.', bring: { archive: 25 }, talk: 4 },
  { id: 'mother', g: 'f', a: 73, r: 'gen', t: 'cook', d: 'Your mother. She thinks all this is nonsense and has started bottling fruit.', bring: { food: 25 }, talk: 2 },
  { id: 'couple', g: 'm', a: 28, r: 'farm', t: 'strong', d: 'The young couple from the lower road. She is expecting in the autumn.', with: [{ g: 'f', a: 27, r: 'eng', t: 'quick' }], talk: 4, flag: 'pregnant' },
  { id: 'nurse', g: 'f', a: 24, r: 'medic', t: 'frail', d: 'A student nurse, alone in the city. Each time she rings she sounds more frightened.', talk: 1 },
];
return { PLACES, WATER, ROLES, WARN, TRADES, ROOMS1, TRAITS, CAND, ORGSUB };
})();
if (typeof module !== 'undefined') module.exports = WORLD;
