// Gegner, Figuren, Gruselwesen und Tower-Defense-Gebäude (prozedural, low-poly)
import { D,K,bx,cy,bl,hs,to,rb,lt,ex,pf,at,mir,rad,part,sh,PI } from './proc-core.js';
const W = 0xffffff,B = 0x16161e,Z = { v: 0 };
const eye = (x,y,z,r,c = B) => mir(() => { bl(r,r * 1.1,r,x,y,z,W,Z); bl(r * .55,r * .65,r * .4,x,y,z + r * .7,c,Z); });
const slime = c => { hs(.7,.65,.7,0,0,0,c,{ sg: 10,rg: 4,j: .05,k: 1,c2: sh(c,1.25) }); bl(.14,.08,.1,-.28,.62,.3,W,{ v: 0,r: [0,0,.6] });
  eye(.22,.38,.55,.17); bl(.15,.05,.05,0,.17,.66,B,Z); bl(.1,.07,.1,.62,.06,.35,c,{ j: .02 }); bl(.08,.05,.08,-.5,.04,.6,c); };
D('schleim-gruen','Grüner Schleim','figuren','schleim slime gegner monster grün',() => slime(0x6fdc3c),{ g: .2 });
D('schleim-rot','Roter Schleim','figuren','schleim slime gegner monster rot',() => slime(0xff5a4a),{ g: .2 });
D('schleim-lila','Lila Schleim','figuren','schleim slime gegner monster lila',() => slime(0xb06aff),{ g: .2 });
D('schleim-blau','Blauer Schleim','figuren','schleim slime gegner monster blau',() => slime(0x4aa8ff),{ g: .2 });
D('roboter','Roboter','figuren','roboter robot gegner maschine',() => {
  mir(() => { bx(.26,.5,.3,.22,0,0,K.metal2); bx(.34,.12,.46,.22,0,.05,K.dark); bl(.1,.1,.1,.5,1.05,0,K.metal2); cy(.1,.55,.56,.5,0,K.metal,{ t: .85 }); bl(.11,.11,.11,.56,.48,0,K.dark); });
  bx(.8,.7,.5,0,.5,0,K.metal,{ t: .9 }); bl(.14,.14,.06,0,.95,.27,K.red,Z); bx(.45,.1,.05,0,.6,.26,K.orange);
  cy(.1,.12,0,1.2,0,K.metal2); bx(.62,.45,.5,0,1.3,0,K.metal); bx(.5,.2,.1,0,1.45,.25,B);
  mir(() => { bl(.08,.08,.06,.12,1.55,.29,K.cyan,Z); bx(.12,.2,.12,.36,1.4,0,K.metal2); });
  cy(.03,.3,0,1.75,0,K.metal2); bl(.08,.08,.08,0,2.08,0,K.yellow,Z); },{ g: .2 });
D('alien','Alien','figuren','alien außerirdischer ufo gegner grün',() => {
  const g = 0x7ad65a; bl(.3,.38,.25,0,.72,0,g,{ c2: sh(g,.8) });
  mir(() => { cy(.08,.5,.13,0,0,g); bx(.2,.08,.3,.13,0,.05,sh(g,.8)); cy(.05,.55,.3,.85,0,g,{ r: [0,0,-2.4] }); for (let i = -1; i < 2; i++) bl(.03,.06,.03,.66,.4 + .02 * Math.abs(i),i * .06,g);
    cy(.02,.4,.2,1.55,0,g,{ r: [0,0,-.4] }); bl(.07,.07,.07,.38,1.98,0,K.pink,Z);
    bl(.17,.3,.1,.27,1.3,.38,B,{ r: [0,0,.5],v: 0 }); });
  bl(.55,.5,.5,0,1.3,0,g,{ c2: sh(g,1.15),sg: 10 }); bl(.1,.03,.03,0,.98,.46,sh(g,.5),Z); },{ g: .15 });
D('auge-monster','Augen-Monster','figuren','auge eye monster schwebend gegner fledermaus',() => {
  bl(.8,.8,.8,0,.95,0,0xfff4f4,{ sg: 10,rg: 5 });
  bl(.42,.42,.2,0,.95,.68,0x36c2a0,{ sg: 10,v: 0 }); bl(.22,.22,.15,0,.95,.8,B,Z); bl(.07,.07,.05,-.08,1.05,.93,W,Z);
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + .3; bl(.03,.24,.03,Math.sin(a) * .62,.95 + Math.cos(a) * .45,.35,i % 2 ? 0xff6a8a : 0xe03a4a,{ r: [0,0,-a],v: 0 }); }
  mir(() => { pf([[0,0],[.8,.3],[.6,-.1],[.8,-.35],[.3,-.3]],.06,.75,1.1,0,0x7a3a9a); });
  for (let i = -1; i < 2; i++) cy(.07,.4,i * .3,.02,i * .1,0xff6a8a,{ t: .5,sg: 5 }); },{ g: .1 });
D('boss-monster','Boss-Monster','figuren','boss monster riese gegner hörner endgegner',() => {
  const p = 0x8c4fd0,q = 0xd04a6a;
  mir(() => { bx(.5,1.2,.55,.5,0,0,sh(p,.8)); bx(.6,.2,.8,.5,0,.1,sh(p,.6));
    bl(.4,.4,.4,1.1,2.1,0,p); cy(.2,.9,1.35,.5,0,p,{ r: [0,0,-.5] }); bl(.22,.2,.22,1.7,.55,0,q);
    bl(.3,.3,.3,1.0,1.65,.15,p); cy(.17,.8,1.15,1.0,.35,p,{ r: [-1.1,0,-.4],t: .8 }); bl(.2,.2,.2,1.4,.95,.95,q);
    cy(.2,.7,.35,3.0,0,0xfff0c8,{ t: 0,r: [0,0,.5] }); });
  bl(1.15,1.05,1,0,1.55,0,p,{ c2: sh(p,1.1),sg: 10 }); bl(.8,.75,.35,0,1.4,.72,0xf0a0c0,{ sg: 8 });
  bl(.8,.6,.7,0,2.55,.1,p,{ sg: 10 }); eye(.3,2.7,.62,.17,0xff2a2a);
  bx(.7,.22,.1,0,2.28,.7,B); mir(() => { for (let i = 0; i < 3; i++) cy(.06,.16,.08 + i * .17,2.32,.75,W,{ t: 0,r: [PI,0,0] }); }); },{ g: .2 });
D('arbeiter','Arbeiter','figuren','arbeiter bauarbeiter worker helm schaufel freundlich',() => {
  mir(() => { bx(.2,.6,.24,.13,0,0,K.navy); bx(.24,.1,.34,.13,0,.06,K.brown); cy(.07,.5,.35,.5,0,K.orange,{ r: [0,0,-.25] }); bl(.07,.07,.07,.43,.5,0,K.skin); eye(.12,1.04,.2,.08); });
  bx(.55,.65,.38,0,.55,0,K.blue,{ t: .9 }); bx(.4,.2,.04,0,.85,.2,K.navy); bl(.07,.07,.03,-.15,.95,.21,K.yellow,Z);
  bl(.3,.3,.28,0,1.0,0,K.skin,{ sg: 10 }); bl(.05,.04,.04,0,.93,.29,0xe08a70,Z); hs(.34,.24,.32,0,1.12,0,K.yellow,{ sg: 10 }); bx(.5,.06,.3,0,1.12,.25,sh(K.yellow,.9));
  cy(.03,1.0,-.52,.0,.25,K.wood2,{ sg: 5 }); bx(.26,.3,.05,-.52,0,.25,K.metal,{ t: .8 }); bx(.45,.1,.1,-.45,.95,.2,K.brown); },{ g: .15 });
D('geist','Geist','grusel','geist ghost gespenst bettlaken gruselig',() => {
  lt([[0,0],[.62,0],[.7,.4],[.55,1.05],[.45,1.4],[.3,1.7],[0,1.78]],12,0,0,0,0xf4f4ff,{ c2: W,v: .05 });
  rad(12,i => bl(.2,.22,.2,.6,.22,0,0xf4f4ff,{ v: .05,sg: 6,rg: 2 }));
  eye(.2,1.15,.4,.1); mir(() => { bl(.14,.22,.08,.22,1.3,.38,B,Z); bl(.1,.1,.05,.14,1.9,.3,0xf4f4ff); cy(.09,.4,.5,.8,.1,0xf4f4ff,{ r: [.6,0,-1.2] }); bl(.1,.1,.1,.86,.98,.38,0xf4f4ff); });
  bl(.12,.16,.06,0,.9,.52,B,Z); },{ g: .1 });
const S = K.stone,S2 = K.stone2,R = 0xc84a3a;
const sock = r => { cy(r + .25,.45,0,0,0,S2,{ sg: 12 }); cy(r + .1,.15,0,.45,0,sh(S2,1.2),{ sg: 12 }); };
const door = (z,y = .6) => { bx(.7,1,.12,0,.45,z,0x7a4a2a); bl(.35,.25,.06,0,1.45,z,0x7a4a2a,{ sg: 8 }); };
const win = (x,y,z,w = .3,h = .5) => bx(w,h,.1,x,y,z,B,Z);
D('waechter-turm','Wächterturm','gebaeude','wächterturm wachturm stein turm tower verteidigung',() => {
  sock(1.1); cy(1.1,3.0,0,.6,0,S,{ t: .85,sg: 12 }); door(1.0); win(0,2.4,.92); win(.85,2.3,.55); win(-.85,2.3,.55);
  cy(1.3,.3,0,3.55,0,S2,{ t: 1.05,sg: 12 }); rad(8,i => bx(.5,.45,.35,0,3.8,1.2,S)); cy(.04,1.3,0,3.8,0,K.wood2,{ sg: 5 }); bx(.03,.5,.8,0,4.4,.4,R,{ t: [1,.2] }); },{ g: .15 });
D('turm-pfeil','Pfeilturm','gebaeude','pfeilturm bogen armbrust turm tower holz',() => {
  sock(.8); cy(.8,3.2,0,.6,0,S,{ t: .8,sg: 6 }); door(.75); win(0,2.4,.65,.12,.6);
  bx(2.0,.3,2.0,0,3.7,0,K.wood2); mir(() => { bx(.1,.8,.1,.9,4.0,.9,K.wood); bx(.1,.8,.1,.9,4.0,-.9,K.wood); });
  bx(1.9,.12,.1,0,4.5,.9,K.wood); bx(1.9,.12,.1,0,4.5,-.9,K.wood); cy(.3,.5,0,4.6,0,R,{ t: 0,sg: 4,r: [0,.78,0] }); cy(1.5,.5,0,5.1,0,R,{ t: 0,sg: 4,r: [0,.78,0] });
  bx(.12,.12,1.2,0,4.15,.5,K.bark2); mir(() => bx(.8,.1,.1,.4,4.2,1.0,K.bark2,{ r: [0,.5,0] })); cy(.06,.6,0,4.15,1.1,K.metal,{ t: 0,r: [PI / 2,0,0] }); },{ g: .15 });
D('turm-kanone','Kanonenturm','gebaeude','kanonenturm kanone cannon turm tower',() => {
  sock(1.5); cy(1.5,2.0,0,.6,0,S,{ t: .9,sg: 8 }); win(0,1.5,1.35,.5,.3); cy(1.7,.35,0,2.5,0,S2,{ t: 1.05,sg: 8 });
  rad(8,i => bx(.6,.35,.3,0,2.85,1.5,S)); cy(.4,.4,0,2.85,0,K.dark,{ sg: 8 });
  cy(.34,1.4,0,3.3,-.1,K.dark,{ t: .85,r: [PI / 2 - .15,0,0] }); cy(.42,.2,0,3.3,1.2,K.metal2,{ r: [PI / 2 - .15,0,0] }); bl(.35,.35,.35,0,3.3,-.2,K.dark);
  mir(() => { bl(.2,.2,.2,.9,3.05,.7,B); bl(.2,.2,.2,1.15,3.05,.3,B); }); mir(() => cy(.22,.12,1.15,2.85,1.0,R,{ t: .8 })); },{ g: .15 });
D('turm-zauber','Zauberturm','gebaeude','zauberturm magie kristall turm tower wizard',() => {
  const p = 0x8a5ad0; sock(.8); cy(.8,3.2,0,.6,0,p,{ t: .7,sg: 8,c2: sh(p,1.3) }); door(.72); mir(() => win(.35,2.3,.52,.2,.5)); cy(.9,.25,0,3.8,0,S2,{ t: 1.1,sg: 8 });
  cy(.8,1.5,0,4.05,0,0x5a3a9a,{ t: 0,sg: 8 }); bl(.3,.3,.3,0,5.9,0,0xffd23f,{ sg: 6,v: 0 });
  lt([[0,0],[.22,.3],[0,.65],[-.22,.3]].map(([r,y]) => [Math.abs(r),y]),6,0,6.0,0,0x6af0ff,{ v: .05 });
  rad(3,i => bx(.14,.14,.04,.55,5.1 + i * .3,0,K.yellow,{ r: [0,0,.8] })); },{ g: .12 });
D('basis-kristall','Basis-Kristall','gebaeude','basis kristall herz burg core crystal edelstein',() => {
  cy(1.5,.5,0,0,0,S2,{ sg: 8 }); cy(1.2,.4,0,.5,0,S,{ sg: 8,t: .9 }); rad(4,i => bx(.35,.9,.35,1.1,.9,0,S)); rad(4,i => cy(.1,.5,1.1,1.8,0,K.gold,{ t: 0,sg: 4 }),PI / 4);
  const c = 0xe060e8; lt([[0,0],[.55,.7],[.7,1.4],[.5,2.1],[0,2.5]],6,0,1.4,0,c,{ c2: 0xffb0ff,v: .22,n: 2 });
  rad(5,i => lt([[0,0],[.14,.3],[.12,.7],[0,.95]],5,.9,1.6,0,0xb870ff,{ r: [0,0,-.5],v: .2 }));
  to(1.2,.06,0,2.2,0,K.gold,{ r: [.3,0,.3],sg: 16 }); to(.95,.05,0,2.7,0,K.gold,{ r: [-.3,0,-.2],sg: 16 }); },{ g: .1,emissive: false });
D('goldmine','Goldmine','gebaeude','goldmine mine gold bergwerk lore stollen',() => {
  hs(3.2,2.6,2.4,0,0,-.5,0x8a7a70,{ sg: 9,rg: 4,j: .22,k: 3,c2: 0xa59890 }); bx(1.5,1.5,.5,0,0,1.6,B,{ t: [.9,1] });
  mir(() => bx(.18,1.7,.18,.85,0,1.75,K.wood2)); bx(2.1,.22,.26,0,1.6,1.8,K.wood2);
  bx(.9,.45,.6,1.8,.35,2.2,K.brown,{ t: 1.15 }); mir(() => cy(.17,.1,.55,.1,2.5,K.dark,{ sg: 8,r: [0,0,PI / 2] }));
  [[.4,0],[-.4,.1],[.1,.3]].forEach(([x,z],i) => bl(.17,.13,.17,1.8 + x * .8,.85 + (i == 2 ? .08 : 0),2.2 + z,K.gold,{ v: .2 }));
  cy(.1,.1,1.55,.1,2.5,K.dark); cy(.1,.1,2.05,.1,2.5,K.dark);
  bl(.5,.3,.4,-2.0,.3,1.8,K.gold,{ j: .05,k: 5,c2: 0xffe888 }); bl(.3,.2,.3,-1.6,.2,2.2,K.gold,{ j: .05,k: 6 });
  cy(.05,1.2,-1.1,0,2.3,K.wood2,{ sg: 5 }); bx(.8,.5,.08,-1.1,1.0,2.3,K.wood); bl(.1,.1,.04,-1.1,1.25,2.36,K.gold,Z); },{ g: .12 });
D('haus','Haus','gebaeude','haus holzhaus fachwerk wohnhaus house hütte',() => {
  bx(3.6,2.2,3.4,0,0,0,0xf5e6c8); mir(() => { bx(.2,2.2,.2,1.8,0,1.7,K.bark2); }); bx(3.6,.2,.2,0,2.0,1.7,K.bark2); bx(3.6,.18,.2,0,.8,1.7,K.bark2,Z);
  bx(4.3,1.8,4.0,0,2.2,0,R,{ t: [1,0] }); bx(.5,1.2,.5,1.2,2.9,-.8,S2); bx(.62,.15,.62,1.2,4.0,-.8,S);
  bx(.9,1.5,.12,0,0,1.72,0x7a4a2a); bl(.07,.07,.05,.3,.75,1.8,K.gold,Z);
  mir(() => { bx(.6,.6,.1,1.1,.8,1.72,K.glass,Z); bx(.75,.1,.16,1.1,.7,1.74,K.bark2); bx(.1,.6,.12,1.1,.8,1.74,K.bark2); }); bx(.5,.5,.1,0,2.5,1.0,K.glass,{ t: 1,r: [0,0,0] }); },{ g: .15 });
D('windmuehle','Windmühle','gebaeude','windmühle mühle windmill flügel mehl',() => {
  cy(1.6,.3,0,0,0,S2,{ sg: 10 }); cy(1.4,3.6,0,.3,0,S,{ t: .72,sg: 10,c2: 0xe8e0d0 }); door(1.35); mir(() => win(.7,2.4,.8,.25,.45));
  cy(1.1,.3,0,3.9,0,K.wood2,{ t: 1.05,sg: 10 }); hs(1.0,.9,1.0,0,4.2,0,R,{ sg: 10 }); bl(.25,.25,.5,0,4.9,1.1,K.wood2);
  part('fluegel','z',() => { for (let i = 0; i < 4; i++) at([0,4.9,1.45],[0,0,i * PI / 2 + .4],1,() => { bx(.14,2.6,.12,0,0,0,K.wood2); bx(.65,2.0,.05,.4,.5,.05,0xfff4dc,{ v: .05 }); bx(.12,.08,.1,.4,.5,.08,K.wood2); }); },[0,4.9,1.45]); },{ g: .15 });
