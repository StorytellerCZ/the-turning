// The Turning: Shelter. Rules only, no DOM. All state is plain JSON in S.
// Code: MIT, see LICENSE. The story text in this file: © 2026 Jan Dvorak, all rights reserved, see COPYRIGHT.md.
const W = typeof WORLD !== 'undefined' ? WORLD : require('./world.js');
const SIM = (() => {
const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
const sum = a => a.reduce((x, y) => x + y, 0);
// seeded random, state kept in the save so a reload cannot reroll
const rnd = S => { let t = S.rng = (S.rng + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rr = (S, a, b) => a + rnd(S) * (b - a);
const ri = (S, a, b) => Math.floor(rr(S, a, b + 1));

const MONTHS = 60, place = S => W.PLACES[S.place], role = S => W.ROLES[S.role], one = S => S.role === 'one';
const ROOMS = {
  gate:    { n: 'Gate', use: 1, fixed: 1, d: 'The only way in or out. If it is wrecked, nobody works on the surface.' },
  control: { n: 'Control room', use: 5, fixed: 1, d: 'Ventilation, radio and the director\'s desk.' },
  dorm:    { n: 'Dormitory', use: 3, cost: 10, d: 'Beds for 100 people.' },
  stores:  { n: 'Food store', use: 2, cost: 9, d: 'Keeps 6,000 rations dry. A ration feeds one person for a month.' },
  well:    { n: 'Well', use: 5, cost: 12, d: 'Clean water for 350 people.' },
  turbine: { n: 'Turbine', use: 0, cost: 18, d: 'Runs on the underground stream. Makes 45 units of power.' },
  farm:    { n: 'Growing hall', use: 11, cost: 15, d: 'Feeds about 120 people if it has power and one crew.' },
  clinic:  { n: 'Infirmary', use: 4, cost: 13, d: 'A care crew can treat the sick here if you have medicine.' },
  shop:    { n: 'Workshop', use: 5, cost: 13, d: 'Speeds up repairs and makes a few parts each month.' },
  school:  { n: 'School and archive', use: 2, cost: 11, d: 'Protects the books and lets a crew teach.' },
  vault:   { n: 'Vault', use: 1, cost: 8, d: 'Keeps seed, books, machines and weapons safe for the time after. Without it they are lost to shaking, water and damp.' },
  hall:    { n: 'Great hall', use: 2, cost: 9, d: 'Shared meals and a place to meet help keep hope up.' },
};
const GOODS = {
  food: { n: 'Rations', q: 1000, c: 5 }, fuel: { n: 'Fuel', q: 100, c: 5 }, med: { n: 'Medicine', q: 100, c: 5 },
  parts: { n: 'Parts', q: 50, c: 5 }, seed: { n: 'Seed', q: 20, c: 4 }, archive: { n: 'Books', q: 20, c: 4 },
  tech: { n: 'Machines', q: 15, c: 5 }, arms: { n: 'Weapons', q: 20, c: 5 },
};
const CREW = { eng: { n: 'Engineers' }, farm: { n: 'Farmers' }, medic: { n: 'Medics' }, guard: { n: 'Guards' } };
const UPG = {
  shield: { n: 'Shielded wiring', c: 14, d: 'Protects the power system from the Sun.' },
  drain: { n: 'Drainage tunnel', c: 16, d: 'Keeps water out of the lower levels.' },
  escape: { n: 'Escape shaft', c: 11, d: 'A narrow second way out, high on the slope. If the gate is buried, only a few metres are left to dig.' },
  air: { n: 'Oxygen and lime', c: 8, d: 'If every opening is blocked, the air lasts twice as long.' },
  radio: { n: 'Buried antenna', c: 9, d: 'Picks up distant signals. Trade begins six months earlier.' },
};
const JOBS = {
  repair: { n: 'Repairs', d: 'Mends rooms. Uses parts.' },
  farm: { n: 'Growing halls', d: 'One crew for each hall.' },
  care: { n: 'Infirmary', d: 'One crew is enough in a normal month.' },
  watch: { n: 'Watch', d: 'Up to three keep people calm. More than that frightens them.' },
  school: { n: 'Teaching', d: 'Knowledge fades every month without it.' },
  surface: { n: 'Surface', d: 'Salvage first. Farm when the soil recovers.' },
};
// a household counts single people and single bowls; machines, fuel and parts stay the same size
const qty = (S, g) => Math.round(GOODS[g].q * (one(S) ? { food: .033, med: .3, arms: .1 }[g] || 1 : 1));
const DECREES = {
  grain: { n: 'Requisition grain', d: 'Take 3,500 rations from the valley at the cost of local goodwill.', a: 18, prep: 1, fx: { food: 3500, outside: -12 } },
  draft: { n: 'Draft specialists', d: '10 engineers and 10 medics, whether they like it or not. Needs 20 beds.', a: 16, prep: 1, ok: S => pop(S) + 20 <= beds(S), fx: { eng: 10, medic: 10, trust: -4 } },
  audit: { n: 'Audit every wall', d: 'Shows the true quality of every room and mends the worst of it.', a: 16, prep: 1, run: S => S.rooms.forEach(r => { if (r) { r.known = true; if (r.q < .7) r.q += .12; } }), fx: { trust: 2 } },
  labour: { n: 'Labour draft', d: 'Two more crews for three months.', a: 16, run: S => S.draft = 3, fx: { trust: -5, hope: -3, rule: 5 } },
  search: { n: 'Search the bunks', d: 'Hidden food and medicine go back to the stores.', a: 12, run: S => { S.food += Math.round(pop(S) * .9); S.med += Math.round(pop(S) * .05); }, fx: { trust: -7, rule: 4, cruel: 2 } },
  holiday: { n: 'Declare a holiday', d: 'Nobody works for a month except the farmers. Hope rises.', a: 8, run: S => { S.holiday = 1; S.jobs0 = { ...S.jobs }; }, fx: { hope: 8, food: -120 } },
  amnesty: { n: 'Grant an amnesty', d: 'Old charges are dropped. Your word counts for less afterwards.', a: 14, fx: { trust: 9, cruel: -9, rule: -8 } },
};
const MOTIONS = { // what the head of an organization can put to the board; paid for with its confidence
  due: { n: 'Give the members their due', d: 'Extra rations for those who paid raise the board\'s confidence at the expense of everyone else\'s trust.', a: -14, ok: S => S.food > pop(S) * 4, fx: S => ({ food: -Math.round(pop(S) * .6), trust: -6, bond: -6 }) },
  hands: { n: 'Call in the members\' labour', d: 'Two more crews for three months. They were told there would be no digging.', a: 14, run: S => S.draft = 3, fx: { trust: 2, hope: -2 } },
  books: { n: 'Open the books', d: 'What was paid, by whom and for what, read aloud in the hall.', a: 12, fx: { trust: 9, rule: -5 } },
  reserve: { n: 'Spend the members\' reserve', d: 'Parts, fuel and medicine that were bought for them alone. Once only.', a: 18, ok: S => !S.flags.reserve, fx: { parts: 60, fuel: 120, med: 30, bond: 6, flag: 'reserve' } },
  terms: { n: 'Offer terms outside', d: 'The organization still has a name that some people out there know. The doors must be open.', a: 10, ok: S => S.door !== 'shut' && S.m >= 10, fx: { outside: 10, doors: 4 } },
};
const GOALS = { // what a board can ask for: text, months allowed, check
  food: { t: 'Nine months of food in the stores', m: 7, ok: S => S.food >= pop(S) * 9 }, rooms: { t: 'Every room above half condition', m: 7, ok: S => S.rooms.every(r => !r || r.c >= 50) },
  med: { t: '150 medicine on the shelf', m: 8, ok: S => S.med >= 150 }, parts: { t: '90 parts on the shelf', m: 7, ok: S => S.parts >= 90 },
  shut: { t: 'The doors stay sealed until then', m: 6, ok: S => !S.goal.broke, when: S => S.m < 22 }, learn: { t: 'Knowledge higher than it is today', m: 6, ok: S => S.learning > S.goal.base.learning, when: S => S.learning < 90 },
  hope: { t: 'Hope above 48', m: 6, ok: S => S.hope > 48 }, friends: { t: 'Better standing outside than today', m: 7, ok: S => S.outside > S.goal.base.outside + 4, when: S => S.m > 12 },
  fields: { t: '60 seed set aside for planting', m: 8, ok: S => S.seedStock >= 60, when: S => S.m > 16 },
};
const RATIONS = { full: { n: 'Full', v: 1 }, less: { n: 'Reduced', v: .8 }, half: { n: 'Half', v: .55 } };
const DOORS = { shut: { n: 'Sealed' }, party: { n: 'Work parties' }, open: { n: 'Open' } };
const FACTIONS = {
  ret: { n: 'Returners', d: 'If we hold on, someone will come for us.' },
  kee: { n: 'Keepers', d: 'We need to know who\'s in charge.' },
  lis: { n: 'Listeners', d: 'The mountain spared us for a reason.' },
  bui: { n: 'Builders', d: 'We\'re going to live here. Let\'s get to work.' },
};
const AXES = { // negative pole, positive pole
  rule: ['Assembly', 'Command'], doors: ['Closed to strangers', 'Open to strangers'],
  faith: ['Records', 'Rites'], bond: ['Separate households', 'One common table'],
};
const CUSTOMS = {
  names:   { n: 'The reading of names', d: 'Once a month the names of the dead are read aloud. Grief weighs less.' },
  kids:    { n: 'Children eat first', d: 'Nobody touches a bowl until the last child has one.' },
  seat:    { n: 'The empty seat', d: 'Every table keeps a place for someone who was left outside.' },
  lots:    { n: 'Drawing lots', d: 'A draw decides who goes hungry or takes a dangerous job. Short rations cost less trust.' },
  dark:    { n: 'The dark room', d: 'Offenders are locked away in the dark. People become more obedient and less merciful.' },
  rank:    { n: 'Rank by the list', d: 'Places on the old ministry list entitle families to better rations.' },
  listen:  { n: 'Listening to the rock', d: 'A watch listens for changes in the rock, giving people time to take cover before aftershocks.' },
  teach:   { n: 'Every hand teaches two', d: 'Each skilled worker trains two others. Skills survive the loss of a teacher.' },
  offer:   { n: 'Rice for the mountain', d: 'A bowl from every meal goes into the crack in the lowest gallery.' },
  houses:  { n: 'Table houses', d: 'Orphans and widows join a table and take its name. More children are born.' },
  strong:  { n: 'The strong eat first', d: 'Workers get first claim on the food. The sick and elderly live on what\'s left.' },
  ledger:  { n: 'The open ledger', d: 'The stores are counted in public on the first of the month.' },
  words:   { n: 'The children\'s words', d: 'The young have a language for this place. The adults have started using it.' },
  unlisted:{ n: 'The unlisted', d: 'Those who came in without papers do the worst work, and so will their children.' },
  throne:  { n: 'An answer to the throne', d: 'The shelter counts itself among the Emperor\'s people.' },
  trial:   { n: 'Judgement in the hall', d: 'Accusations are heard in front of everyone, including those against the director.' },
};
const SEASONS = ['Spring 2035', 'Summer 2035', 'Autumn 2035', 'Winter 2035', 'Spring 2036', 'Summer 2036'];
const PRICE = [1, 1.05, 1.15, 1.3, 1.55, 1.9];
const NEWS = [
  '',
  'Blackouts spread across three countries. Official bulletins blame routine maintenance.',
  'Container ships wait offshore, calling ports that no longer answer. Shops limit rice to one bag per customer.',
  'For the second night running you can see the aurora over Kyoto. Trains run on alternate days. Two provinces are still without power.',
  'In some cities the police have stopped reporting for duty. The observatory says the Turning will come this year. They can\'t narrow it down to a month.',
  'In the space of a morning the needle on your compass swings from the door to the window. Suppliers are refusing cash.',
];
function news(S) {
  if (S.t) return tx(S, NEWS[S.t]);
  return S.role === 'gov' ? place(S).govline : S.role === 'org' ? `${up(place(S).org.n)} buys a mountain. ${place(S).org.d} The vote to act on the forecast passed by eleven votes.` : `A friend at the observatory rings late on Tuesday. "Get your family underground." The line goes dead. You have a cabin with a cellar and a digger that starts most mornings.`;
}
const up = t => t[0].toUpperCase() + t.slice(1);
// one story, many places: names, crops and cities are swapped when text is shown
const RX = {};
function tx(S, t) {
  if (!t) return t; const k = S.place + S.role;
  if (!RX[k]) { const map = { ...(S.role === 'org' ? W.ORGSUB : {}), ...place(S).sub }, keys = Object.keys(map).sort((a, b) => b.length - a.length); RX[k] = { map, re: keys.length ? new RegExp('(?<![\\p{L}])(' + keys.join('|') + ')(?![\\p{L}])', 'gu') : null }; }
  const { map, re } = RX[k]; if (re) t = t.replace(re, m => map[m]);
  return t.replace(/\{(\w+)\}/g, (m, c) => c === 'court' ? place(S).court : c === 'Court' ? up(place(S).court) : c === 'org' ? place(S).org.n : c === 'cover' ? (S.role === 'gov' && place(S).cover) || 'hole in the ground' : c === 'n' ? pop(S) : S.cast && S.cast[c] ? nameOf(S, S.cast[c]) : c === 'me' ? 'you' : 'someone');
}
const MN = ['January','February','March','April','May','June','July','August','September','October','November','December'];

function newGame(seed, o = {}) {
  const pl = W.PLACES[o.place || 'hida'], ro = W.ROLES[o.role || 'gov'];
  const S = { v: 2, seed, rng: seed | 0, place: o.place || 'hida', role: o.role || 'gov', cols: ro.cols, rows: ro.rows, k: ro.k, phase: 'prep', t: 0, m: 0, early: false, funds: ro.funds, built: {},
    rooms: Array(ro.cols * ro.rows).fill(null), upg: {}, food: 1500, fuel: 100, med: 60, parts: 40, seedStock: 0, archive: 20, tech: 10, arms: { gov: 40, org: 8, one: 1 }[o.role || 'gov'], bury: null, clog: false, sea: '',
    pp: { eng: 20, farm: 0, medic: 10, guard: 20, off: 40, gen: 0, kids: 0 },
    hope: 62, trust: 60, health: 82, accept: 5, learning: 62, cruel: 0, outside: pl.out, court: 0,
    ax: { rule: 6, doors: -10, faith: -15, bond: 0 }, fac: { ret: 64, kee: 14, lis: 8, bui: 14 },
    customs: [], jobs: { repair: 3, farm: 1, care: 1, watch: 1, school: 1, surface: 0 }, ration: 'full', door: 'shut', first: null,
    seen: {}, queue: [], flags: {}, event: null, triage: null, step: 0, log: [], report: [], quakes: [], pops: [], dead: 0, born: 0,
    auth: pl.auth, decT: -9, draft: 0, holiday: 0, sold: 0, board: 60, goal: null, offer: null, folk: null, talk: 0, visits: 0, invited: [], extra: {}, cast: null, lost: [], next: null, why: {}, was: null, settle: null };
  S.early = rnd(S) < .35;
  const c = S.cols, set = (i, type, q) => { put(S, i, type, q); S.rooms[i].known = true; };
  if (one(S)) {
    S.sur = (o.name || pl.sur).slice(0, 18); S.trade = o.trade || 'eng'; S.pp = { eng: 0, farm: 0, medic: 0, guard: 0, off: 0, gen: 0, kids: 0 };
    Object.assign(S, { food: 40, fuel: 60, med: 15, parts: 40, archive: 15, tech: 5, ax: { rule: 0, doors: -5, faith: -10, bond: 5 }, trust: 68 }); S.folk = []; S.nid = 1;
    const g = rnd(S) < .5 ? 'm' : 'f'; add(S, { g, a: 39, r: S.trade, t: 'stubborn' }); add(S, { g: g === 'm' ? 'f' : 'm', a: 37, r: S.trade === 'farm' ? 'gen' : 'farm', t: 'gentle' }); add(S, { g: rnd(S) < .5 ? 'm' : 'f', a: 11, r: 'gen', t: 'quick' });
    S.home = 'the ' + S.sur + ' place'; set(0, 'gate', .8); set(1, 'control', .85); set(c, 'dorm', .78); set(c + 1, 'well', .82); set(c * 2, 'stores', .72);
    note(S, 'You tell one person what you heard on the phone. Together you go down to see how much room there is in the cellar.');
  } else {
    S.home = S.role === 'gov' ? pl.gov : up(pl.org.n);
    if (S.role === 'org') { S.pp = { eng: 15, farm: 5, medic: 8, guard: 8, off: 20, gen: 14, kids: 0 }; S.trust = 66; S.ax.bond = 6; apply(S, pl.org.fx); }
    set(0, 'gate', .85); set(1, 'control', .9); set(c + 1, 'dorm', .8); set(c + 2, 'well', .78); set(c * 2 + 1, 'stores', .8);
    note(S, S.role === 'gov' ? `You are made director of ${S.home}, a shelter that does not officially exist.` : `${S.home} votes to go underground, and puts you in charge of it.`);
  }
  S.idn = S.home; prepEvent(S);
  const w = o.warn || 0; if (w) { autoPrep(S, w); S.outcome = null; }
  return S;
}
function migrate(S) { // fill in what older saves lack
  if (!S) return S; if (S.v !== 2) { S.home = 'Facility 7'; S.v = 2; } // before there were places and players, everyone was here
  const d = newGame(1); for (const k in d) if (!(k in S)) S[k] = d[k]; return S;
}
/* ---------- a household: every person has a name ---------- */
function add(S, { g, a, r, t, n }) {
  g = g || (rnd(S) < .5 ? 'm' : 'f'); if (!n) { const all = place(S)[g], here = [...S.folk, ...S.lost.filter(p => p.how === 'gone')].map(p => p.n), gone = S.lost.map(p => p.n), free = all.filter(x => !here.includes(x)), L = free.filter(x => !gone.includes(x)), l = L.length ? L : free; n = l.length ? l[ri(S, 0, l.length - 1)] : all[0] + ' ' + S.nid; } // two people never share a name; the dead lend theirs once the list runs out
  const p = { id: S.nid++, n, g, a, r: r || 'gen', t: t || Object.keys(W.TRAITS)[ri(S, 0, 8)], hp: clamp(S.health + rr(S, -8, 8)), md: clamp(S.hope + rr(S, -8, 8)), job: null }; S.folk.push(p); sync(S); return p;
}
const me = S => S.folk[0], byId = (S, id) => S.folk.find(p => p.id === id), nameOf = (S, id) => (S.folk && byId(S, id) || S.lost.find(p => p.id === id) || { n: 'someone' }).n;
const works = p => p.a >= 12 && p.hp > 18;
const TRADE = { farm: 'farm', repair: 'eng', care: 'medic', watch: 'guard', school: 'off', surface: 'farm' }, suits = (p, j) => p.r === TRADE[j] || p.t === 'quick'; // who is good at what
const skilled = (S, j) => S.folk.filter(p => p.job === j && suits(p, j)).length;
function sync(S) { // the counts the rest of the rules use
  const pp = { eng: 0, farm: 0, medic: 0, guard: 0, off: 0, gen: 0, kids: 0 }; for (const p of S.folk) pp[p.a < 12 ? 'kids' : p.r]++; S.pp = pp;
  const J = { repair: 0, farm: 0, care: 0, watch: 0, school: 0, surface: 0 }; for (const p of S.folk) { if (!works(p) || (p.job === 'surface' && S.door === 'shut')) p.job = null; if (p.job) J[p.job] += p.job === 'watch' && p.t === 'watchful' ? 2 : p.t === 'strong' ? 1.4 : ['watch', 'school'].includes(p.job) && suits(p, p.job) ? 1.5 : 1; } S.jobs = J;
}
function spread(S) { // health and hope moved for everyone; hand the change to each person
  if (!one(S) || !S.folk.length) return;
  for (const [k, f] of [['health', 'hp'], ['hope', 'md']]) { const d = S[k] - sum(S.folk.map(p => p[f])) / S.folk.length; for (const p of S.folk) p[f] = clamp(p[f] + d); S[k] = sum(S.folk.map(p => p[f])) / S.folk.length; }
}
function lose(S, p, how) {
  if (S.event && S.cast && Object.values(S.cast).includes(p.id)) S.event = S.cast = null; // nobody left to decide about
  // how: 'dead' or 'gone'
  const wasMe = p === me(S); S.folk = S.folk.filter(q => q !== p); S.lost.push({ id: p.id, n: p.n, a: p.a, g: p.g, r: p.r, t: p.t, how, m: S.m, d: dateOf(S) }); if (how === 'dead') S.dead++; sync(S);
  note(S, p.n + (how === 'dead' ? (S.phase === 'survive' ? ' dies, aged ' + p.a + '.' : ' is dead.') : ' leaves.'));
  if (wasMe && S.folk.length) { S.folk.sort((a, b) => (b.a >= 16) - (a.a >= 16) || b.hp - a.hp); if (me(S).a >= 14) note(S, 'You were ' + p.n + '. Now it falls to ' + me(S).n + ' to decide.'); S.flags.heir = true; }
}
const free1 = S => S.folk.filter(p => works(p) && !p.job);
const invite = (S, id) => {
  const c = W.CAND.find(c => c.id === id), n = 1 + (c.with || []).length; if (S.invited.includes(id) || S.visits >= 2 || pop(S) + n > beds(S)) return false;
  S.visits++; S.invited.push(id); S.talk = clamp(S.talk + c.talk); const p = add(S, c); p.from = id; for (const w of c.with || []) add(S, w).from = id; if (c.flag) S.flags[c.flag] = p.id;
  if (c.bring) apply(S, c.bring); note(S, p.n + ' is told, and says yes.'); return true;
};
const EXTRA = { // once each, household only
  loan: { n: 'Borrow all the bank will lend', d: 'Raise 55. You won\'t have to repay it.', fx: { funds: 55 }, talk: 2 }, house: { n: 'Sell the house in town', d: 'Raise 70 and move to the site for good.', fx: { funds: 70, hope: -4 }, talk: 5 },
  quit: { n: 'Give up your job', d: 'No more wages, and you can dig two rooms a season.', fx: {}, talk: 2 }, story: { n: 'Spread a cover story', d: 'Spend 5 to convince the neighbours you\'re digging a wine cellar.', c: 5, fx: {}, talk: -18 },
};
const special = (S, id) => { const x = EXTRA[id]; if (S.extra[id] || (x.c && !spend(S, x.c))) return false; S.extra[id] = true; S.talk = clamp(S.talk + x.talk); apply(S, x.fx); return true; };
/* ---------- orders: a government's decrees, an organization's motions ---------- */
const orders = S => S.role === 'gov' ? DECREES : S.role === 'org' && S.phase === 'survive' && !S.flags.dissolved ? MOTIONS : {}, purse = S => S.role === 'gov' ? 'auth' : 'board';
const canDecree = (S, id) => { const d = orders(S)[id], now = S.phase === 'prep' ? S.t : S.m; return !!d && S[purse(S)] >= d.a && !!d.prep === (S.phase === 'prep') && now - S.decT >= (d.prep ? 1 : 3) && (!d.ok || d.ok(S)); };
const decree = (S, id) => { if (!canDecree(S, id)) return false; const d = orders(S)[id], p = purse(S); S[p] = clamp(S[p] - d.a); S.decT = S.phase === 'prep' ? S.t : S.m; if (d.run) d.run(S); apply(S, val(d.fx, S)); note(S, (S.role === 'gov' ? 'Decree: ' : 'Put to the board: ') + d.n.toLowerCase() + '.'); return true; };
/* ---------- an organization: places for sale, and a board ---------- */
const PANIC = [1, 1.1, 1.3, 1.6, 2, 2.6], seat = S => Math.round(24 * PANIC[S.t]), roomLeft = S => beds(S) - pop(S) - S.sold;
const sell = S => { if (S.role !== 'org' || S.phase !== 'prep' || roomLeft(S) < 20) return false; S.funds = Math.round((S.funds + seat(S)) * 10) / 10; S.sold += 20; return true; };
function offerGoals(S) { const L = Object.keys(GOALS).filter(g => g !== S.lastGoal && (!GOALS[g].when || GOALS[g].when(S))); const a = L.splice(ri(S, 0, L.length - 1), 1)[0]; S.offer = [a, L[ri(S, 0, L.length - 1)]]; }
const takeGoal = (S, id) => { S.goal = { id, due: S.m + GOALS[id].m, base: { learning: S.learning, outside: S.outside }, broke: false }; S.lastGoal = id; };
function boardMonth(S) {
  if (S.role !== 'org' || S.flags.dissolved) return; const g = S.goal; if (!g) return; if (S.door !== 'shut') g.broke = true;
  if (S.m < g.due && !(GOALS[g.id].ok(S) && g.id !== 'shut' && S.m >= g.due - GOALS[g.id].m + 2)) return;
  const ok = GOALS[g.id].ok(S); S.board = clamp(S.board + (ok ? 13 : -19)); apply(S, ok ? { trust: 4, hope: 2 } : { trust: -4 }); S.goal = null;
  S.report.push(ok ? 'The board notes that its goal was met. Confidence is ' + Math.round(S.board) + '.' : 'You have missed the board\'s goal. Confidence is ' + Math.round(S.board) + '.'); note(S, (ok ? 'Goal met: ' : 'Goal missed: ') + GOALS[g.id].t.toLowerCase() + '.');
  S.queue.push({ id: 'o_board', m: S.m + 1 }); // turns into a vote of no confidence when it is this low, see pickEvent
}
const put = (S, i, type, q) => S.rooms[i] = { type, q, c: 100, on: true, brace: false, known: false };
const note = (S, text) => S.log.push({ d: dateOf(S), text });
const pop = S => sum(Object.values(S.pp));
const adults = S => pop(S) - S.pp.kids;
const live = r => r && r.c >= 15;
const roomName = (S, t) => one(S) ? W.ROOMS1[t][0] : ROOMS[t].n;
const have = (S, type) => S.rooms.filter(r => r && r.type === type);
const beds = S => one(S) ? 3 + 4 * have(S, 'dorm').filter(live).length : 40 + 100 * have(S, 'dorm').filter(live).length;
const cap = S => (1500 + 6000 * have(S, 'stores').filter(live).length) * S.k;
const price = (S, c) => Math.round(c * PRICE[S.t] * 10) / 10;
function dateOf(S) {
  if (S.phase === 'prep') return place(S).south && S.place === 'alps' ? SEASONS[S.t].replace(/\w+/, x => ({ Spring: 'Autumn', Summer: 'Winter', Autumn: 'Spring', Winter: 'Summer' })[x]) : SEASONS[S.t];
  const a = (S.early ? 5 : 8) + S.m; return MN[a % 12] + ' ' + (2036 + Math.floor(a / 12));
}
const monthNo = S => ((S.early ? 5 : 8) + S.m) % 12;
const lamps = (m, tech = 0) => clamp(1.08 - .0135 * m * (1 - .4 * Math.min(1, tech / 60)), .4, 1); // nobody can make new grow lamps, so the halls fade and the surface has to take over; good machines slow it down
const season = S => (monthNo(S) + (place(S).flip && S.m > 0 ? 6 : 0)) % 12; // the Rockies end up in the southern half of the globe
const tropic = S => S.place === 'lipno' || S.place === 'alps' || S.place === 'swiss'; // near the new equator: no winter once the dust has settled
const isWinter = S => [11, 0, 1, 2].includes(season(S)) && temp(S) < 6;
const ash = S => Math.round(100 * Math.exp(-S.m / place(S).ash));
const growth = S => clamp((S.m - place(S).grow[0]) / 26, 0, 1) * place(S).grow[1];
const warmth = S => tropic(S) ? 1.05 : [.1, .1, .3, .5, .8, 1, 1.2, 1.7, 2, 1.7, .6, .1][season(S)];
const temp = S => { const [mean, drop, amp] = place(S).temp; return Math.round(mean - drop * Math.exp(-S.m / 14) + amp * Math.cos((season(S) - 6.5) / 6 * Math.PI)); };

/* ---------- people ---------- */
function kill(S, n, only) {
  if (one(S)) { // the weakest are likeliest to go
    let k = Math.min(Math.round(n), S.folk.length), done = 0;
    while (k-- > 0) { const L = S.folk.filter(p => !only || only.includes(p.a < 12 ? 'kids' : p.r)); if (!L.length) break; let x = rnd(S) * sum(L.map(p => 112 - p.hp)); lose(S, L.find(p => (x -= 112 - p.hp) < 0) || L[0], 'dead'); done++; }
    return done;
  }
  n = Math.min(Math.round(n), pop(S)); let k = n;
  while (k > 0) {
    const g = Object.keys(S.pp).filter(x => S.pp[x] > 0 && (!only || only.includes(x))); if (!g.length) break;
    let x = rnd(S) * sum(g.map(y => S.pp[y])); const pick = g.find(y => (x -= S.pp[y]) < 0) || g[0];
    S.pp[pick]--; k--;
  }
  S.dead += n - k; return n - k;
}

/* ---------- effects ---------- */
const STOCK = ['food', 'fuel', 'med', 'parts', 'seed', 'archive', 'tech', 'arms', 'funds'];
const key = k => k === 'seed' ? 'seedStock' : k;
const LABEL = { food: 'rations', fuel: 'fuel', med: 'medicine', parts: 'parts', seed: 'seed', archive: 'books', tech: 'machines', arms: 'weapons', funds: 'budget',
  hope: 'Hope', trust: 'Trust', health: 'Health', accept: 'Acceptance', learning: 'Knowledge', cruel: 'Cruelty', outside: 'Standing outside', court: 'Standing with the court', auth: 'Authority', board: 'Board confidence', talk: 'Talk' };
const label = (S, k) => k === 'court' ? 'Standing with ' + place(S).court : k === 'funds' && S.role === 'one' ? 'money' : LABEL[k];
const PPL = { gen: 'people', kids: 'children', eng: 'engineers', farmer: 'farmers', medic: 'medics', guard: 'guards', off: 'officials' };
function apply(S, fx) {
  const out = [], q = n => (one(S) ? Math.round(n * 10) / 10 : Math.round(n)).toLocaleString('en');
  for (const [k, v] of Object.entries(fx || {})) {
    if (STOCK.includes(k)) { const b = S[key(k)]; S[key(k)] = clamp(b + v, 0, k === 'archive' || k === 'tech' ? 100 : 1e9); const d = S[key(k)] - b; if (Math.abs(d) >= .05) out.push((d > 0 ? '+' : '−') + q(Math.abs(d)) + ' ' + label(S, k)); }
    else if (/^(A|B|C|me)$/.test(k)) { const p = k === 'me' ? me(S) : byId(S, S.cast && S.cast[k]); if (!p) continue; if (v.hp) p.hp = clamp(p.hp + v.hp); if (v.md) p.md = clamp(p.md + v.md); if (v.r) p.r = v.r; if (v.t) p.t = v.t; resum(S); if (v.dead) { out.push(p.n + ' is dead'); lose(S, p, 'dead'); } else if (v.gone) { out.push(p.n + ' is gone'); lose(S, p, 'gone'); } else { if (v.r) { sync(S); out.push(p.n + ' learns a trade'); } if (Math.abs(v.hp || 0) >= 8) out.push(p.n + (v.hp > 0 ? ' is better' : ' is hurt')); if (Math.abs(v.md || 0) >= 8) out.push(p.n + (v.md > 0 ? ' is happier' : ' is unhappy')); } }
    else if (k === 'person') { for (const x of [].concat(v)) { const p = add(S, x); out.push(p.n + (x.a < 1 ? ' is born' : ' joins you')); if (x.a < 1) S.born++; } }
    else if (k === 'back') { const L = S.lost.filter(p => p.how === 'gone' && p.id === S.flags.away); if (L.length) { S.lost = S.lost.filter(p => p !== L[0]); const { n, a, g, r, t, id } = L[0], p = add(S, { n, a, g, r, t }); p.id = id; out.push(p.n + ' is back'); } }
    else if (k in PPL && one(S)) { for (let n = 0; n < v; n++) out.push(add(S, { a: k === 'kids' ? ri(S, 4, 10) : ri(S, 19, 60), r: k === 'kids' ? 'gen' : k === 'farmer' ? 'farm' : k }).n + ' joins you'); }
    else if (k in PPL) { const g = k === 'farmer' ? 'farm' : k, b = S.pp[g]; S.pp[g] = Math.max(0, b + v); const d = S.pp[g] - b; if (d) out.push((d > 0 ? '+' : '−') + Math.abs(d) + ' ' + PPL[k]); }
    else if (k === 'gone') { const d = S.dead, n = kill(S, v, ['gen', 'off', 'eng']); S.dead = d; if (n) out.push(n + (n === 1 ? ' person leaves' : ' people leave')); }
    else if (k === 'dead') { const n = kill(S, v); if (n) out.push(one(S) ? S.lost.slice(-n).map(p => p.n + ' is dead').join(', ') : n + (n === 1 ? ' death' : ' deaths')); }
    else if (k in S.ax) { S.ax[k] = clamp(S.ax[k] + v, -100, 100); out.push('Towards ' + AXES[k][v > 0 ? 1 : 0].toLowerCase()); }
    else if (k in S.fac) { S.fac[k] = Math.max(1, S.fac[k] + v); norm(S); out.push(FACTIONS[k].n + (v > 0 ? ' gain' : ' lose') + ' followers'); }
    else if (k === 'custom') { if (!S.customs.find(c => c.id === v)) { S.customs.push({ id: v, d: dateOf(S) }); out.push('New custom: ' + CUSTOMS[v].n); note(S, tx(S, 'A custom takes hold: ' + CUSTOMS[v].n.toLowerCase() + '.')); } }
    else if (k === 'uncustom') S.customs = S.customs.filter(c => c.id !== v);
    else if (k === 'later') S.queue.push({ id: v[0], m: S.m + v[1] });
    else if (k === 'flag') S.flags[v] = S.flags[v] || true;
    else if (k === 'wreck') { const r = S.rooms.find(r => r && r.type === v && r.c > 20); if (r) { r.c = Math.max(5, r.c - 35); out.push(roomName(S, v) + ' damaged'); } }
    else if (k in LABEL) { S[k] = clamp(S[k] + v, k === 'outside' || k === 'court' ? -100 : 0, 100); out.push(label(S, k) + (v > 0 ? ' up' : ' down') + (Math.abs(v) >= 10 ? ' sharply' : '')); if (k === 'health' || k === 'hope') spread(S); }
    else throw Error('unknown effect ' + k);
  }
  return out;
}
const resum = S => { S.health = sum(S.folk.map(p => p.hp)) / S.folk.length; S.hope = sum(S.folk.map(p => p.md)) / S.folk.length; };
function norm(S) { const t = sum(Object.values(S.fac)); for (const k in S.fac) S.fac[k] = S.fac[k] / t * 100; }
const cust = (S, id) => S.customs.some(c => c.id === id);

/* ---------- preparation ---------- */
const slots = (S, by) => role(S).builders[by].max + (by === 'self' && S.extra.quit ? 1 : 0) - (S.built[by] || 0);
function build(S, i, type, by) {
  const b = role(S).builders[by], c = price(S, ROOMS[type].cost * b.mul);
  if (S.rooms[i] || S.funds < c || slots(S, by) < 1) return false;
  S.funds = Math.round((S.funds - c) * 10) / 10; S.built[by] = (S.built[by] || 0) + 1; if (b.talk) S.talk = clamp(S.talk + b.talk);
  put(S, i, type, clamp(rr(S, ...b.q) - (by === 'self' ? 0 : place(S).rot || 0), .1, 1)); S.rooms[i].by = by; return true;
}
function spend(S, c) { c = price(S, c); if (S.funds < c) return false; S.funds = Math.round((S.funds - c) * 10) / 10; return true; }
const buy = (S, g) => spend(S, GOODS[g].c) && (S[key(g)] = g === 'archive' || g === 'tech' ? Math.min(100, S[g] + qty(S, g)) : S[key(g)] + qty(S, g), one(S) && (S.talk = clamp(S.talk + .4)), true);
const hire = (S, g) => !one(S) && pop(S) + 20 + S.sold <= beds(S) && spend(S, 4) && (S.pp[g] += 20, true);
const upgrade = (S, u) => !S.upg[u] && spend(S, UPG[u].c) && (S.upg[u] = true);
const inspect = (S, i) => !S.rooms[i].known && spend(S, 1.5) && (S.rooms[i].known = true);
const reinforce = (S, i) => S.rooms[i].q < .9 && spend(S, 5) && (S.rooms[i].q = Math.min(.95, S.rooms[i].q + .25), S.rooms[i].known = true);
const grade = r => r.q > .8 ? 'Sound' : r.q > .6 ? 'Acceptable' : r.q > .4 ? 'Poor' : 'Dangerous';

function prepEvent(S) { // up to two a season, the second after the first is answered
  const L = EVENTS.filter(e => e.prep === S.t && fits(S, e) && (!e.when || e.when(S))), take = () => L.length ? L.splice(ri(S, 0, L.length - 1), 1)[0] : null, e = take(), f = take(); S.next = f && f.id; if (e) begin(S, e);
}
function nextSeason(S) {
  if (S.event) return;
  if (S.t === 5 || (S.t === 4 && S.early)) return beginTurning(S);
  S.t++; S.funds = Math.round((S.funds + (S.extra.quit ? 0 : role(S).income[S.t])) * 10) / 10; S.built = {}; S.visits = 0; if (S.role === 'gov') S.auth = clamp(S.auth - [0, 4, 6, 9, 12, 14][S.t]); prepEvent(S);
}
// may this event happen to this player in this place
const fits = (S, e) => (e.who || 'go').includes(S.role === 'one' ? '1' : S.role[0]) && (!e.at || e.at.split(' ').includes(S.place));
function autoPrep(S, until = 6) { // a sensible director; used for late starts and by the tests
  const o = one(S), plan = o ? [['farm', 6, 'local'], ['dorm', 9, 'self'], ['farm', 2, 'local'], ['turbine', 10, 'local'], ['stores', 5 + 6, 'self'], ['shop', 7, 'self'], ['clinic', 3, 'local']]
    : [['turbine', 2, 'taka'], ['farm', 8, 'army'], ['clinic', 3, 'taka'], ['stores', 12, 'army'], ['turbine', 13, 'taka'], ['dorm', 10, 'taka'], ['farm', 9, 'army'], ['shop', 4, 'taka'], ['dorm', 5, 'taka'], ['school', 14, 'army'], ['hall', 16, 'toyo'], ['farm', 17, 'taka'], ['vault', 18, 'army']];
  let k = plan.filter(p => S.rooms[p[1]]).length, g = 0; const goods = ['food', 'food', 'med', 'food', 'parts', 'seed', 'food', 'fuel', 'food', 'archive', 'med', 'parts', 'food', 'seed', 'fuel', 'food', 'food', 'archive', 'med', 'parts', 'food', 'seed', 'food', 'food', 'parts', 'med'];
  const crew = ['eng', 'farm', 'medic', 'guard', 'eng', 'farm'], ask = ['farmer', 'vet', 'spark', 'sis', 'teacher', 'soldier'];
  while (S.phase === 'prep' && S.t < until) {
    while (S.event) { const E = ev(S.event); choose(S, Math.max(0, E.opts.findIndex(x => canChoose(S, x)))); S.outcome = null; }
    if (o) { if (S.t === 1) special(S, 'loan'); if (S.t === 2) special(S, 'house'); if (S.t === 3) special(S, 'story'); }
    if (S.role === 'org') while (roomLeft(S) >= (S.t < 4 ? 60 : 40) && S.sold < 140 && sell(S));
    if (S.role === 'gov') decree(S, ['grain', 'audit', 'draft', 'grain', 'audit', 'grain'][S.t]);
    for (let n = 0; n < 3 && k < plan.length; n++) { const [t, i, by] = plan[k]; if (build(S, i, t, by) || (o && build(S, i, t, 'self'))) k++; else break; }
    if (o) while (ask.length && S.visits < 2) { if (!invite(S, ask[0]) && pop(S) + 1 > beds(S)) break; ask.shift(); }
    if (S.t === 1) upgrade(S, 'drain'); if (S.t === 2) upgrade(S, 'shield'); if (S.t === 3) upgrade(S, 'radio');
    if (S.t && crew.length && hire(S, crew[0])) crew.shift();
    const keep = S.t < 4 && k < plan.length ? o ? 14 : 30 : 0;
    for (let n = 0; n < 9 && S.funds > keep + 10; n++) if (!buy(S, goods[g++ % goods.length])) break;
    nextSeason(S);
  }
}

// what the plan is still missing, as if the doors closed today: [2 a problem, 1 soon, 0 fine; words, icon, where to deal with it]
function outlook(S) {
  const P = Math.max(pop(S) + S.sold, one(S) ? 0 : beds(S)), k = one(S) ? .62 : 1, n = t => have(S, t).length, L = [], months = S.food / P, grown = Math.round(n('farm') * (one(S) ? 5 : 120) / P * 100);
  const make = 45 * place(S).turb * n('turbine'), need = (12 + place(S).cold + sum(S.rooms.filter(Boolean).map(r => ROOMS[r.type].use))) * k, gap = need - make, water = n('well') * (one(S) ? 16 : 350), dig = t => 'want:' + t, name = t => roomName(S, t).toLowerCase();
  const lack = 60 * (1 - grown / 100); L.push([months < 5 || (months < 12 && grown < 60) ? 2 : months < lack * .6 ? 1 : 0, `${P} people have ${months < 1 ? 'less than a month' : `about ${months < 10 ? Math.round(months * 10) / 10 : Math.round(months)} ${Math.round(months * 10) === 10 ? 'month' : 'months'}`} of food in store. ${grown ? `Indoor crops could cover about ${Math.min(100, grown)}% of their needs.` : `Build a ${name('farm')} to grow food.`}`, 'food', grown < 60 ? dig('farm') : 'tab:goods']);
  L.push([gap > 0 && S.fuel / gap < 24, gap <= 0 ? 'You can meet current demand without fuel.' : S.fuel / gap >= 60 ? 'At this rate, you have fuel for at least five years.' : `${n('turbine') ? 'Your rooms need more power than you generate.' : `No ${name('turbine')} yet.`} ${S.fuel / gap < 1 ? 'Less than a month of fuel left.' : `You have fuel for ${Math.floor(S.fuel / gap)} ${S.fuel / gap < 2 ? 'month' : 'months'} at this rate.`}`, 'power', dig('turbine')]);
  L.push([water < P, water < P ? `Clean water for ${water} of ${P} people. Build a well.` : 'Clean water for everyone.', 'water', dig('well')]);
  L.push([!n('clinic'), n('clinic') ? 'You have a place to treat the sick.' : `Build ${one(S) ? 'a' : 'an'} ${name('clinic')} to treat the sick.`, 'health', dig('clinic')]);
  L.push([!S.upg.shield, S.upg.shield ? 'Shielded wiring reduces damage from the solar flare.' : 'Choose Shielded wiring under Upgrades to limit damage from the solar flare.', 'u_shield', 'tab:build']);
  L.push([!n('vault'), n('vault') ? 'Seed, books, machines and weapons are protected from damp.' : `Build a ${name('vault')} to keep seed, books, machines and weapons dry.`, 'r_vault', dig('vault')]);
  const few = legacy(S).filter(x => x.v < .5 && ['seed', 'archive', 'tech', 'arms'].includes(x.k)).map(x => x.n.toLowerCase()); if (few.length) L.push([S.t > 2 ? 2 : 1, `Stock up for life outside. You’re short of ${few.join(', ')}.`, 'flag', 'tab:goods']);
  return L.map(x => [x[0] === true ? 2 : +x[0], ...x.slice(1)]).sort((a, b) => b[0] - a[0]);
}
// what needs the player this month, worst first: s 2 urgent, 1 soon, 0 a chance; k icon, t words, go where to deal with it
function alerts(S) {
  const f = forecast(S), L = [], J = S.jobs, add = (s, k, t, go) => L.push({ s, k, t, go }), idx = r => 'room:' + S.rooms.indexOf(r), low = t => have(S, t).sort((a, b) => a.c - b.c)[0], weak = t => low(t) ? idx(low(t)) : 'tab:crews', mth = n => n < 1 ? 'less than a month' : n < 1.5 ? 'about a month' : 'about ' + Math.round(n) + ' months';
  const net = f.need - f.farm - f.fields - f.trade, mon = net > 0 ? S.food / net : 99, halls = have(S, 'farm').filter(r => live(r) && r.on).length, idle = halls - J.farm, free = crews(S) - usedCrews(S), nm = r => roomName(S, r.type);
  if (mon < 10) add(mon < 5 ? 2 : 1, 'food', `Food will last ${mth(mon)} at this rate.${idle >= 1 ? ` Assign more ${one(S) ? 'people to grow rooms' : 'crews to growing halls'}.` : S.ration === 'full' ? ' Consider reducing rations.' : ''}`, idle >= 1 ? 'tab:crews' : 'at:ration');
  if (f.p.r < .97) add(2, 'power', `You have ${Math.round(f.p.r * 100)}% of the power you need. ${low('turbine') ? `Check the ${roomName(S, 'turbine').toLowerCase()} or switch off an unused room.` : 'Switch off unused rooms.'}`, weak('turbine')); else if (f.p.burn > .5 && S.fuel / f.p.burn < 8) add(1, 'fuel', `Fuel will last ${mth(S.fuel / f.p.burn)} at this rate. Switch off unused rooms to save it.`, weak('turbine'));
  if (f.water < .97) add(2, 'water', `Clean water for ${Math.round(f.water * 100)}% of your people. ${low('well') ? 'Check the well and its power supply.' : 'Refit a room as a well.'}`, weak('well'));
  const [g, c] = S.rooms; if (!live(g) !== !live(c)) add(2, 'airl', `Only ${live(g) ? `the ${nm(g).toLowerCase()}` : 'the air shaft'} still lets air in. ${live(g) ? 'Repair the ventilation first.' : `Repair the ${nm(g).toLowerCase()} first.`}`, idx(live(g) ? c : g));
  const down = S.rooms.filter(r => r && !live(r) && r !== g && r !== c), bad = S.rooms.filter(r => live(r) && r.c < 45).sort((a, b) => a.c - b.c); if (down.length) add(2, 'j_repair', `Collapsed: ${down.map(r => nm(r).toLowerCase()).join(', ')}. Choose which to repair first.`, idx(down[0])); if (bad.length) add(1, 'j_repair', `${nm(bad[0])} at ${Math.round(bad[0].c)}%.${bad.length > 1 ? ` ${bad.length - 1} other ${bad.length > 2 ? 'rooms are' : 'room is'} below 45%.` : ''} Rooms collapse below 15%.`, idx(bad[0]));
  for (const [k, n, a, b] of [['health', 'Health', 45, 58], ['hope', 'Hope', 30, 40], ['trust', 'Trust', 25, 36]]) if (S[k] < b) { const w = S.why[k] && S.why[k].L.find(x => x[1] < 0); add(S[k] < a ? 2 : 1, k, `${n} is low at ${Math.round(S[k])}.${w ? ` A factor last month: ${w[0]}.` : ''}`, k === 'health' ? 'tab:crews' : 'tab:people'); }
  const use = f.P * (one(S) ? .1 : .02); if (J.care && S.med / use < 5) add(1, 'med', S.med < 1 ? 'Care needs at least 1 unit of medicine. Look for more outside.' : `Medicine will last ${mth(S.med / use)} at this rate.`, 'tab:crews');
  if (S.parts < (one(S) ? 5 : 25)) add(1, 'parts', 'Parts are low. Without them, repairs go at 30% of normal speed.', weak('shop'));
  const G = S.goal && GOALS[S.goal.id]; if (G && !G.ok(S) && S.goal.due - S.m <= 3) add(1, 'board', `Board target due soon. ${G.t}.`, 'at:board');
  if (S.m > 30) { const few = legacy(S).filter(x => x.v < .4 && x.k !== 'food').map(x => x.n.toLowerCase()); if (few.length) add(1, 'flag', `You’re short of ${few.join(', ')} for life outside.`, 'tab:after'); }
  if (live(g) && ash(S) <= 35 && S.m > 6 && !(J.surface > 0)) add(0, 'j_surface', growth(S) > 0 && S.seedStock >= 5 ? `${S.door === 'shut' ? 'Choose Work parties, then assign' : 'Assign'} people to work outside. Crops can grow again.` : `${S.door === 'shut' ? 'Choose Work parties, then send' : 'Send'} people outside to look for supplies.`, S.door === 'shut' ? 'at:door' : 'tab:crews');
  if (free >= (one(S) ? 4 : 3) && !S.holiday) add(0, 'j_rest', one(S) ? `${free} people are resting. You can give them work.` : `${free} crews are resting. Each of the first four helps keep hope up.`, 'tab:crews');
  return L.sort((a, b) => b.s - a.s);
}

/* ---------- the Turning ---------- */
function beginTurning(S) {
  S.phase = 'turning'; S.step = 0; S.m = 0; S.report = []; S.decT = -9;
  if (one(S)) { // whoever lives on the site is safe; one of the others may still be on the road
    const far = S.folk.filter(p => p.from && p.a >= 16); S.flags.late = far.length ? far[ri(S, 0, far.length - 1)].id : 0;
    note(S, 'At four in the afternoon the sky turns green. ' + pop(S) + ' people know where to come.'); assign(S); begin(S, ev('h_doors1')); return;
  }
  if (S.role === 'org') { const n = S.sold; S.pp.gen += Math.round(n * .6); S.pp.off += Math.round(n * .15); S.pp.kids += n - Math.round(n * .6) - Math.round(n * .15); S.board = clamp(48 + n / 12); }
  const free = Math.max(0, beds(S) - pop(S)); // listed families take the beds that are left
  S.pp.gen += Math.round(free * .64); S.pp.kids += free - Math.round(free * .64); S.jobs.farm = Math.min(3, have(S, 'farm').length); S.event = 'doors1';
  note(S, 'The sirens sound. ' + pop(S) + ' people on the list are inside or at the gate.');
}
function assign(S) { // give everyone in a household something sensible to do
  for (const p of S.folk) p.job = null; const want = ['farm', 'repair', 'care', 'farm', 'repair', 'watch', 'repair', 'school'], fit = { farm: 'farm', repair: 'eng', care: 'medic', watch: 'guard', school: 'off' };
  let nf = have(S, 'farm').length; for (const j of want) { if (j === 'farm' && nf-- <= 0) continue; const L = free1(S); if (L.length < 2) break; (L.find(p => p.r === fit[j]) || L.find(p => p.r === 'gen') || L[0]).job = j; } sync(S);
}
const DEPTH = [1.2, 1.02, .9, .8], row = (S, i) => Math.floor(i / S.cols);
function shake(S, strength) {
  const hits = []; strength *= place(S).q;
  S.rooms.forEach((r, i) => {
    if (!r) return;
    let d = strength * (1.25 - r.q) * DEPTH[row(S, i)] * rr(S, .4, 1.4) * (r.brace ? .5 : 1) * (cust(S, 'listen') && S.phase === 'survive' ? .75 : 1);
    d = Math.min(d, r.c); if (d >= 1) { hurt(S, r, d); hits.push({ i, d }); }
  });
  return hits;
}
function hurt(S, r, d) {
  const was = live(r); r.c = clamp(r.c - d);
  const nst = have(S, 'stores').length;
  if (r.type === 'stores' && d > 6) S.food *= 1 - Math.min(.5, d / 100 * .8) / nst;
  if (r.type === 'school' && d > 6 && !have(S, 'vault').some(live)) S.archive *= 1 - d / 250;
  if (r.type === 'vault' && d > 6) spoil(S, d / 250);
  if (was && !live(r)) S.report.push(roomName(S, r.type) + ' has collapsed.');
}
const KEPT = ['seedStock', 'archive', 'tech', 'arms'], spoil = (S, f) => { for (const k of KEPT) S[k] *= 1 - clamp(f, 0, .9); if (S.arms % 1) S.arms = Math.floor(S.arms + rnd(S)); }, vault = S => have(S, 'vault').some(live);
const teams = S => one(S) ? Math.max(1, Math.min(7, S.folk.filter(works).length)) : Math.min(8, 3 + Math.floor(S.pp.eng / 25) + Math.floor(S.pp.guard / 30) + Math.floor(S.pp.medic / 40));
const TROUBLE = {
  dorm: ['The ceiling is down on the bunks. People are calling from under it.', 12, 38], turbine: ['The switchgear is burning.', 2, 8],
  stores: ['Water is running over the sacks.', 0, 3], well: ['A burst main is flooding the pump room.', 1, 5],
  farm: ['The racks have fallen across the aisles.', 3, 12], clinic: ['The wall beside the patients is shifting. They\'re too ill to move.', 5, 16],
  shop: ['Gas cylinders are loose among the machines.', 3, 12], school: ['Shelves have fallen across the desks. Children were inside.', 4, 16],
  hall: ['The crowd ran for one door.', 5, 20], gate: ['The outer door has buckled. Ash is coming in.', 2, 8], vault: ['The racks have come down across the vault door.', 0, 3], control: ['The ventilation has stopped.', 3, 12],
};
const TROUBLE1 = { dorm: 'The ceiling is down on the bunks.', turbine: 'The wheel has slipped its bearing and is grinding into the wall.', stores: 'Water is running over the sacks.', well: 'A burst pipe is flooding the pump.', farm: 'The racks have come down.', clinic: 'The wall is moving behind the shelves.', shop: 'A gas bottle is loose among the tools.', school: 'The shelves are down.', hall: 'The stove has tipped over.', gate: 'The hatch has buckled. Ash is coming in.', vault: 'The shelves have come down.', control: 'The fan has stopped.' };
function incidents1(S, hits, wave) { // a household: at most a few people are in danger, and you know them
  const L = [...S.folk], list = hits.filter(h => h.d > 9).sort((a, b) => b.d - a.d).slice(0, 5).map((h, n) => {
    const r = S.rooms[h.i], who = L.length > 2 && rnd(S) < (n < 2 ? .5 : .2) ? L.splice(ri(S, 0, L.length - 1), 1)[0].id : 0;
    return { i: h.i, text: TROUBLE1[r.type], who, risk: who ? 1 : 0, need: h.d > 32 ? 3 : h.d > 18 ? 2 : 1, team: 0 };
  });
  S.triage = list.length ? { wave, list } : null;
}
function incidents(S, hits, wave) {
  if (one(S)) return incidents1(S, hits, wave);
  const list = hits.filter(h => h.d > 9).sort((a, b) => b.d - a.d).slice(0, 7).map(h => {
    const r = S.rooms[h.i], [text, a, b] = TROUBLE[r.type];
    return { i: h.i, text, risk: Math.round(rr(S, a, b) * clamp(h.d / 35, .4, 1.5)), need: h.d > 32 ? 3 : h.d > 18 ? 2 : 1, team: 0 };
  });
  S.triage = list.length ? { wave, list } : null;
}
function resolveTriage(S) { const lines = rescue(S); if (gone(S)) finish(S, 'lost'); return lines; }
function rescue(S) {
  const lines = []; let lost = 0;
  if (one(S)) {
    for (const x of S.triage.list) {
      const r = S.rooms[x.i], p = Math.min(1, x.team / x.need), who = x.who && byId(S, x.who), n = W.ROOMS1[r.type][0]; let t = n + ': ' + (p >= 1 ? 'reached in time' : p > 0 ? 'too few hands' : 'nobody came');
      if (p < 1) hurt(S, r, (1 - p) * rr(S, 14, 30));
      if (who) { if (rnd(S) < .04 + (1 - p) * .5) { t += '. ' + who.n + ' is dead'; lose(S, who, 'dead'); lost++; } else { who.hp = clamp(who.hp - rr(S, 4, 14) - (1 - p) * 30); t += '. ' + who.n + (p >= 1 ? ' is out' : ' is out, and badly hurt'); } }
      lines.push(t + '.');
    }
    S.triage = null; if (S.folk.length) resum(S); S.hope = clamp(S.hope - lost * 9); spread(S); return lines;
  }
  for (const x of S.triage.list) {
    const r = S.rooms[x.i], p = Math.min(1, x.team / x.need), d = Math.min(pop(S), Math.round(x.risk * (.12 + (1 - p) * rr(S, .5, .88))));
    kill(S, d); lost += d; const n = ROOMS[r.type].n;
    if (p < 1) { hurt(S, r, (1 - p) * rr(S, 14, 30)); if (r.type === 'turbine') S.fuel *= 1 - (1 - p) * .2; }
    lines.push(n + ': ' + (p >= 1 ? 'reached in time' : p > 0 ? 'too few hands' : 'nobody came') + (d ? ', ' + d + (d === 1 ? ' dead' : ' dead') : ', no deaths') + '.');
  }
  S.hope = clamp(S.hope - lost / Math.max(20, pop(S)) * 60); S.triage = null;
  if (lost) note(S, lost + (lost === 1 ? ' person dies' : ' people die') + ' before the teams are finished.');
  return lines;
}
const WAVES = [
  ['The Sun erupts', 'For eleven seconds white light pours down the vents. You squeeze your eyes shut and still you can see the grille, every bar of it. A high whine starts in the wiring.'],
  ['The ground shifts', 'The Earth\'s crust slips. The floor tilts so sharply you slide into the wall. You get down flat and hang on to the person beside you. For nine hours the ground heaves under your ribs.'],
null, // each place has its own, see world.js
];
const waveText = (S, w) => w === 1 ? [WAVES[1][0], WAVES[1][1] + ' By the end of the week this valley is ' + place(S).km.toLocaleString('en') + ' kilometres from where it was.'] : WAVES[w] || place(S).wave;
const FLOOD = [[0, 0, 0, 0], [.08, .2, .5, .8], [.8, .7, .8, 1]]; // chance that the water gets into a room, by level
function turningStep(S) { // called when no event and no triage is pending
  if (gone(S)) return finish(S, 'lost');
  if (one(S) ? !S.seen.h_doors2 && S.flags.late : !S.seen.doors2) { begin(S, ev(one(S) ? 'h_doors2' : 'doors2')); return; }
  if (S.step === 2 && place(S).water && !S.sea && S.rooms[0].c < 40) { S.sea = 'in'; begin(S, ev(one(S) ? 'h_breach' : 'breach')); return; } // the gate will not hold the water: decide now
  if (S.step === 3 && choked(S)) return bury(S);
  S.report = []; const w = S.step++;
  if (w === 0) {
    S.was = { pop: pop(S), food: S.food }; const hits = []; S.rooms.forEach((r, i) => { if (r && ['turbine', 'control', 'clinic', 'shop'].includes(r.type)) { const d = S.upg.shield ? rr(S, 2, 12) : rr(S, 22, 50); hurt(S, r, d); hits.push({ i, d }); } });
    note(S, S.upg.shield ? 'The Sun erupts. The shielded wiring holds.' : 'The Sun erupts and burns out much of the wiring.'); incidents(S, hits, 0);
  } else if (w === 1) {
    const hits = shake(S, rr(S, 66, 84)); if (!vault(S)) spoil(S, .15); S.health = clamp(S.health - rr(S, 8, 15)); S.quakes.push({ m: 0, s: 60 }); note(S, 'Nine hours of shaking split the rock around the shelter.'); incidents(S, hits, 1);
  } else if (w === 2) {
    const hits = []; S.rooms.forEach((r, i) => {
      if (!r) return; const y = row(S, i), p = FLOOD[place(S).water][y] * (S.upg.drain ? [1, .4, .65][place(S).water] : 1) * (1.3 - r.q * .6) * (S.sea === 'blown' ? .5 : 1);
      if (rnd(S) < p) { const d = rr(S, 12, 40) * (S.upg.drain ? .75 : 1) * [0, 1.2, 1.8][place(S).water]; hurt(S, r, d); r.wet = true; hits.push({ i, d }); }
    });
    if (!live(S.rooms[0]) && !S.sea) S.sea = 'late';
    const deep = place(S).water > 1, wash = { in: 1, up: 1, late: .3 }[S.sea] || 0;
    if (wash) { // water comes in through the gate and down the shaft
      S.rooms.forEach((r, i) => { if (!r || (!deep && !row(S, i))) return; const d = rr(S, 25, 60) * wash * (S.upg.drain ? .7 : 1); hurt(S, r, d); r.wet = true; hits.push({ i, d }); });
      S.food *= 1 - (deep ? .6 : .35) * wash; const n = kill(S, pop(S) * (deep ? rr(S, .7, 1.05) : rr(S, .05, .14)) * wash * (S.sea === 'up' ? deep ? .6 : .2 : 1));
      note(S, (S.sea === 'late' ? 'The gate gives way under the water. ' : 'Water pours through the broken gate and down the shaft. ') + (n ? n + (n === 1 ? ' person drowns.' : ' people drown.') : 'Everyone gets clear.')); if (gone(S)) return perish(S, 'sea');
    }
    if (!vault(S)) spoil(S, Math.min(.4, hits.length * .06)); S.clog = rnd(S) < [.1, .45, .75][place(S).water] * (S.upg.drain ? .7 : 1); // ash or silt in the air shaft
    note(S, !place(S).water ? 'High winds batter the shelter. The water stops far below.' : place(S).water > 1 ? 'For a day the sea covers the hill. ' + (hits.length ? 'Water breaks through into the shelter.' : 'The rooms stay dry.') : hits.length ? 'Floodwater surges up the valley and into the shelter.' : 'The valley floods. The rooms stay dry.'); incidents(S, hits, 2);
  } else {
    S.phase = 'survive'; S.m = 1; S.clog = false; S.hope = clamp(S.hope - 8); spread(S); S.pops.push(pop(S));
    S.report = toll(S);
    note(S, 'The first roll call. ' + pop(S) + ' answer. ' + S.dead + ' do not.'); begin(S, ev(one(S) ? 'h_roll' : 'rollcall')); if (S.role === 'org') S.queue.push({ id: 'o_board', m: 2 });
  }
  if (one(S)) spread(S); else S.food = Math.round(S.food);
}

/* ---------- buried: air comes in through the gate and through the air shaft of the control room. With both blocked there are only days left ---------- */
function perish(S, by) { S.dead += pop(S); if (one(S)) { for (const p of S.folk) S.lost.push({ id: p.id, n: p.n, a: p.a, g: p.g, r: p.r, t: p.t, how: 'dead', m: S.m, d: dateOf(S) }); S.folk = []; sync(S); } else for (const k in S.pp) S.pp[k] = 0; finish(S, 'lost'); S.ending.by = by; }
const choked = S => !live(S.rooms[0]) && (!live(S.rooms[1]) || S.clog);
function bury(S) {
  const r1 = (a, b) => Math.round(rr(S, a, b) * 10) / 10;
  const later = S.phase === 'survive'; // an aftershock brings down less than the Turning did
  S.bury = { air: 100, day: 0, lime: false, gate: S.upg.escape ? r1(2, 3.5) : later ? r1(2.5, 5) : S.sea === 'blown' ? r1(8, 11) : r1(5.5, 9), shaft: later ? r1(1.5, 4) : r1(3, 7.5) }; note(S, 'Both ways out are blocked. You have a few days of air left.'); begin(S, ev(one(S) ? 'h_buried' : 'buried'));
}
const DIG = { all: { gate: [2.1, 3], air: 1.5 }, turns: { gate: [1.3, 1.9], air: 1 }, shaft: { shaft: [1.1, 1.7], air: .8 } }; // metres in two days, and how hard people breathe
const breath = S => 19 * clamp(pop(S) / beds(S), .6, 1.5) * (S.upg.air ? .5 : 1), arm = S => clamp(.75 + (one(S) ? S.folk.filter(p => works(p) && p.a < 65).length / pop(S) * .35 : S.pp.eng / pop(S) * 1.5), .75, 1.2) * (.8 + S.health / 500);
const airDays = S => Math.max(1, Math.round(S.bury.air / breath(S) * 2)), limeUp = S => { S.bury.lime = true; S.bury.air = Math.min(100, S.bury.air + 18); begin(S, ev(one(S) ? 'h_buried' : 'buried')); };
function digHint(S, how) { const d = DIG[how], [a, b] = (d.gate || d.shaft).map(x => Math.round(x * arm(S) * 10) / 10); return `Two days to clear ${a} to ${b} metres. Uses ${Math.round(breath(S) * d.air)}% of the full air supply`; }
function digDay(S, how) { // returns what happened, in words
  const b = S.bury, d = DIG[how], way = d.gate ? 'gate' : 'shaft', o = one(S), m = Math.round(rr(S, ...d[way]) * arm(S) * 10) / 10; b.day += 2; b[way] = Math.max(0, Math.round((b[way] - m) * 10) / 10); b.air = Math.round(b.air - breath(S) * d.air);
  if (how === 'all') { S.health = clamp(S.health - 3); if (o) spread(S); }
  if (b[way] <= 0) { const r = S.rooms[way === 'gate' ? 0 : 1]; r.c = Math.max(r.c, 40); if (way === 'shaft') S.clog = false; const n = b.day; S.bury = null; S.hope = clamp(S.hope + 6); if (o) spread(S); note(S, `After ${n} days, ${way === 'gate' ? 'they dig their way out' : 'the air shaft is clear'}.`); return way === 'gate' ? `On day ${n} you put a shovel through the last of it. Cold air comes in round the handle. You lie down to get your face up close to the hole.` : `On day ${n} a lump of wet ash drops on your head. While you're wiping it out of your eyes you feel a draught on the back of your neck. You can leave the rest of the digging till tomorrow.`; }
  if (b.air <= 0) { perish(S, 'air'); return 'You sit down for a minute. You can hear a shovel scraping along the floor somewhere behind you. After a while that stops too.'; }
  let n = 0; if (b.air < 30) { n = kill(S, o ? rnd(S) < .3 ? 1 : 0 : pop(S) * rr(S, .005, .02)); S.health = clamp(S.health - 5); S.hope = clamp(S.hope - 3); if (o && S.folk.length) { resum(S); spread(S); } if (gone(S)) perish(S, 'air'); }
  if (S.phase !== 'end') begin(S, ev(o ? 'h_buried' : 'buried'));
  return `In two days you clear ${m} metres. Another ${b[way]} to go. ${b.air < 30 ? 'Everybody has a headache, and people say things twice.' : b.air < 60 ? 'Climbing the ladder leaves you breathless.' : 'The air smells of wet stone and people.'}${n ? ` ${n === 1 ? 'One person does' : n + ' people do'} not wake up.` : ''}`;
}
const hold = (S, how) => clamp(how === 'brace' ? (place(S).water > 1 ? .5 : .8) + (S.upg.drain ? .1 : 0) + S.rooms[0].q * .1 : (place(S).water > 1 ? .4 : .65) + (one(S) ? S.folk.some(p => p.r === 'eng' && works(p)) ? .2 : 0 : Math.min(.25, S.pp.eng / 200)), 0, .95), odds = p => `Chance of holding is about ${Math.round(p * 10)} in 10`;
function stand(S, how) { const ok = rnd(S) < hold(S, how); S.sea = ok ? 'held' : 'in'; if (ok) S.rooms[0].c = Math.max(S.rooms[0].c, how === 'weld' ? 45 : 5); return ok; }

function toll(S) { // what the Turning cost, and what the precautions were worth
  const R = S.rooms.filter(Boolean), down = R.filter(r => !live(r)), bad = R.filter(r => live(r) && r.c < 45).length, wet = R.filter(r => r.wet).length, lost = S.was ? Math.round(S.was.food - S.food) : 0, L = [];
  L.push(S.dead ? `The Turning killed ${S.dead} of ${S.was ? S.was.pop : pop(S) + S.dead}.` : 'Everybody lived through the Turning.');
  L.push((down.length ? 'Down: ' + down.map(r => roomName(S, r.type).toLowerCase()).join(', ') + '.' : 'No rooms have collapsed.') + (bad ? ` ${bad}${down.length ? ' more' : ''} ${bad === 1 ? 'is' : 'are'} below half strength.` : ''));
  if (lost > S.k * 100) L.push(lost.toLocaleString('en') + ' rations are spoiled or buried.');
  L.push(S.upg.shield ? 'The shielded wiring held.' : 'The Sun burnt through unshielded wiring.');
  if (place(S).water) L.push((wet ? `Water got into ${wet} ${wet === 1 ? 'room' : 'rooms'}. ` : 'No water got in. ') + (S.upg.drain ? 'The drainage tunnel took the rest.' : wet ? 'There was no drainage tunnel.' : ''));
  if (!live(S.rooms[0])) L.push('The way out is buried. Air still comes down the shaft.');
  return L.map(x => x.trim());
}

/* ---------- a month under the mountain ---------- */
function power(S) {
  const make = sum(have(S, 'turbine').filter(r => live(r) && r.on).map(r => 45 * place(S).turb * r.c / 100));
  const cold = Math.max(2, 4 + (isWinter(S) ? 6 : 0) + (S.m < 24 ? 4 : 0) + place(S).cold);
  const need = (cold + sum(S.rooms.filter(r => live(r) && r.on).map(r => ROOMS[r.type].use))) * (one(S) ? .62 : 1); // smaller rooms, fewer lamps
  const burn = Math.min(S.fuel, Math.max(0, need - make));
  return { make, need, burn, r: Math.min(1, (make + burn) / need) };
}
const eff = (S, type, pr) => sum(have(S, type).filter(r => live(r) && r.on).map(r => r.c / 100 * pr));
const URGENT = r => ['turbine', 'well', 'control'].includes(r.type) ? 1.8 : ['farm', 'gate', 'stores'].includes(r.type) ? 1.35 : 1; // crews mend life support first
const usedCrews = S => one(S) ? S.folk.filter(p => p.job).length : sum(Object.values(S.jobs));
const crews = S => one(S) ? S.folk.filter(works).length : 10 + (S.draft > 0 ? 2 : 0);
const trait = (S, t) => one(S) ? S.folk.filter(p => p.t === t).length : 0;
function forecast(S) { // shown to the player and used by the month itself
  const p = power(S), P = pop(S), J = S.jobs, nf = have(S, 'farm').filter(r => live(r) && r.on).length;
  const vigour = .7 + .3 * S.health / 100, size = one(S) ? 1 : clamp(adults(S) / 300, .25, 1.2), k = S.k;
  const farm = nf ? eff(S, 'farm', p.r) * (one(S) ? 7 : 165) * lamps(S.m, S.tech) * Math.min(1, J.farm * size * 1.15 / nf) * (one(S) ? .8 + .3 * Math.min(1, skilled(S, 'farm') / nf) : .7 + .3 * Math.min(1, S.pp.farm / (15 * nf * k))) * vigour : 0;
  const gate = live(S.rooms[0]) && S.door !== 'shut' ? 1 : 0;
  const fields = J.surface * gate * (one(S) ? 2.8 : 135) * size * growth(S) * warmth(S) * Math.min(1, S.seedStock / 40) * (one(S) ? .75 + .35 * Math.min(1, skilled(S, 'surface') / Math.max(1, S.folk.filter(p => p.job === 'surface').length)) : .7 + Math.min(.4, S.pp.farm / (100 * k))) * vigour;
  const need = P * RATIONS[S.ration].v * (trait(S, 'cook') ? .92 : 1), water = Math.min(1, eff(S, 'well', p.r) * (one(S) ? 16 : 350) / Math.max(1, P));
  const trade = gate && S.m >= (S.upg.radio ? 14 : 20) ? (Math.max(0, S.outside) * .9 + Math.max(0, S.court) * .5) * k * place(S).alive : 0;
  return { p, P, farm, fields, trade, need, water, gate, size, vigour, crowd: P / beds(S) };
}
function trim(S) { // no more crews at work than there are; the growing halls are the last to lose theirs
  if (!one(S)) while (usedCrews(S) > crews(S)) S.jobs[Object.keys(S.jobs).find(k => k !== 'farm' && S.jobs[k]) || 'farm']--;
}
// add up what moved a number, and keep the reasons for the player. L: [words, amount]
function move(S, k, L) {
  const d = sum(L.map(x => x[1])); S.why[k] = { d, L: L.filter(x => Math.abs(x[1]) >= .4).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 4).map(([t, v]) => [t, v > 0 ? 1 : -1]) };
  S[k] = clamp(S[k] + d);
}
function endMonth(S) {
  if (S.phase !== 'survive' || S.event || S.triage) return;
  S.report = []; S.why = {}; S.prev = { pop: pop(S), food: S.food, fuel: S.fuel, med: S.med, parts: S.parts, seedStock: S.seedStock, hope: S.hope, trust: S.trust, health: S.health }; if (one(S)) sync(S); trim(S); if (S.holiday) for (const j in S.jobs) if (j !== 'farm') S.jobs[j] = 0;
  const f = forecast(S), J = S.jobs, K = S.k, lost0 = S.lost.length, P0 = f.P, rep = S.report, deaths0 = S.dead;
  // stores
  S.fuel -= f.p.burn; S.food += f.farm + f.fields + f.trade; if (cust(S, 'offer')) S.food -= 12 * K;
  let short = 0; if (S.food < f.need) { short = 1 - Math.max(0, S.food) / f.need; S.food = 0; } else S.food -= f.need;
  const c = cap(S); if (S.food > c) { if (S.food - c >= 1) rep.push(Math.round(S.food - c).toLocaleString('en') + ' rations spoiled for want of dry storage.'); S.food = c; }
  // surface salvage
  if (J.surface && f.gate) {
    const k = J.surface * f.size, risk = ash(S) / 100, sv = place(S).salv;
    const o1 = one(S) ? .35 : 1; S.parts += k * sv * o1 * rr(S, 1, 6); S.med += k * sv * rr(S, 0, 3) * (one(S) ? .3 : 1); S.food += k * sv * K * rr(S, 5, 40) * (1 - Math.min(1, growth(S)) * .7); S.fuel += k * sv * o1 * rr(S, 0, 7);
    if (one(S)) { for (const p of S.folk.filter(p => p.job === 'surface')) { p.hp = clamp(p.hp - risk * rr(S, 0, 16)); if (rnd(S) < .006 + risk * .05) { rep.push(p.n + ' went out and did not come back.'); lose(S, p, 'dead'); } } }
    const d = one(S) ? 0 : Math.round(k * risk * rr(S, 0, 2.2)); if (d) { kill(S, d, ['eng', 'farm', 'guard', 'gen']); rep.push(d + ' of the surface crew did not come back.'); }
    S.outside = clamp(S.outside + .4 * J.surface, -100, 100);
  }
  // repairs
  let pts = J.repair * 24 * f.size * f.vigour * (one(S) ? .7 + .25 * Math.min(2, skilled(S, 'repair')) : .55 + Math.min(.6, S.pp.eng / (70 * K))) * (1 + .35 * Math.min(1, eff(S, 'shop', f.p.r)));
  S.rooms.forEach(r => { if (r) { r.c = clamp(r.c - place(S).wear); if (r.wet && S.m > 3) r.wet = false; } });
  S.parts += 2.2 * Math.min(1.5, eff(S, 'shop', f.p.r));
  const order = S.rooms.map((r, i) => ({ r, i })).filter(x => x.r).sort((a, b) => (b.i === S.first) - (a.i === S.first) || a.r.c / URGENT(a.r) - b.r.c / URGENT(b.r));
  for (const { r } of order) { if (pts <= 0) break; const want = Math.min(100 - r.c, pts, 45); const paid = Math.min(want, S.parts / .15), free = (want - paid) * .3; S.parts -= paid * .15; r.c = clamp(r.c + paid + free); pts -= want; }
  if (!vault(S)) for (const k of KEPT) S[k] *= k === 'seedStock' ? .985 : .994; // damp
  // health
  const useMed = f.P * (one(S) ? .1 : .02) * Math.min(1, J.care), care = J.care && S.med >= 1 ? Math.min(1, eff(S, 'clinic', f.p.r)) * Math.min(1.25, J.care * (one(S) ? .6 + .6 * Math.min(1, skilled(S, 'care')) : .6 + S.pp.medic / (60 * K))) : 0;
  S.med = Math.max(0, S.med - useMed);
  const rv = RATIONS[S.ration].v, h0 = S.health, md0 = S.hope;
  const air = live(S.rooms[1]);
  move(S, 'health', [['fever', S.m > 14 ? -(place(S).fever || 0) : 0], [S.health < 75 ? 'time to recover' : 'the wear of living underground', (75 - S.health) * .045 - (one(S) ? .1 : .5)], ['short rations', rv < .6 ? -4 : rv < 1 ? -1.1 : 0], ['hunger', -short * 14],
    ['too little clean water', -(1 - f.water) * 7], ['crowding', -Math.max(0, f.crowd - 1) * 5], ['cold and dark, for want of power', -(1 - f.p.r) * 3], ['care for the sick', care * 2.6], ['bad air', air ? 0 : -4]]);
  if (!air) rep.push('The ventilation is dead. The air is going bad.');
  const starved = cust(S, 'kids') ? ['eng', 'farm', 'medic', 'guard', 'off', 'gen'] : cust(S, 'strong') ? ['kids', 'off', 'gen'] : null;
  let birth = 0;
  if (one(S)) { // everyone carries the month in their own way
    const dh = S.health - h0; for (const p of [...S.folk]) {
      p.hp = clamp(p.hp + dh + rr(S, -2.5, 2.5) - (p.a > 66 ? .5 : 0) - (p.t === 'frail' ? .5 : 0) - (p.t === 'stubborn' ? -.3 : 0) - (short && starved && starved.includes(p.a < 12 ? 'kids' : p.r) ? 5 : 0));
      if (rnd(S) < .0006 + (p.hp < 1 ? .3 : 0) + Math.pow(Math.max(0, 42 - p.hp) / 42, 1.5) * .16 + (p.a > 70 ? .004 : 0) + short * .05) lose(S, p, 'dead'); else if (S.m % 12 === 0) p.a++;
    }
    if (S.flags.pregnant && S.m === 3) { if (S.folk.some(p => p.from === 'couple' && p.g === 'f')) { add(S, { a: 0 }); birth = 1; } S.flags.pregnant = 0; }
  } else {
    let die = f.P * (.0007 + Math.max(0, 55 - S.health) / 55 * .028 + short * .09); die = Math.floor(die + rnd(S)); if (die) kill(S, die, short > 0 ? starved : null);
    birth = Math.floor(f.P * .0013 * (S.hope / 50) * (cust(S, 'houses') ? 1.6 : 1) * (S.m > 8 ? 1 : .5) * (S.flags.births ? 1.6 : 1) + rnd(S)); S.pp.kids += birth;
  }
  S.born += birth;
  // knowledge
  const room = Math.min(1, .35 + eff(S, 'school', f.p.r));
  S.learning = clamp(S.learning - .85 + (J.school ? Math.min(1.7, .95 * J.school * room * (.4 + S.archive / 100)) : 0) + (cust(S, 'teach') ? .4 : 0) - (short > 0 ? .5 : 0));
  // mind
  if (one(S) && S.folk.length) S.health = sum(S.folk.map(p => p.hp)) / S.folk.length;
  const rest = S.holiday ? 4 : clamp(crews(S) - usedCrews(S), 0, 4), grief = (S.dead - deaths0) / Math.max(20 * Math.min(1, K * 12), P0) * (cust(S, 'names') ? 60 : 120);
  move(S, 'hope', [[S.hope > 50 ? 'high hopes wear off' : 'people get used to things', (50 - S.hope) * (S.hope > 50 ? .085 : .065) - .9], ['short rations', rv < .6 ? -3.2 : rv < 1 ? -.9 : 0], ['hunger', -short * 9], ['lamps rationed', -(1 - f.p.r) * 5], ['grief', -grief], ['time to rest', rest * .45],
    [one(S) ? 'the kitchen' : 'the great hall', Math.min(1, eff(S, 'hall', f.p.r)) * 1.3], ['people accept this life', S.accept > 60 ? .8 : 0], ['doors sealed too long', S.door === 'shut' && S.m > 12 ? -.6 : 0], ['crowding', -Math.max(0, f.crowd - 1) * 3], ['customs', (cust(S, 'offer') ? .6 : 0) - (cust(S, 'dark') ? .4 : 0)], ['someone sings', trait(S, 'singer') ? .5 : 0], ['someone proud', -trait(S, 'proud') * .15]]);
  const w = one(S) ? Math.min(3, J.watch * 1.6) : J.watch;
  if (one(S)) { const d = S.hope - md0; for (const p of S.folk) p.md = clamp(p.md + d + rr(S, -2.5, 2.5)); if (S.folk.length) S.hope = sum(S.folk.map(p => p.md)) / S.folk.length; }
  if (S.role === 'gov') S.auth = clamp(S.auth + (S.trust - 42) * .03 + Math.max(0, S.ax.rule) * .012 + .5);
  move(S, 'trust', [[S.trust > 50 ? 'trust fades unless it is earned' : 'people give you time', (50 - S.trust) * .025], [S.hope > 50 ? 'people are hopeful' : 'people are losing hope', (S.hope - 50) * .025], [cust(S, 'lots') ? 'short rations, though fairly drawn' : 'short rations', (cust(S, 'lots') ? .5 : 1) * (rv < .6 ? -2 : rv < 1 ? -.5 : 0)], ['hunger', -short * 9],
    ['the watch keeps order', Math.min(3, w) * .35], ['too many on watch', -Math.max(0, w - 3) * (S.ax.rule > 40 ? -.35 : .8)], ['customs', (cust(S, 'ledger') ? .5 : 0) + (cust(S, 'trial') ? .3 : 0) + (cust(S, 'kids') ? .25 : 0) - (cust(S, 'rank') ? .6 : 0) - (cust(S, 'unlisted') ? .4 : 0)], ['cruelty', -S.cruel * .008], ['someone gentle', trait(S, 'gentle') ? .3 : 0], ['someone proud', -trait(S, 'proud') * .25]]);
  S.accept = clamp(S.accept + .75 + (cust(S, 'words') ? .4 : 0) + (S.door !== 'shut' ? .4 : 0));
  // character drifts with how people actually live
  const a = S.ax, dr = (k, v) => a[k] = clamp(a[k] * .992 + v, -100, 100);
  dr('rule', w >= 3 ? 1 : w === 0 ? -.4 : 0); dr('doors', S.door === 'shut' ? -.5 : S.door === 'open' ? .9 : .25);
  dr('faith', (S.hope < 35 ? .7 : 0) + (J.school ? -.3 * J.school : .4) + (cust(S, 'offer') ? .5 : 0)); dr('bond', (rv < 1 ? .4 : 0) + (f.crowd > 1 ? .3 : 0) - (cust(S, 'houses') ? .6 : 0));
  if (cust(S, 'dark') || cust(S, 'strong') || cust(S, 'unlisted')) S.cruel = clamp(S.cruel + .5); else S.cruel = clamp(S.cruel - .3);
  const T = { ret: Math.max(2, 78 - S.accept * 1.15), kee: 8 + Math.max(0, a.rule) * .5 + Math.max(0, 50 - S.trust) * .5 + w * 2.5, lis: 8 + Math.max(0, a.faith) * .7 + Math.max(0, 52 - S.hope) * .6, bui: 8 + S.accept * .35 + S.learning * .18 + J.repair * 1.5 };
  const Tt = sum(Object.values(T)); for (const k in T) S.fac[k] += (T[k] / Tt * 100 - S.fac[k]) * .09; norm(S);
  for (const k of ['food', 'fuel', 'med', 'parts', ...KEPT]) S[k] = Math.max(0, S[k]);
  // what the month was like
  if (short > 0) rep.push('The food ran out. People are starving.');
  if (f.water < .95) rep.push('There is not enough clean water.');
  if (f.p.r < .97) rep.push('Low power forces you to ration the light.');
  if (birth) rep.push(one(S) ? S.folk[S.folk.length - 1].n + ' is born.' : birth === 1 ? 'A child was born.' : birth + ' children were born.');
  const lost = S.dead - deaths0; if (one(S)) { for (const p of S.lost.slice(lost0)) if (!rep.some(r => r.startsWith(p.n))) rep.push(p.n + ' has died.'); } else if (lost) rep.push(lost + (lost === 1 ? ' person died.' : ' people died.'));
  // the ground is not finished
  S.m++; S.quake = null; if (S.draft) S.draft--; if (S.holiday) { S.holiday = 0; Object.assign(S.jobs, JOBS0(S)); } trim(S); boardMonth(S);
  if (rnd(S) < .22 + .62 * Math.exp(-S.m / 10)) {
    const s = Math.pow(rnd(S), 1.7) * (13 + 40 * Math.exp(-S.m / 15)); S.quakes.push({ m: S.m, s }); const mag = (4.4 + s / 13).toFixed(1);
    if (s > 4) { S.quake = s; const hits = shake(S, s); S.hope = clamp(S.hope - s / 12); rep.push('Aftershock, magnitude ' + mag + '.'); if (s > 15) { note(S, 'An aftershock of magnitude ' + mag + ' shakes the shelter.'); incidents(S, hits, 3); } }
  }
  if (one(S)) { sync(S); spread(S); } else S.food = Math.round(S.food); S.pops.push(pop(S));
  // name
  const id = identity(S).name; if (id !== S.idn) { note(S, S.idn === S.home ? 'Nobody says ' + S.home + ' any more. They say ' + id + '.' : S.idn + ' has become ' + id + '.'); S.idn = id; rep.push('People have begun to call this place ' + id + '.'); }
  if (gone(S)) return finish(S, 'lost');
  if (S.m > MONTHS) return finish(S, 'time');
  pickEvent(S);
}
const gone = S => one(S) ? !S.folk.some(p => p.a >= 14) : pop(S) < 25;
const JOBS0 = S => S.jobs0 || S.jobs;
// choose who the event is about, then show it
function begin(S, e) { // an event nobody could answer today waits for another day
  cast(S, e); if (S.event && !e.opts.some(o => canChoose(S, o))) S.event = S.cast = null;
}
function cast(S, e) {
  S.event = e.id; S.cast = null; if (!one(S) || !e.cast) return; const c = {}, use = [me(S).id];
  for (const k of e.cast) { if (k === 'L') { c.A = S.flags.late; use.push(c.A); continue; } const L = S.folk.filter(p => !use.includes(p.id) && (k === 'C' ? p.a >= 3 && p.a < 16 : p.a >= 16) && (!e.fit || e.fit(p, c, S))); if (!L.length) { S.event = null; return; } const p = L[ri(S, 0, L.length - 1)]; c[k] = p.id; use.push(p.id); }
  S.cast = c;
}
function pickEvent(S) {
  if (choked(S)) return bury(S);
  const q = S.queue.findIndex(x => x.m <= S.m); if (q >= 0) { let e = ev(S.queue.splice(q, 1)[0].id); if (e.id === 'o_board' && S.board <= 8) e = ev('o_out'); if ((e.id === 'o_board' || e.id === 'o_out') && S.flags.dissolved) return; if (e.id === 'o_board') offerGoals(S); if (!e.still || e.still(S)) { begin(S, e); if (S.event) return; } }
  const cp = one(S) ? 'h_coup' : 'coup', others = !one(S) || S.folk.filter(p => p.a >= 16).length > 1; if (others && S.trust < 14 && !S.seen[cp]) { begin(S, ev(cp)); if (S.event) return; }
  if (others && S.trust < 3 && S.seen[cp]) return finish(S, 'deposed');
  if (rnd(S) > .78) return;
  const list = EVENTS.filter(e => e.when && e.prep === undefined && fits(S, e) && (!S.seen[e.id] || (e.rep && S.m - S.seen[e.id] >= e.rep)) && e.when(S)); if (!list.length) return;
  const w = e => val(e.w, S) || 1; let x = rnd(S) * sum(list.map(w)); begin(S, list.find(e => (x -= w(e)) < 0) || list[0]);
}
const ev = id => EVENTS.find(e => e.id === id);
const val = (v, S) => typeof v === 'function' ? v(S) : v;
function canChoose(S, o) {
  if (o.need && !o.need(S)) return false;
  const fx = val(o.fx, S) || {}; return STOCK.every(k => !(fx[k] < 0) || o.soft || S[key(k)] >= -fx[k]);
}
function choose(S, n) {
  const e = ev(S.event), o = e.opts[n]; if (!canChoose(S, o)) return null;
  const fx = val(o.fx, S), text = tx(S, val(o.r, S)), title = tx(S, val(e.title, S)); S.event = null; S.seen[e.id] = Math.max(1, S.m); 
  if (o.log) note(S, tx(S, o.log)); const got = apply(S, fx); const more = o.run && o.run(S); if (one(S) && S.folk.length) { sync(S); resum(S); }
  if (S.phase === 'prep' && S.next) { const e2 = ev(S.next); S.next = null; begin(S, e2); }
  if (S.phase === 'survive' && gone(S)) finish(S, 'lost');
  return S.outcome = { title, text: more && more.text ? tx(S, more.text) : text, got };
}

/* ---------- who they are now ---------- */
function identity(S) {
  const a = S.ax, sub = [];
  sub.push(a.rule > 45 ? 'Orders come from the top. People obey.' : a.rule > 10 ? 'The director decides after hearing people out.' : a.rule > -30 ? 'The hall votes on major decisions.' : 'Every decision goes before the hall.');
  sub.push(a.doors > 30 ? 'A stranger is fed before being questioned.' : a.doors > -25 ? 'The watch questions strangers at the gate.' : 'People speak of outsiders as if they were a different species.');
  sub.push(a.faith > 30 ? 'People pray to the mountain that sheltered them.' : a.faith > -20 ? 'Many families keep an altar beside the household accounts.' : 'What is not written down is not believed.');
  sub.push(a.bond > 30 ? 'They share what they own. When someone dies the whole shelter mourns.' : a.bond > -20 ? 'Each family draws what it needs from the common store.' : 'Each household has its own table, its own tools and its own name.');
  let name;
  if (S.cruel > 45 && S.learning < 35) name = 'the Pack';
  else if (S.cruel > 52 && a.rule > 25) name = one(S) ? 'the Gun House' : 'the Garrison';
  else if (S.accept < 28) name = S.home;
  else {
    const N = one(S) ? { rule: ['the Kitchen Table', 'the Watch House'], doors: ['the Locked Hatch', 'the Open Door'], faith: ['the Notebook', 'the Chapel Below'], bond: ['the Neighbours', 'the Family'] } : { rule: ['the Assembly', 'the Command'], doors: ['the Sealed House', 'the Open Gate'], faith: ['the Long School', 'the Shrine under the Mountain'], bond: ['the Houses', 'the Common Table'] };
    // a name is for what sets these people apart, so each axis is measured from where most shelters end up
    const usual = one(S) ? { rule: -14, doors: 8, faith: 0, bond: 42 } : { rule: 44, doors: 22, faith: 14, bond: 26 }, L = [];
    for (const q in N) L.push([N[q][1], a[q] > 10 ? a[q] - usual[q] : -99], [N[q][0], a[q] < 12 ? usual[q] - a[q] : -99]);
    for (const x of L) if (x[0] === S.idn) x[1] += 9; // names stick unless something clearly overtakes them
    name = L.sort((x, y) => y[1] - x[1])[0][0];
  }
  const state = S.cruel > 45 ? 'Some people here owe their lives to others who were left to die.' : S.learning < 30 ? 'Fewer people each year know how to keep the machines running.' : S.accept < 28 ? 'People still expect orders from outside.' : S.trust < 30 ? 'People disagree about who has the right to lead.' : S.hope > 60 ? 'Plans now reach well beyond next winter.' : 'For now, people are managing.';
  if (one(S)) { sub[0] = a.rule > 30 ? 'One person decides and the rest get on with it.' : a.rule > -20 ? 'Things are argued over supper and settled by morning.' : 'Nothing happens until everyone at the table has said yes.'; sub[1] = a.doors > 20 ? 'Anyone who knocks is fed.' : a.doors > -20 ? 'The family checks who\'s outside before lifting the hatch.' : 'The hatch stays shut when strangers knock.'; sub[2] = a.faith > 20 ? 'They say grace together, each in their own way.' : 'Someone writes everything down.'; sub[3] = a.bond > 25 ? 'Children grow up calling everyone family.' : 'Each family still keeps its own shelf.'; }
  return { name, sub, state };
}

const brace = (S, i) => { const r = S.rooms[i]; if (r.brace || S.parts < 15) return false; S.parts -= 15; return r.brace = true; };
function convert(S, i, type) { // refit a room for another use; keeps the walls, loses some condition
  const r = S.rooms[i]; if (ROOMS[r.type].fixed || r.type === type || S.parts < 20 || !live(r)) return false;
  note(S, roomName(S, r.type) + ' refitted as ' + roomName(S, type).toLowerCase() + '.'); S.parts -= 20; r.type = type; r.c = Math.min(r.c, 45); return true;
}
/* ---------- what is put aside for the time after ---------- */
function legacy(S) { // each from 0 to 1, where 1 is enough to start again with
  const P = Math.max(1, pop(S)); return [['food', 'Food', S.food / P / 8, 3], ['seed', 'Seed', S.seedStock / 80, 3], ['learning', 'Knowledge', S.learning / 75, 2], ['archive', 'Books', S.archive / 80, 1], ['tech', 'Machines', S.tech / 60, 2], ['arms', 'Weapons', S.arms / Math.max(3, 60 * S.k), 1]].map(([k, n, v, w]) => ({ k, n, v: clamp(v, 0, 1), w }));
}
const chance = S => { const L = legacy(S); return sum(L.map(x => x.v * x.w)) / sum(L.map(x => x.w)) * (.6 + .4 * S.health / 100); };
/* ---------- leaving ---------- */
// what it costs to go before the sixty months are over: the share who die in the open, and the share of the food that is left
function leaving(S) {
  const left = Math.max(0, MONTHS - S.m), ready = clamp(.2 + S.health / 400 + S.seedStock / 400 + S.pp.farm / (300 * S.k) + S.outside / 300 + S.food / Math.max(1, pop(S)) / 40 + S.court / 400 + S.tech / 1500 + Math.min(1, S.arms / (60 * S.k)) * .04 + (S.settle ? .1 : 0), 0, 1);
  return { left, die: 1 - Math.pow(1 - .035 * (1.15 - ready), left), keep: Math.max(.1, 1 - left / 30) };
}
function emerge(S) { if (S.phase === 'survive' && S.m >= 24 && !S.event && !S.triage) finish(S, S.m >= MONTHS ? 'time' : 'early'); }
function finish(S, how) {
  S.event = null; S.triage = null; S.next = null; S.endM = Math.min(S.m, MONTHS); let lost = 0;
  if (how === 'early') { const L = leaving(S); lost = kill(S, pop(S) * L.die); S.food = Math.round(S.food * L.keep); } // the rest of the hunger years, lived in the open
  if (gone(S)) how = 'lost';
  S.ending = { how, lost }; S.phase = 'end';
  note(S, how === 'lost' ? 'Too few are left to keep the lamps lit.' : how === 'deposed' ? (one(S) ? 'They ask you to go, and hold the hatch open.' : 'The director is led to the gate and put outside.') : pop(S) + ' people walk out of the mountain.');
}
// The hand-over to the civilization game. Bump `version` when a field changes meaning.
function exportSave(S) {
  const id = identity(S), R = Math.round, won = S.phase === 'end' && ['time', 'early'].includes(S.ending.how); if (!won) return null;
  return { format: 'sfb-turning-shelter', version: 2, seed: S.seed, site: { id: S.place, name: place(S).n, land: place(S).land, fate: place(S).fate }, founder: { role: S.role, name: S.home, scale: one(S) ? 'household' : 'settlement' }, emerged: { month: S.endM, date: dateOf({ ...S, m: S.endM }), early: S.ending.how === 'early', counted: dateOf({ ...S, m: MONTHS }) }, // `month` is when they left, `counted` is the date the people and stores below are for
    population: { total: pop(S), engineers: S.pp.eng, farmers: S.pp.farm, medics: S.pp.medic, guards: S.pp.guard, officials: S.pp.off, others: S.pp.gen, children: S.pp.kids, health: R(S.health), died: S.dead, born: S.born, named: S.folk ? S.folk.map(p => ({ name: p.n, age: p.a, trade: p.a < 12 ? 'child' : p.r, trait: p.t })) : undefined },
    stock: { rations: R(S.food), seed: R(S.seedStock), medicine: R(S.med), parts: R(S.parts), fuel: R(S.fuel), books: R(S.archive), machines: R(S.tech), weapons: R(S.arms) }, prospects: { overall: R(chance(S) * 100), ...Object.fromEntries(legacy(S).map(x => [x.n.toLowerCase(), R(x.v * 100)])) }, // out of 100, where 100 is enough to start again
    society: { name: id.name, knowledge: R(S.learning), hope: R(S.hope), trust: R(S.trust), cruelty: R(S.cruel), acceptance: R(S.accept),
      character: Object.fromEntries(Object.entries(S.ax).map(([k, v]) => [k, R(v)])), beliefs: Object.fromEntries(Object.entries(S.fac).map(([k, v]) => [k, R(v)])), customs: S.customs.map(c => ({ id: c.id, since: c.d })) },
    relations: { neighbours: R(S.outside), court: R(S.court) }, home: S.settle || (S.flags.march ? 'march' : null), choices: Object.keys(S.flags).filter(k => S.flags[k] === true).sort(), upgrades: Object.keys(S.upg), shelter: S.rooms.filter(live).map(r => ({ type: r.type, condition: R(r.c) })), chronicle: S.log.map(l => ({ d: l.d, text: tx(S, l.text) })) };
}
let EVENTS = [];
return { lose, newGame, migrate, waveText, invite, special, EXTRA, decree, canDecree, orders, purse, outlook, alerts, DECREES, MOTIONS, roomName, suits, leaving, GOALS, sell, seat, roomLeft, takeGoal, tx, news, label, up, place, role, one, qty, slots, crews, works, sync, assign, me, byId, nameOf, W, finish, build, buy, hire, upgrade, inspect, reinforce, grade, nextSeason, autoPrep, turningStep, resolveTriage, endMonth, emerge, brace, convert, power, choose, canChoose, ev, val, identity, exportSave, forecast, usedCrews, teams, pop, adults, beds, cap, price, live, have, gone, dateOf, ash, temp, growth, lamps, cust, key, isWinter,
  ROOMS, GOODS, CREW, UPG, JOBS, RATIONS, DOORS, FACTIONS, AXES, CUSTOMS, WAVES, MONTHS, STOCK, choked, bury, airDays, limeUp, digHint, digDay, hold, odds, stand, legacy, chance, vault, setEvents: e => EVENTS = e, get EVENTS() { return EVENTS; } };
})();
if (typeof module !== 'undefined') module.exports = SIM;
