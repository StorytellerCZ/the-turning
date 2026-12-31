// node test.js [games]  Checks single rules, tries every option of every event, then plays whole games for every place and player with several kinds of leader.
const assert = require('assert'); global.WORLD = require('./world.js'); global.SIM = require('./sim.js'); require('./events.js'); require('./events2.js');
const X = SIM, N = +process.argv[2] || 12, PL = Object.keys(WORLD.PLACES), RO = Object.keys(WORLD.ROLES);
const bots = {
  sensible(S) {
    const f = X.forecast(S), nf = X.have(S, 'farm').filter(X.live).length, months = S.food / Math.max(.1, f.need - f.farm - f.fields - f.trade), out = X.live(S.rooms[0]) && X.ash(S) < 38;
    S.door = out ? 'party' : 'shut';
    if (X.one(S)) {
      const w = S.folk.filter(X.works), fit = { farm: 'farm', repair: 'eng', care: 'medic', surface: 'farm', watch: 'guard', school: 'off' }; for (const p of S.folk) p.job = null;
      const bad = S.rooms.filter(r => r && r.c < 70).length, need = [...Array(nf).fill('farm'), 'repair', ...(bad > 3 ? ['repair'] : []), ...(S.health < 72 && S.med > 1 ? ['care'] : []), ...(out && S.m > 16 ? ['surface', 'surface', 'surface'] : out ? ['surface'] : []), 'school'];
      for (const j of need) { const L = w.filter(p => !p.job); if (L.length <= 1) break; (L.find(p => p.r === fit[j]) || L[0]).job = j; } X.sync(S);
    } else {
      const c = X.crews(S), J = { repair: S.m < 8 ? 4 : 2, farm: nf >= 3 ? 3 : nf, care: 1, watch: 1, school: 1, surface: 0 };
      if (S.m > 20) J.surface = out ? Math.max(0, Math.min(4, c - 1 - J.repair - J.farm - 3)) : 0; else if (out) J.surface = 1; S.jobs = J;
      if (S.role === 'gov' && S.hope < 40) X.decree(S, 'holiday');
    }
    S.ration = f.need <= f.farm + f.fields + f.trade || months > 24 || months > 62 - S.m ? 'full' : months > 7 ? 'less' : 'half';
  },
  idle(S) { if (X.one(S)) { S.folk.forEach(p => p.job = null); X.sync(S); } else S.jobs = { repair: 0, farm: 0, care: 0, watch: 0, school: 0, surface: 0 }; },
};
const dig = S => { const b = S.bury, L = X.ev(S.event).opts, i = !b.lime && b.air < 60 && X.canChoose(S, L[3]) ? 3 : b.shaft / 1.4 * .8 < b.gate / 1.6 ? 2 : 1; return i; }; // the way that costs the least air
let R = 1; const rand = () => (R = (R * 16807) % 2147483647) / 2147483647;
const forced = {}, pick = { random: o => o[Math.floor(rand() * o.length)], first: o => o[0], last: o => o[o.length - 1] }, seen = {};
function check(S) {
  for (const k of ['food', 'fuel', 'med', 'parts', 'seedStock', 'archive', 'tech', 'arms', 'hope', 'trust', 'health', 'learning', 'auth', 'board']) assert(Number.isFinite(S[k]) && S[k] >= 0, k + ' is ' + S[k]);
  for (const k in S.pp) assert(Number.isInteger(S.pp[k]) && S.pp[k] >= 0, k + ' ' + S.pp[k]);
  if (S.folk) { assert.equal(S.folk.length, X.pop(S)); assert.equal(new Set(S.folk.map(p => p.id)).size, S.folk.length); assert.equal(new Set(S.folk.map(p => p.n)).size, S.folk.length, 'two people with one name'); for (const p of S.folk) assert(p.n && p.hp >= 0 && p.hp <= 100 && p.md >= 0, JSON.stringify(p)); }
}
const clean = t => { assert(typeof t === 'string' && !/\{\w+\}|undefined|NaN/.test(t), t); return t; };
function guide(S) { // the advice on the page: readable, and its button leads somewhere
  for (const [t, go] of S.phase === 'prep' ? X.outlook(S).map(x => [x[1], x[3]]) : X.alerts(S).map(x => [x.t, x.go])) {
    clean(t); const [k, v] = go.split(':'); assert(k === 'tab' ? ['now', 'build', 'goods', 'people', 'crews', 'after'].includes(v) : k === 'at' ? ['door', 'ration', 'board'].includes(v) : k === 'want' ? X.ROOMS[v] : k === 'room' && S.rooms[+v], t + ' leads to ' + go); }
}
function play(seed, bot, ch, o) {
  let S = X.newGame(seed, { warn: 6, ...o }); const st = {};
  for (let n = 0; S.phase !== 'end'; n++) {
    assert(n < 900, 'game does not end'); if (n % 7 === 0) S = JSON.parse(JSON.stringify(S)); check(S); // state must survive a save
    if (S.phase === 'turning' && !st.p0) st.p0 = X.pop(S); if (S.phase === 'survive' && !st.p1) { st.p1 = X.pop(S); st.f1 = S.food; }
    if (S.m === 30 && !st.p30) st.p30 = X.pop(S);
    if (S.triage) { let t = X.teams(S); for (const x of [...S.triage.list].sort((a, b) => b.risk - a.risk)) { const k = bot === 'idle' ? 0 : Math.min(t, x.need); x.team = k; t -= k; } X.resolveTriage(S).forEach(clean); continue; }
    if (S.event) { const E = X.ev(S.event); assert(E, 'missing event ' + S.event); clean(X.tx(S, X.val(E.title, S))); clean(X.tx(S, X.val(E.text, S))); const L = E.opts.map((_, i) => i).filter(i => X.canChoose(S, E.opts[i])); assert(L.length, 'no option in ' + E.id); clean(X.choose(S, pick[ch](L)).text); seen[E.id] = 1; continue; }
    if (S.phase === 'turning') X.turningStep(S); else { bots[bot](S); X.endMonth(S); S.report.forEach(clean); }
    if (S.phase === 'prep' || S.phase === 'survive') guide(S);
  }
  S.log.forEach(l => clean(l.text)); return { S, st };
}
function at(m, o) { const S = X.newGame(3, { warn: 6, ...o }); Object.assign(S, { phase: 'survive', m, event: null, triage: null, queue: [], outcome: null }); return S; } // a shelter in month m with nothing pending
function rules() {
  let S = at(12, { role: 'org', place: 'lipno' }); // a board that is refused loses patience, and can put you out
  S.board = 5; S.trust = 20; S.queue = [{ id: 'o_board', m: 12 }]; X.endMonth(S); if (S.triage) { S.triage.list.forEach(x => x.team = 1); X.resolveTriage(S); } assert.equal(S.event, 'o_out'); X.choose(S, 0); assert.equal(S.ending.how, 'deposed');
  S = at(4, { role: 'one', place: 'lipno' }); S.folk = [S.folk[0]]; X.sync(S); // nobody lives without air, water and food
  for (let n = 0; S.phase !== 'end'; n++) { assert(n < 40, 'the last survivor cannot die'); S.food = 0; S.rooms.forEach(r => { if (r) r.c = 0; }); S.event = S.triage = null; X.endMonth(S); } assert.equal(S.ending.how, 'lost');
  S = at(5, { role: 'one', place: 'lipno' }); const eng = S.folk.find(p => p.r === 'eng' && p.a > 15), far = S.folk.find(p => p.r === 'farm'), grow = (a, b) => { S.folk.forEach(p => p.job = null); a.job = 'farm'; b.job = 'repair'; X.sync(S); return X.forecast(S).farm; }; eng.t = far.t = 'proud';
  assert(grow(far, eng) > grow(eng, far) * 1.05, 'the right person makes no difference');
  for (const role of ['gov', 'one']) { // the sea and a broken gate: a blown tunnel keeps the water out but leaves days of air, and digging brings people out
    const turn = o => { const S = X.newGame(8, { warn: 6, role, place: 'lipno' }); S.event = S.triage = null; Object.assign(S, { phase: 'turning', step: 2, seen: { doors2: 1, h_doors2: 1 }, flags: {} }); S.rooms[0].c = 10; X.turningStep(S); assert(/breach/.test(S.event)); X.choose(S, o); return S; };
    let S = turn(0), n = X.pop(S); X.turningStep(S); assert.equal(X.pop(S), n, 'water behind a blown tunnel'); S.triage = null; S.clog = true; X.turningStep(S); assert(/buried/.test(S.event)); assert(X.choked(S));
    for (let k = 0; /buried/.test(S.event || ''); k++) { assert(k < 12); X.choose(S, dig(S)); } assert(S.phase === 'end' || !X.choked(S));
    S = turn(3); n = X.pop(S); X.turningStep(S); assert(X.pop(S) < n * .8 && S.rooms.some(r => r && r.wet), 'the sea came in and nobody drowned');
    S = turn(0); X.turningStep(S); S.triage = null; S.clog = true; X.turningStep(S); S.bury.air = 5; S.bury.gate = 9; X.choose(S, 1); assert.equal(S.ending.by, 'air'); }
  { const a = X.newGame(4, { warn: 6 }), b = X.newGame(4, { warn: 6 }), left = (S, type) => { S.rooms[18] = null; S.rooms[19] = { type, q: .9, c: 100, on: true }; Object.assign(S, { phase: 'turning', step: 1, event: null, seen: { doors2: 1 }, seedStock: 100, tech: 100 }); X.turningStep(S); return S.seedStock + S.tech; }; assert(left(a, 'vault') > left(b, 'hall') + 10, 'a vault protects nothing'); }
  S = X.newGame(8, { warn: 6, place: 'lipno' }); Object.assign(S, { phase: 'turning', step: 3, clog: true, event: null }); S.rooms[0].c = 0; for (const k in S.pp) S.pp[k] = 0; X.turningStep(S); assert.equal(S.ending.how, 'lost'); // nobody left to dig
  S = at(9, { role: 'gov' }); for (const k in S.pp) S.pp[k] = 0; S.triage = { list: [] }; S.event = 'buried'; X.resolveTriage(S); assert.equal(S.ending.how, 'lost'); assert(!S.event); // or after a rescue
  S = at(55, { role: 'gov', place: 'lipno' }); X.emerge(S); assert.equal(S.ending.how, 'early'); S = at(60, { role: 'gov', place: 'lipno' }); X.emerge(S); assert.equal(S.ending.how, 'time');
  S = at(9, { role: 'gov' }); S.draft = 1; S.jobs = { repair: 0, farm: 12, care: 0, watch: 0, school: 0, surface: 0 }; X.endMonth(S); assert(X.usedCrews(S) <= X.crews(S)); check(S); assert.equal(Object.keys(S.jobs).length, 6);
  S = X.newGame(3, { warn: 0, role: 'gov' }); S.t = 5; S.event = S.next = null; S.auth = 90; assert(X.decree(S, 'grain')); X.nextSeason(S); S.phase = 'survive'; S.m = 1; assert(X.canDecree(S, 'holiday'), 'a decree before the Turning blocks one after it');
  S = at(60, { role: 'one', place: 'alps' }); S.m = 61; X.finish(S, 'time'); const e = X.exportSave(S); // what the next game will read
  for (const k of ['format', 'version', 'site', 'founder', 'emerged', 'population', 'stock', 'society', 'relations', 'home', 'choices', 'upgrades', 'shelter', 'chronicle']) assert(k in e, k); assert.equal(e.version, 2); assert(!e.chronicle.some(l => /\{\w+\}/.test(l.text)));
}
if (require.main === module) {
  assert.equal(JSON.stringify(play(7, 'sensible', 'first').S), JSON.stringify(play(7, 'sensible', 'first').S)); // same seed, same game
  // every option of every event that can happen to a player can be applied, in every place
  for (const role of RO) for (const pl of PL) for (const E of X.EVENTS) {
    const who = E.who || 'go'; if (!who.includes(role === 'one' ? '1' : role[0]) || (E.at && !E.at.split(' ').includes(pl))) continue;
    E.opts.forEach((o, i) => { const S = X.newGame(5, { warn: 6, role, place: pl }); S.phase = E.prep === undefined ? 'survive' : 'prep'; S.m = 20; S.funds = 99; S.outside = 5; S.offer = ['food', 'rooms']; S.bury = { air: 50, day: 4, lime: false, gate: 5, shaft: 4 }; if (S.folk) S.flags.late = S.folk[2].id; S.event = E.id; if (E.cast) for (const k of E.cast) S.cast = { ...S.cast, [k === 'L' ? 'A' : k]: S.folk[{ A: 1, B: 3, C: 2, L: 1 }[k]].id }; clean(X.tx(S, X.val(E.text, S))); if (o.hint) clean(X.tx(S, X.val(o.hint, S))); if (X.canChoose(S, o)) { const r = X.choose(S, i); clean(r.text); r.got.forEach(clean); check(S); forced[E.id] = 1; } });
  }
  rules();
  const avg = a => Math.round(a.reduce((x, y) => x + y, 0) / a.length * 10) / 10, pad = (s, n) => String(s).padEnd(n);
  for (const [bot, ch] of [['sensible', 'random'], ['idle', 'random']]) for (const role of RO) for (const pl of PL) {
    const G = [], how = {}, names = {}; for (let i = 0; i < N; i++) G.push(play(i * 101 + 3, bot, ch, { role, place: pl }));
    for (const { S } of G) { how[S.ending.how] = (how[S.ending.how] || 0) + 1; const e = X.exportSave(S); if (e) { names[e.society.name] = (names[e.society.name] || 0) + 1; assert.equal(e.population.total, X.pop(S)); } }
    const g = f => avg(G.map(f));
    console.log(pad(bot, 9), pad(role, 4), pad(pl, 7), pad(JSON.stringify(how).replace(/"/g, ''), 34), 'doors', pad(g(x => x.st.p0), 6), 'm1', pad(g(x => x.st.p1), 6), 'm30', pad(g(x => x.st.p30 || 0), 6), 'end', pad(g(x => X.pop(x.S)), 6), ['food', 'fuel', 'med', 'parts', 'hope', 'trust', 'health', 'learning', 'outside'].map(k => k[0] + k[1] + ' ' + Math.round(g(x => x.S[k]))).join(' '), role === 'org' ? 'bd ' + g(x => x.S.board) : role === 'gov' ? 'au ' + g(x => x.S.auth) : 'talk ' + g(x => x.S.talk), process.env.NAMES ? JSON.stringify(names) : '');
  }
  const miss = o => X.EVENTS.map(e => e.id).filter(i => !o[i]); assert(!miss(forced).length, 'never tried: ' + miss(forced)); const un = miss(seen).filter(i => X.ev(i).prep === undefined);
  console.log(X.EVENTS.length, 'events, every option tried. Not met in these games:', un.join(', ') || 'none'); if (N >= 40) assert(un.length < 4); console.log('ok');
}
module.exports = { play, bots, PL, dig };
