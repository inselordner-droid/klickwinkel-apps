// Tiere. Vorne = +Z, Maße in cm, S = Skalierung in %
// Je Ecke zwei Zusatzwerte aT und aU (je 4 Zahlen, alles 0 = Leib): Bein, Schwanz, Kopf oder Flügel; Bedeutung und Bewegung stehen in tier-anim.js (art lauf).
import {D,L,vn,put,bl,cy,hs,pf,ex,ngon,at,mir,rad,PI,TAU} from './proc-core.js';
const W=0xffffff,B=0x23242c,O=0xff9a2e,P=0xff8fa8,H=PI/2,F=[H,0,0],Y=0xffc93f,J=[-1,0,1];let TG=[];
const A=(id,n,t,f,S=100)=>{
 D(id,n,'tiere',t,()=>{TG=[];at([0,0,0],0,S/1e4,f)});
 const e=L.at(-1),bau=e.build;
 e.build=T=>{
  const g=bau(T),p=g.attributes.position,N=p.count,d=g.userData.d,q=S/1e4,k=(x,i)=>x*q+d[i],aT=new Float32Array(N*4),aU=new Float32Array(N*4);
  for(const[a,b,v,rest]of TG)for(let i=a;i<b&&i<N;i++){
   if(rest&&aT[i*4])continue;
   const r=v((p.getX(i)-d[0])/q,(p.getY(i)-d[1])/q,(p.getZ(i)-d[2])/q,k,q);aT.set(r.slice(0,4),i*4);aU.set(r.slice(4,8),i*4);
  }
  g.setAttribute('aT',new T.BufferAttribute(aT,4));g.setAttribute('aU',new T.BufferAttribute(aU,4));return g;
 };
},
// merkt sich für alle Ecken aus fn die Werte v(x,y,z,k,q) → 8 Zahlen; k(cm,Achse) = fertige Meter, q = Meter je cm
tg=(v,fn)=>{const a=vn();fn();TG.push([a,vn(),v])},
klm=v=>Math.max(0,Math.min(1,v)),
// Beine: Z = Stellen der Beinpaare (hinten = kleinster Wert), h = Höhe der Hüfte, X = seitlicher Abstand
be=(Z,h,X,fn)=>tg((x,y,z,k,q)=>{
 const i=Z.reduce((b,c,j)=>Math.abs(c-z)<Math.abs(Z[b]-z)?j:b,0),l=x>0,paar=Z.length>1,vorn=!i;
 return[1,(l===(paar?i%2<1:true)?0:PI),k(h,1),k(Z[i],2),klm((h-y)/h),h*q,paar?(vorn?(l?0:.7):(l?PI-.5:PI+.2)):(l?0:PI),k(l?X:-X,0)]},fn),
// Schwanz: ab Punkt (y,z), Länge l, Ausschlag a in cm
sw=(y0,z0,l,a,fn,ph=0)=>tg((x,y,z,k,q)=>[2,0,0,0,klm(Math.hypot(y-y0,z-z0)/l),a*q,ph,0],fn),
// Kopf: alles Übrige vom Halsansatz (y,z) bis zum Kopf (y,z); w = Winkel beim Fressen
ko=(ya,za,yb,zb,w=.9)=>TG.push([0,vn(),(x,y,z,k)=>{const t=klm(((y-ya)*(yb-ya)+(z-za)*(zb-za))/((yb-ya)**2+(zb-za)**2)*1.1);return t>0?[3,0,k(ya,1),k(za,2),t,w,0,0]:[0,0,0,0,0,0,0,0]},1]),
// Flügel: Schulter (x,y,z), a = Ausschlag, g = Grundwinkel im Flug, s = Streckung
fg=(X,Y,Z,a,g,s,fn)=>tg((x,y,z,k,q)=>[4,k(x>0?X:-X,0),k(Y,1),k(Z,2),Math.max(0,(Math.abs(x)-X)*q),a,g,s],fn),
// Schlauch Q=[[x,y,z,r],…], c = Farbe oder f(z,y,x,i) je Fläche
tb=(Q,c,g=6,y=0,z=0,s)=>{
 const V=[],G=new Map(),e=Q.length;let u=[1,0,0],t;
 const X=(a,b)=>J.map((_,i)=>a[(i+1)%3]*b[(i+2)%3]-a[(i+2)%3]*b[(i+1)%3]),E=([x,y,z])=>[x,y,z,0];
 Q=[E(Q[0]),...Q,E(Q[e-1])];
 Q.forEach((q,i)=>{
  const a=Q[i&&i-1],b=Q[Math.min(i?i+1:2,e+1)],d=J.map((_,k)=>b[k]-a[k]),n=v=>v.map(k=>k/Math.hypot(...v));if(d.some(k=>k))t=n(d);
  const v=n(X(t,u));u=X(v,t);
  for(let k=0;k<g;k++){const w=TAU*k/g;V.push(u.map((U,n)=>q[n]+q[3]*(Math.cos(w)*U+Math.sin(w)*v[n])))}
 });
 for(let i=0;i<=e;i++)for(let k=0;k<g;k++){
  const a=i*g+k,b=i*g+(k+1)%g,m=n=>(V[a][n]+V[b][n]+V[a+g][n]+V[b+g][n])/4,h=c.call?c(m(2),m(1),m(0),i-1):c;
  G.has(h)||G.set(h,[]);G.get(h).push([a,b,b+g],[a,b+g,a+g]);
 }
 for(const[h,f]of G)put(V,f,0,y,z,h,{s,open:1});
},
// bemaltes Ellipsoid (f in Einheitskoordinaten), q=1: Pole ±Z
eb=(a,b,c,y,z,f,q,g=10,n=6)=>tb([...Array(n+1)].map((_,i,A,p=-Math.cos(PI*i/n),r=Math.sin(PI*i/n))=>q?[0,0,p,r]:[0,p,0,r]),f,g,y,z,[a,b,c]),
// Ellipsoid mit Auto-Feinheit, Paar, Kegel
b=(a,b,c,x,y,z,k,r,g,n,o,v=a*b*c)=>bl(a,b,c,x,y,z,k,{r,sg:g||(v>2e3?9:v>40?6:5),rg:n||(v>2e3?5:v>300?4:v>40?3:2),...o}),
m=(...a)=>mir(()=>b(...a)),
cn=(r,h,x,y,z,c,q,g=4,s)=>cy(r,h,x,y,z,c,{t:0,sg:g,r:q,s}),
// Augen, Beine (hc = Huf), Ohren, Vogelfüße, Seitenprofil
ey=(x,y,z,r,a=.2)=>mir(()=>at([x,y,z],[H,a,0],r,()=>{const o={v:0};b(1,.8,1,0,0,0,W,0,8,3,o);b(.62,.35,.66,0,.68,0,0x15161c,0,8,2,o);b(.2,.14,.2,.22,.94,-.28,W,0,4,2,o)})),
lg=(x,Z,r,h,c,hc=c)=>be(Z,h,x,()=>mir(()=>Z.map(z=>tb([[x,0,z,r*1.2],[x,h*.28,z,r*1.1],[x,h,z,r],[x*.7,h+r,z,r*.5]],(z,y,x,i)=>i<1?hc:c,5)))),
er=(x,y,z,w,h,c,k,a=-.2,q=0)=>mir(()=>at([x,y,z],[q,0,a],1,()=>{cn(w,h,0,0,0,c,0,4,[1,1,.6]);cn(w*.6,h*.7,0,0,w*.28,k,0,4,[1,1,.6])})),
ft=(x,h,r)=>be([0],h*1.25,x,()=>mir(()=>{cy(r*.3,h,x,0,0,O,{sg:4});hs(r,r*.6,r*1.3,x,0,r*.6,O,{sg:6,rg:2})})),
sf=(Q,d,y,z,c)=>pf(Q,d,0,y,z,c,{r:[0,-H,0]});
A('huhn','Huhn','henne bauernhof chicken',()=>{
 const l=0xefe6d4;ft(8,14,6);b(19,17,23,0,27,-2,W);b(13,15,13,0,47,13,W);
 J.map(i=>{b(4,13,6,i*5,42,-23,l,[-.5,0,-i*.25]);b(2.5,5-i*i,4.5,0,61,13+i*7,0xe8352f)});
 fg(15,37,-4,.7,.9,.4,()=>m(4,9,14,18,28,-4,l,[.25,0,-.12]));m(2.2,4.5,2.5,2.2,39,25,0xe8352f);cn(5,11,0,46,24,Y,F,6);ey(7,51,22,4.4);ko(34,8,50,16,1.25)},95);
A('vogel','Vogel','piepmatz bird',()=>{
 const d=0x2460c0;ft(7,10,5);eb(18,19,19,27,0,(z,y)=>z>.25&&y<.25?0xff7a3c:0x3d8bf2);b(15,14,14.5,0,45,5,0x4a97fa);
 fg(13,34,-4,.75,1.45,1.15,()=>m(3.5,9,16,17,28,-6,d,[.5,0,-.1]));sf([[0,0],[-20,12],[-24,5],[-20,-2],[0,-8]],12,26,-13,d);b(2,6,3,0,60,2,d);cn(4,10,0,43,17,Y,F,6);ey(7.5,48,15,5);ko(32,0,46,8,.9)},80);
A('pinguin','Pinguin','eis penguin',()=>{
 const c=0x2a3146;be([4],18,14,()=>m(12,5,18,14,5,10,O));eb(30,37,27,42,0,(z,y)=>z>.4&&y<.85?W:c);eb(26,24,24,76,2,(z,y)=>z>.5&&y<.2?W:c);
 fg(26,68,0,.5,.5,0,()=>m(5,24,11,31,46,0,c,[.15,0,.35]));cn(7,15,0,71,22,O,F,6);ey(10,80,20,6.4);ko(58,0,78,4,.4)});
A('hase','Hase','kaninchen ostern rabbit bunny',()=>{
 const c=0xc9986a,l=0xf7e6cf;be([13,2],18,10,()=>{m(6,4,12,10,4,6,l);m(3.5,8,4,7,16,13,l)});m(7,10,11,13,13,-6,c);eb(16,17,17,19,-2,z=>z>.5?l:c);b(7,7,7,0,15,-19,W);
 eb(15.5,14,14,42,5,(z,y)=>z>.5&&y<-.1?l:c);m(4.5,16,3,8,62,1,c,[-.1,0,-.16]);m(2.6,12,2,8,62,3,P,[-.1,0,-.16]);m(4,3,4,3,37,18,W);b(2.4,2,2,0,40.5,20.5,P);b(2,3,1,0,33,19,W);ey(7.5,46,15.5,4.7);ko(24,2,42,7,.75)},78);
A('fuchs','Fuchs','wald fox',()=>{
 const c=0xf2762b;lg(10,[16,-14],4.5,22,0x3a2a2a);eb(15,15,27,30,0,(z,y)=>z>.5||y<-.8?W:c,1);
 sw(32,-22,48,14,()=>tb([[0,32,-22,4],[0,36,-34,9],[0,45,-46,12],[0,57,-53,10],[0,70,-52,0]],(z,y,x,i)=>i>2?W:c));
 eb(19,16,16,52,24,(z,y)=>y<-.05&&z>-.1?W:c);cn(9,20,0,48,34,W,F,8);cn(8,20,0,51,34,c,F,6);b(3.6,3,3,0,49.5,51,B);er(11.5,62,22,7.5,17,c,B);ey(8.5,56,37,4.7);ko(38,12,52,28,.85)},80);
A('katze','Katze','kater haustier cat',()=>{
 const c=0xf0a04b,d=0xc96a24,l=0xfff0dc;lg(8.5,[12,-13],4.5,18,c,l);eb(13.5,13,22,24,0,(z,y,x,i)=>y<-.5||i>6?l:i%2?d:c,1,8,8);
 sw(28,-18,42,16,()=>tb([[0,28,-18,4],[0,31,-27,4],[0,40,-32,4],[0,50,-31,4],[0,58,-27,4],[0,62,-22,3]],(z,y,x,i)=>i%2?d:c));
 eb(17,14.5,14,42,17,(z,y,x)=>z>.5&&y<-.2?l:y>.3&&Math.abs(x)<.3?d:c);m(4,3,3,3,37,30,l);b(2,1.7,1.7,0,40,32.5,P);er(10,51,16,6.5,12,c,P);ey(7.5,45.5,28,4.8);
 mir(()=>J.map(i=>cy(.5,12,6,37.5,30,W,{sg:3,r:[0,0,i*.3-H]})));ko(30,8,42,18,.9)},92);
A('hund','Hund','welpe haustier dog',()=>{
 const c=0xb9753f,d=0x6e4022,l=0xfff3e0;lg(11,[17,-16],5.5,24,c,l);eb(16.5,16,28,32,0,(z,y)=>z>.5||y<-.6?l:c,1);sw(38,-24,32,17,()=>tb([[0,38,-24,4],[0,47,-33,4],[0,58,-36,3.5],[0,66,-33,1.5]],(z,y,x,i)=>i>1?l:c));
 eb(18.5,17,16.5,60,22,(z,y,x)=>z>.3&&Math.abs(x)<.35?l:c);b(10,7.5,10,0,54.5,37,l);b(4,3.5,3.5,0,58,47,B);b(3.5,1,6,0,48,43,0xff6b86,[.7,0,0]);m(4,13,7.5,19.5,58,20,d,[0,0,.18]);ey(8.5,65,35.5,5);
 cy(13,4,0,44,15,0xe8352f,{r:[.3,0,0]});ko(40,12,60,26,.85)},90);
A('kuh','Kuh','rind milch bauernhof cow',()=>{
 lg(24,[32,-40],11,44,W,0x4a3a38);eb(38,36,62,72,-5,(z,y,x)=>Math.sin(z*5+x*2+1)*Math.sin(y*3+x*2+1.2)>.3?B:W,0,12,7);b(17,12,18,0,42,-26,P);
 sw(90,-64,50,18,()=>{tb([[0,90,-64,3],[0,80,-74,2.5],[0,50,-76,2]],W,4);b(6,10,6,0,44,-76,B)});eb(27,26,24,112,56,(z,y,x)=>x>.25&&y>-.3?B:W,0,8,5);b(21,14,13,0,98,75,P,0,8,4);m(3,3.5,2,8,101,87,0x9c4a5a);
 m(14,6.5,4,35,115,52,B,[0,0,-.25]);mir(()=>tb([[13,130,54,4.5],[22,138,54,3.8],[24,150,56,0]],0xf3e2b8,4));ey(12,120,75,7);ko(88,32,112,58,1.35)},95);
A('schaf','Schaf','lamm wolle bauernhof sheep',()=>{
 const w=0xfdf8ec,d=0x4a4048,j=(a,c,e,x,y,z,k)=>b(a,c,e,x,y,z,w,0,7,4,{j:.08,k});lg(15,[20,-22],7,26,d);j(30,26,38,0,46,-4);
 mir(()=>[16,-20].map((z,k)=>j(20,20,21,18,50+k*3,z,k)));j(22,16,24,0,67,-10,5);b(17,20,17,0,66,42,d);j(17,10,15,0,84,37,7);m(12,4.5,6,20,72,38,d,[0,0,-.35]);ey(7.5,71,56,5.5);b(3,2.5,2.5,0,61,59,P);ko(56,20,68,42,.95)});
A('schwein','Schwein','ferkel bauernhof pig',()=>{
 const c=0xffa3b8,d=0xf47a98;lg(18,[22,-24],9,24,c,0xb85a72);b(31,28,42,0,43,-5,c);b(25,23,21,0,60,34,c);cy(12,12,0,56,49,d,{r:F});m(2.2,3.5,1.5,4,56,61,0x8d3350);er(15,76,34,9,17,c,d,-.45,.75);ey(12,69,51,6);
 tb([...Array(9)].map((_,i)=>[Math.sin(i)*6,50+Math.cos(i)*6,-44-i*2,2]),d,4);ko(48,12,58,36,.55)},92);
// Pferde: Körper, Mähne, Huf, Maul, Ohrlänge, Bemalung
const ho=(c,k,h,l,e,f=c)=>()=>{
 lg(19,[36,-44],11,82,c,h);eb(31,32,60,104,-6,f,1,10,7);tb([[0,108,30,25],[0,135,46,20],[0,160,58,17],[0,178,64,12]],f,8);
 eb(21,22,22,180,70,f,1,8);b(15,14,22,0,170,94,l,[.4,0,0],8,4);m(2.5,3,3,7,172,113,B);er(10,195,62,7,e,c,0x5a3a2c);ey(15,186,84,7.5,.4);
 [204,194,178,160,142].map((y,i)=>b(6.5,15,12,0,y,[74,52,40,30,20][i],k,[i?-.5:.6,0,0],5,3));sw(124,-56,85,20,()=>tb([[0,124,-56,5],[0,122,-76,9],[0,92,-86,11],[0,50,-84,0]],k));ko(112,28,178,64,1.75)};
A('pferd','Pferd','pony reiten horse',ho(0xa8632f,0x4a2a1c,0x3a2a26,0xd9a878,17));
A('esel','Esel','bauernhof donkey',ho(0x9a9aa6,0x4a4a55,0x3a3a42,0xf3eee4,38),65);
A('zebra','Zebra','streifen safari',ho(W,B,B,0x3a3a42,17,(z,y,x,i)=>i%2?B:W),88);
A('fisch','Fisch','clown meer wasser fish',()=>{
 const c=0xf0641e;eb(20,27,40,30,0,(z,y,x,i)=>i==3||i==6?W:O,1,12,9);[[[[6,0],[-18,24],[-26,20],[-20,0],[-26,-20],[-18,-24]],30,-40],[[[15,0],[2,16],[-22,12],[-20,0]],53,0]].map(([q,y,z])=>sf(q,5,y,z,c));
 m(2,9,13,23,24,-2,c,[.5,-.5,0]);ey(12,37,27,7.5,.5);b(7,5,4,0,24,38,0xffc6a0)},93);
A('frosch','Frosch','quak teich frog',()=>{
 const c=0x5cc43f,d=0x3f9a2e,l=0xe4f5a8;eb(18,14,20,17,-4,(z,y)=>z>.3&&y<.2?l:c);be([40,-9],15,20,()=>{m(7,8.5,15,19,10,-9,c,[.4,.3,0]);m(7,2.2,10,23,2,4,d,[0,.5,0])});be([12,-90],15,12,()=>{m(5,9,5,12,10,11,c);m(6,2,6.5,13,2,16,d)});
 eb(20,11,17,28,8,(z,y)=>y<-.1&&z>0?l:c);tb([[-15,29,17,1],[-9,25,23,1],[9,25,23,1],[15,29,17,1]],0x2b5a1e,4);m(7,7,7,10,38,6,c);ey(10,39,10,6);ko(18,-2,28,10,.25)},95);
A('schildkroete','Schildkröte','panzer turtle',()=>{
 const c=0x8fce5a,p=0x62b648;be([26,-26],20,28,()=>{m(10,10,12,28,10,26,c);m(10,10,12,28,10,-26,c)});cy(40,9,0,12,0,0xe8cf86,{sg:12,s:[1,1,1.1]});
 at([0,19,0],0,[38,34,42],()=>{hs(1,1,1,0,0,0,0x2f8a4a,{sg:12});ex(ngon(.36,6),.06,0,.99,0,p);rad(6,i=>at([0,0,0],[.98,0,0],1,()=>ex(ngon(.33,6),.07,0,.94,0,i%2?0x7cc653:p)),PI/6)});
 b(9,9,14,0,26,42,c);b(15.5,14.5,15,0,38,55,c);ey(8,43,66,5);tb([[-8,34,67,.8],[0,31,69,.8],[8,34,67,.8]],0x3d6a26,4);cn(5,14,0,16,-40,c,[-1.8,0,0]);ko(22,38,34,56,.5)},80);
A('schmetterling','Schmetterling','falter blume butterfly',()=>{
 tg((x,y,z,k)=>[5,k(x>0?2:-2,0),k(30,1),k(-2,2),1,.95,.1,0],()=>mir(()=>at([2,30,-2],[-.1,-.3,0],1,()=>[[22,15,20,14,.6,0xff5fa8],[14,12,14,-10,-.5,0x4fb8ff]].map(([a,b,x,y,r,c])=>[0x7a2fa8,c,Y].map((c,i)=>pf(ngon(1-i*.3,10).map(([u,v])=>[u*a,v*b]),2+i,x,y,0,c,{r:[0,0,r]}))))));
 tb([[0,0,-3,2],[0,10,-1,4],[0,22,0,5],[0,34,1,5],[0,40,1,3]],(z,y,x,i)=>i%2?0x4a3550:Y);b(8.5,8,8,0,45,3,0x5a4060);mir(()=>tb([[3,51,3,1],[6,60,5,1],[12,66,7,1]],B,4));m(2,2,2,12,66,7,Y);ey(4,46.5,9,3.8)});
// Zacken [[y,z,Neigung],…], Krallenfüße
const sp=(Q,r)=>Q.map(([y,z,a])=>cn(r,r*1.8,0,y,z,O,[a,0,0],4,[.5,1,1])),
cl=(x,r,c)=>mir(()=>{hs(r,r*.8,r*1.6,x,0,r,c,{sg:6,rg:2});J.map(i=>cn(r*.25,r*.6,x+i*r*.55,r*.25,r*2.3,W,F))});
A('drache-klein','Kleiner Drache','baby märchen dragon',()=>{
 const c=0x4fc060,l=0xffe9a8;be([4],34,26,()=>{m(14,17,20,25,18,2,c,0,7,4);cl(27,12,c)});mir(()=>tb([[20,62,10,6],[29,52,22,5.5],[24,50,34,5]],c));eb(28,36,27,45,0,z=>z>.5?l:c,0,8);sw(28,-14,85,20,()=>{tb([[0,28,-10,20],[0,15,-45,13],[0,18,-76,7],[0,36,-86,3]],c);cn(10,18,0,32,-85,O,[-.2,0,0],4,[.5,1,1])});
 b(27,25,25,0,100,8,c);eb(19,13,18,92,30,(z,y)=>y<-.1?l:c,0,8,4);m(2.5,2.5,2,7,99,45,0x1f6a34);mir(()=>tb([[13,119,2,5],[18,132,-4,4],[19,143,-2,0]],l,4));ey(12.5,108,27,8);sp([[123,5,-.1],[114,-10,-.7],[75,-20,-1],[55,-27,-1.2],[30,-33,-.5]],8);
 fg(14,66,-20,.65,.05,.12,()=>mir(()=>at([14,66,-20],[0,.35,.1],1,()=>{pf([[0,0],[20,36],[62,42],[52,14],[38,20],[28,-2],[12,2]],3,0,0,0,O);tb([[0,0,0,3],[20,36,0,3],[62,42,0,1]],c,3)})));ko(72,4,100,14,.35)});
A('dinosaurier','Dinosaurier','t-rex trex urzeit',()=>{
 const c=0x6cbf3c,l=0xf6ecb0;be([-8],84,31,()=>{m(20,34,30,30,68,-10,c,[-.2,0,0],7,4);mir(()=>cy(12,42,31,8,-12,c,{sg:7}));cl(32,17,c)});mir(()=>tb([[26,98,42,6],[32,84,54,5.5],[28,86,68,4]],c));
 tb([[0,75,-160,0],[0,70,-105,15],[0,76,-55,28],[0,86,-10,37],[0,102,28,34],[0,128,50,25],[0,150,58,22]],(z,y,x,i)=>y<62+(z>0)*z?l:i%2?0x4c9a2c:c,8);
 b(30,27,33,0,168,72,c);b(25,17,34,0,160,106,c,0,8,4);eb(22,9,40,141,92,(z,y)=>y<0?l:0xd8485a,0,8,4);m(3,3,3,9,170,135,0x2f5a1c);[[6,58],[15,54],[21,42]].map(([x,z])=>mir(()=>cn(3.2,10,x,154,72+z,W,[PI,0,0])));ey(17,184,94,10,.3);
 TG.push([0,vn(),(x,y,z,k,q)=>z<-30?[2,0,0,0,klm((-30-z)/130),26*q,0,0]:Array(8).fill(0),1]);
 sp([[190,60,-.5],[172,40,-.9],[142,25,-1],[130,0,-.5],[112,-32,-.4],[95,-65,-.3]],12);ko(120,34,168,76,.75)});
// für weitere Tiere in proc-meer.js
export{A,tb,eb,b as kl,m as kp,cn,ey,er,lg,ft,sf,cl,tg,be,sw,ko,fg};
