// The Turning: Shelter. Which picture stands beside which moment. The files are pictures/<name>.webp; if one is missing the game shows the shelter instead.
// Code: MIT, see LICENSE. The pictures: © 2026 Jan Dvorak, all rights reserved, see COPYRIGHT.md.
const PICTURES = (() => {
const EVENTS = { // picture: the events that use it
  gate: 'doors1 op_last', bus: 'doors2', hall: 'rollcall coup o_dissolve law last_winter', desk: 'p_nagase salary papers list clerk o_claim',
  office: 'op_founder op_refund op_audit p_toyo o_shares p_leak', convoy: 'p_last p_grain', radio: 'radio silence emperor committee', door: 'breakout sakai knock',
  children: 'orphans words2 sky why births', school: 'school p_library', dorm: 'crowdbeds despair cough o_lock', clinic: 'fever strong2 keepers old',
  grain: 'mould seedcorn thief towns2', bowls: 'strong o_receipt', turbine: 'bearing forget dam1', filters: 'ashlung', crack: 'crack spring mio demand diggers2',
  cold: 'cold badge', altars: 'sect seat p_shrine', breach: 'breach', buried: 'buried', hatchwater: 'h_breach', dig1: 'h_buried', vault: 'vaultkey strip', lathe: 'p_tech h_tech', guards: 'p_guard p_arms armoury curfew g_uniform', council: 'council name op_vote o_board o_out schism g_term o_last',
  envelope: 'g_envelope', feast: 'wedding song', leave: 'gone loads', cell: 'dark2', drains: 'unl2 o_staff p_strike', smoke: 'valley mirror', trade: 'trade h_trade',
  raid: 'raid', field: 'field black', stars: 'fallingstars h_stars', envoys: 'carpenters court1', towns: 'towns compact compact1', road: 'towns1', judge: 'g_case',
  lamps: 'lampsgo', graves: 'graves', scouts: 'scouts scouts1', damlight: 'dam', cinema: 'house2', president: 'potus potus1', greysnow: 'grey', sunmen: 'sunmen',
  tents: 'stones committee1', march: 'march', ice: 'baikal', village: 'p_village',
  // households
  home: 'hp_tell hp_kid', dig: 'hp_neigh hp_dog', work: 'hp_work', shop: 'hp_shop', drive: 'hp_drive', lane: 'h_doors1', bend: 'h_doors2 h_back',
  lampcircle: 'h_roll h_dark h_low', table: 'h_vote h_hungry h_grace h_coup h_shelf h_wash', ladder: 'h_school h_smoke', vent: 'h_vent', bunks: 'h_fever h_ill h_tooth',
  curtain: 'h_couple h_baby', hoard: 'h_hoard', rifle: 'h_gun', men: 'h_men', dog: 'h_dogday h_dogeat', cake: 'h_birthday', bench: 'h_learn', leaf: 'h_field',
  notebook: 'h_book h_ask', rider: 'h_letter h_join', sign: 'h_name h_sign h_law', marks: 'h_marks', roof: 'h_leave h_scout1', walk: 'h_away h_scout', cart: 'h_cart',
  onebed: 'h_stays', mound: 'h_grave',
};
const of = {}; for (const k in EVENTS) for (const id of EVENTS[k].split(' ')) of[id] = 'ev_' + k;
const wave = (S, w) => 'turn_' + ['sun', 'ground', SIM.place(S).water ? 'water' : 'wind'][w];
const end = S => SIM.exportSave(S) ? 'after_' + S.place : S.ending.how === 'lost' ? 'end_lost' : 'end_out';
const src = k => 'pictures/' + k + '.webp';
return { of, wave, end, src };
})();
if (typeof module !== 'undefined') module.exports = PICTURES;
