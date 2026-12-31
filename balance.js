// node balance.js [gov|org|one|all] [games]
// Plays whole games from the first planning season with a careful and a careless builder.
// Careful play should mostly reach the end, careless building mostly should not, and for every kind of player each difficulty label should be clearly harder than the one before.
const { bots, PL, dig } = require('./test.js'), X = SIM, assert = require('assert'); // test.js loads the game
const role = process.argv[2] || 'all', games = +process.argv[3] || 300, STEP = { Fair: .01, Hard: .1, 'Very hard': .1 }; // the smallest step down to a label, as a share of the people inside when the doors closed
const LABELS = ['Gentle', 'Fair', 'Hard', 'Very hard'], sum = a => a.reduce((x, y) => x + y, 0), mean = a => (a = a.filter(isFinite), sum(a) / a.length);
const BIG = ['farm', 'turbine', 'clinic', 'dorm', 'farm', 'stores', 'shop', 'dorm', 'farm', 'school', 'vault', 'hall', 'well', 'turbine', 'dorm', 'stores'];
const PLAN = { gov: BIG, org: BIG, one: ['farm', 'turbine', 'farm', 'stores', 'dorm', 'clinic', 'vault', 'shop', 'farm', 'hall'] };
const SLOPPY = ['farm', 'stores', 'dorm', 'hall', 'turbine', 'farm', 'school', 'shop'];

function buildCarefully(S) {
  if (S.t === 1) { X.upgrade(S, 'shield'); if (X.place(S).water) X.upgrade(S, 'drain'); }
  for (const by of Object.keys(X.role(S).builders).filter(b => b !== 'toyo' && b !== 'firm')) while (X.slots(S, by) > 0) {
    const need = PLAN[S.role].slice(); for (const r of S.rooms) if (r && r.by && need.includes(r.type)) need.splice(need.indexOf(r.type), 1);
    const i = S.rooms.findIndex(r => !r); if (i < 0 || !need.length || !X.build(S, i, need[0], by)) break;
  }
  S.rooms.forEach((r, i) => { if (r && !r.known && S.funds > 8) X.inspect(S, i); if (r && r.known && r.q < .7 && S.funds > 8) X.reinforce(S, i); });
}
function buildCarelessly(S) {
  for (let n = 0; n < 4; n++) { const i = S.rooms.findIndex(r => !r); if (i < 0) break; for (const by of Object.keys(X.role(S).builders).reverse()) if (X.build(S, i, SLOPPY[S.rooms.filter(Boolean).length % 8], by)) break; }
}
function prepare(S, kind) {
  (kind === 'careful' ? buildCarefully : buildCarelessly)(S);
  if (S.role === 'org') while (X.roomLeft(S) >= 20 && S.sold < 140 && X.sell(S) !== false);
  if (S.role === 'one') for (const c of WORLD.CAND) X.invite(S, c.id);
  if (S.role === 'gov') X.decree(S, S.t % 2 ? 'grain' : 'audit');
  if (S.t >= 2) for (let n = 0; n < 40; n++) {
    const hungry = S.food < X.pop(S) * (S.role === 'one' ? 14 : 12) && S.food < X.cap(S) * .95, g = hungry ? 'food' : ['med', 'fuel', 'parts', 'seed', 'tech'][n % 5];
    if (S.funds < X.price(S, 6) || !X.buy(S, g)) break;
  }
  if (S.role !== 'one' && S.t >= 1) for (const k of ['eng', 'farm', 'medic']) if (X.pop(S) + S.sold + 20 <= X.beds(S)) X.hire(S, k);
}
function game(seed, role, place, kind) {
  const S = X.newGame(seed, { warn: 0, role, place }), g = {};
  for (let n = 0; S.phase !== 'end' && n < 900; n++) {
    if (S.phase === 'turning' && !g.doors) g.doors = X.pop(S);
    if (S.phase === 'survive' && g.dead === undefined) { const R = S.rooms.filter(Boolean); g.dead = S.dead; g.rooms = mean(R.map(r => r.c)); }
    if (S.triage) { let t = X.teams(S); for (const x of [...S.triage.list].sort((a, b) => b.risk - a.risk)) t -= x.team = Math.min(t, x.need); X.resolveTriage(S); }
    else if (S.event) { const L = /buried/.test(S.event) && kind === 'careful' ? [dig(S)] : X.ev(S.event).opts.map((o, i) => i).filter(i => X.canChoose(S, X.ev(S.event).opts[i])); X.choose(S, L[(seed + n * 7) % L.length]); S.outcome = null; }
    else if (S.phase === 'prep') { prepare(S, kind); X.nextSeason(S); }
    else if (S.phase === 'turning') X.turningStep(S);
    else { bots.sensible(S); const c = S.rooms.findIndex(r => r && r.type === 'control'); if (kind === 'careful' && S.rooms[c].c < 45) S.first = c; X.endMonth(S); }
  }
  return { ...g, end: X.pop(S), made: S.ending.how === 'time' };
}

const pct = x => Math.round(x * 100) + '%';
for (const r of role === 'all' ? Object.keys(PLAN) : [role]) {
  const left = {}, won = {}, sloppy = [];
  for (const kind of ['careful', 'careless']) for (const pl of PL) {
    const G = Array.from({ length: games }, (_, i) => game((i + 1) * 31, r, pl, kind)), a = k => mean(G.map(g => g[k])).toFixed(1), h = WORLD.PLACES[pl].hard, made = sum(G.map(g => g.made)) / games;
    if (kind === 'careful') { (left[h] ??= []).push(a('end') / a('doors')); (won[h] ??= []).push(made); } else sloppy.push(made);
    console.log(r, kind.padEnd(9), h.padEnd(10), pl.padEnd(7), 'doors', a('doors'), 'lost in the Turning', a('dead'), 'end', a('end'), 'rooms at month 1', a('rooms') + '%', 'made it', pct(made));
  }
  const by = LABELS.map(h => mean(left[h]));
  console.log(`${r}, careful play. People left after five years, and games that got there:`, LABELS.map((h, i) => `${h} ${pct(by[i])}, ${pct(mean(won[h]))}`).join('; ') + `. Careless: ${pct(mean(sloppy))}`);
  LABELS.forEach((h, i) => assert(!i || by[i] < by[i - 1] - STEP[h], `${r}: ${h} is not clearly harder than ${LABELS[i - 1]}`));
  assert(Math.min(...left.Fair) > Math.max(...left.Hard), `${r}: a Hard place is easier than a Fair one`); assert(mean(sloppy) < mean(Object.values(won).flat()) - .2, `${r}: careless building should cost more`);
}
