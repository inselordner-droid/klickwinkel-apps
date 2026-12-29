/* „Was kann ich mit diesem Objekt machen?“ – passende fertige Verhalten je Objekt, die besten zuerst */
import { Cat } from './models.js';
import { BEH, BEHX } from './behaviors.js';
import { autoBeh } from './editor.js';
import { behErlaubt } from './schutz.js';
/* [Muster auf Name + Suchwörter, Verhalten]; das erste passende Muster gewinnt */
const R = [
  [/klicki/, 'jump talk z_folgt wish quiz quest held'],
  [/pokal|medaille/, 'goal item gem swgoal spin quest'],
  [/hai\b|shark/, 'z_hai z_schwimmt tier eintier'], [/krake|tintenfisch/, 'z_krake z_schwimmt tier'], [/fisch|delfin|wal\b|qualle|rochen/, 'z_schwimmt z_schatzfisch tier t_fisch eintier z_folgt'],
  [/drache/, 'tier eintier z_fliegt chase wegf talk'], [/möwe|moewe/, 'z_moewe z_fliegt z_scheu tier'], [/adler/, 'z_fliegt z_adler tier z_scheu'], [/rabe|papagei/, 't_papagei z_rabe z_fliegt tier z_scheu'], [/vogel|taube|ente|eule|fledermaus|biene|schmetterling/, 'z_fliegt z_scheu t_freund tier z_folgt wegf'],
  [/pferd|esel|kamel|einhorn/, 'einreit z_laeuft tier z_folgt eintier wish'], [/hase|kaninchen/, 't_hase z_rennweg z_folgt tier z_laeuft'], [/frosch/, 't_frosch tier z_rennweg talk'], [/dino|t-rex|saurier/, 'tier einreit chase z_laeuft patrol'],
  [/geist|gespenst/, 't_geist chase flyer talk'], [/kürbis|kuerbis/, 't_kuerbis item break talk'], [/skelett|zombie|monster|schleim/, 'patrol chase talk jump quiz'],
  [/flugzeug|doppeldecker/, 'plane einflug wegf wegr'], [/hubschrauber|heli/, 'heli einheli wegf wegr'], [/rakete/, 't_rakete space einraum lift'], [/raumschiff|ufo|raumj/, 'space einraum wegf t_beam wegr'], [/schiff|boot|floß|kanu|yacht/, 'ship einschiff t_boot wegr wegp'],
  [/lok|waggon|zug\b|eisenbahn/, 't_zug wegr einst t_gueterzug wego'], [/bus\b/, 't_bus einauto car wegr'], [/polizei/, 'einauto car t_polizei wegr'], [/auto|wagen|truck|laster|traktor|buggy|kart|pickup|motorrad|fahrzeug/, 'einauto car wegr racer t_auto'],
  [/ampel/, 't_ampel t_startampel switch'], [/leuchtturm/, 't_leucht talk goal'], [/laterne|lampe|fackel|kerze/, 't_lampe spin switch wtrag'], [/radio|lautsprecher/, 't_radio rec wtrag'], [/uhr|wecker/, 't_wecker t_runde spin'], [/schranke/, 't_schranke gate move'],
  [/zahlenschloss|tresor|safe/, 'lock item lockdoor'], [/tür|tuer|tor\b|portal|gatter/, 'door gate lockdoor leverdoor tele level'], [/truhe|schatz|kiste|box|paket/, 't_truhe holz crate wtrag item t_schublade break'], [/hebel/, 'lever switch gate'], [/schalter|knopf|taste/, 'switch druck t_notaus'],
  [/schlüssel|schluessel/, 'key item wtrag'], [/münze|muenze|coin|geld/, 'coin gem spin item'], [/herz/, 'heart gem spin'], [/stern|edelstein|diamant|kristall|juwel/, 'gem coin item spin'],
  [/apfel|birne|banane|orange|obst|frucht|erdbeere/, 't_obst item coin t_apfel wtrag'], [/kuchen|torte|eis\b|keks|bonbon|donut/, 't_kuchen t_bonbon item coin wtrag'], [/topf|pfanne|herd/, 't_topf t_herd t_gericht wtrag'], [/burger|pizza|teller|suppe|brot|essen/, 't_gericht item coin wtrag wish'],
  [/ballon/, 'ballon ring wtrag spin'], [/ball\b|kugel|murmel/, 'ball kugel t_punktetor wtrag spin'], [/würfel|wuerfel/, 't_wuerfel holz eis wtrag'], [/katapult/, 't_katapult schanze'], [/brunnen/, 't_brunnen talk heart'], [/lagerfeuer|feuerstelle/, 't_rast spikes heart'],
  [/kran/, 't_kran spin wtrag'], [/windrad|windmühle|mühle|muehle|propeller|zahnrad|rad\b/, 'spin wind kreuz t_zahnrad'], [/busch|strauch|beere/, 't_beeren wind break heart'], [/baum|tanne|palme|kiefer|birke/, 't_apfel fall break talk wish'], [/blume|tulpe|rose|pflanze/, 't_blume item coin t_blumenspur'], [/pilz/, 'tramp item coin heart'],
  [/fels|stein|brocken/, 't_fels kugel t_steine crate fall'], [/stachel|säge|saege|falle/, 'spikes t_presse move spin'], [/fahne|flagge|wimpel/, 'check goal t_flagge swstart'], [/schild|tafel/, 'talk quiz check'], [/trampolin/, 'tramp schanze lift'], [/rampe|schanze/, 'schanze turbo move'], [/brücke|bruecke|steg/, 'fall move lift holz'],
  [/roboter/, 't_roboter jump z_folgt patrol talk'], [/pirat/, 'jump talk quest t_kapitaen'], [/ritter/, 'held t_ritter jump talk quest']
].map(([r, l]) => [r, l.split(' ')]);
const K = { figuren: 'jump talk held quest z_folgt wish quiz', tiere: 'z_folgt tier z_laeuft einreit eintier z_rennweg talk', fahrzeuge: 'einauto car wegr einst wegp', plattformen: 'move lift fall tramp weghin spin', gebaeude: 't_klingel t_empfang goal base talk level', natur: 'wish talk break spin t_blumenspur', essen: 'item coin t_gericht wtrag spin', gegenstaende: 'wtrag item crate break coin spin', moebel: 'crate t_schublade break wtrag talk', waffen: 'waffe wheld item spin', weltraum: 'space spin t_satellit wegf item talk', grusel: 't_geist t_knarrtuer talk patrol break', formen: 'move spin lift ball holz druck', bauteile: 'move lift break fall crate', burg: 'gate break base move spin', stadt: 'talk spin crate t_lampe break', strasse: 'turbo lap cp schanze move', effekte: 'spin move heart', eigene: 'jump einst wegr move wtrag spin', system: 'goal check tele level' };
const klein = s => ' ' + String(s || '').toLowerCase() + ' ';
export function ideen(o) {
  const it = Cat.by[o.m] || {}, n = klein(it.n) + klein(o.name), t = klein(it.t), L = [], dazu = l => { for (const k of l) if (BEHX[k] && !L.includes(k) && behErlaubt(BEHX[k])) L.push(k); };
  const a = autoBeh(o.m); if (a) dazu([a]); const passt = r => (R.find(x => r(x[0])) || [0, []])[1]; dazu(passt(r => r.test(n))); if (!L.length || L.length < 3) dazu(Array.isArray(o.teile) ? K.eigene.split(' ') : passt(r => r.test(t)));
  dazu((K[it.k] || (Array.isArray(o.teile) ? K.eigene : K.gegenstaende)).split(' ')); if (it.th) dazu(BEH.filter(b => b.th && b.th.includes(it.th)).map(b => b.id)); return L.map(k => BEHX[k]);
}
