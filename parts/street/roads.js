// The big roads as a formula, so that they look the same everywhere: on the fine ground (look.js), in the surroundings and on the hills behind them (ring.js).
// Needs HEAD, LIGHT and SITE before it.
export const ROADS = `
uniform vec4 uRoad; uniform vec2 uAve; uniform float uBend[35];      // uRoad: middle v and half width of the main road, middle u and half width of the avenue; uAve: half of the median, width of a lane; uBend: the middle of the avenue every 62.5 m from v = -1062.5
// metres from the middle of the main road and of the avenue, to the right positive: up to 1000 m ...
vec2 bigRoads(vec2 q){ float k=clamp(q.y/62.5+17.,1.,32.999), f=k-floor(k); int i=int(k); float p0=uBend[i-1], p1=uBend[i], p2=uBend[i+1], p3=uBend[i+2], b=p2-p0, c=2.*p0-5.*p1+4.*p2-p3, d=3.*(p1-p2)+p3-p0, s=.5*(b+f*(2.*c+3.*f*d))/62.5; return vec2(q.y-uRoad.x,(q.x-p1-.5*f*(b+f*(c+f*d)))/sqrt(1.+s*s)); }
// ... and behind that, where both go on over the hills in long soft bends
vec2 farRoads(vec2 q){ vec2 t=max(abs(q)-1000.,0.); bool S=q.y>0.; float a=q.x>0.?70.:-90., k=t.x/620., s=a*sin(k)/620., x=(q.y-uRoad.x-a*(1.-cos(k)))*inversesqrt(1.+s*s);
  a=S?-80.:60.; k=t.y/560.; s=(S?uBend[34]-uBend[33]:uBend[0]-uBend[1])/62.5; float u=(S?uBend[33]:uBend[1])+s*(abs(q.y)-1000.)+a*(1.-cos(k)); s+=a*sin(k)/560.; return vec2(x,(q.x-u)*inversesqrt(1.+s*s)); }
struct Road { float lane, edge, mid, al, id, out_; };      // lane: place across the lanes, 0 the middle, 1 between them (-1: a small street); edge: metres to the kerb; mid: 1 on the crossroads; al: metres along the road; id: another number for every lane
Road roadAt(vec2 q){ vec2 s=bigRoads(q), d=abs(s); bool A=d.x<uRoad.y, B=d.y<uRoad.w; Road w=Road(-1.,9.,0.,q.y,0.,99.); if(A&&B){ w.mid=1.; w.id=9.; } else if(A){ w.lane=d.x/uAve.y; w.edge=uRoad.y-d.x; w.al=q.x; w.id=floor(w.lane)+(s.x>0.?3.:0.); w.out_=abs(q.x-uRoad.z)-uRoad.w; } else if(B){ w.lane=(d.y-uAve.x)/uAve.y; w.edge=uRoad.w-d.y; w.id=floor(w.lane)+(s.y>0.?16.:12.); w.out_=abs(q.y-uRoad.x)-uRoad.y; } return w; }
// The surface comes from two pictures of asphalt.py: the stones (2.4 m) and what the years have done to it (40 m, turned so that nothing comes again along a road for 340 m). Wheels, patches, seams and covers follow the lanes and are formula.
// r: how rough, lean: how the stones tilt the surface, along q
uniform sampler2D uStone, uWear;
float strip(float d, float w, float px){ return clamp((w-d)/px+.5,0.,1.)*min(1.,2.*w/px); }
// the two tracks of the wheels in a lane: x how dark, y how far from the middle of one. f across the lane, a along the road, id of the lane
vec2 tracks(float f, float a, float id, float px, out float sd){ float s=(vn(vec2(a*.05,id*5.))-.5)*.08, l=abs(f-.24-s), k=abs(f-.76-s), d=min(l,k); sd=l<k?0.:9.; return vec2(mix(smoothstep(.145,.035,d)*(.35+.65*smoothstep(.25,.65,fbm3(vec2(a*.045,id*3.+sd)))),.26,smoothstep(.6,1.8,px)),d); }
vec3 asphalt(vec2 q, Road w, float px, out float r, out vec2 lean){
  vec3 W=texture(uWear,vec2(q.x*.9363+q.y*.3511,q.y*.9363-q.x*.3511)*SIZE/40.).rgb, S=texture(uStone,q*SIZE/2.4).rgb; float big=fbm3(q*SIZE*.075), rag=(S.r-.5)*.022, near=1.-smoothstep(.02,.10,px), wheel=0., old=1.; lean=(S.gb-.502)*.95*(1.-smoothstep(.004,.03,px)); r=.93;
  vec3 c=mix(vec3(.070,.071,.075),vec3(.152,.147,.140),clamp(big*1.9-.52+(W.b-.5)*1.5,0.,1.));
  vec2 g=vec2(w.al,0.); float f=fract(w.lane), W_=uAve.y;
  if(w.lane>=0.){
    float jam=smoothstep(46.,4.,abs(w.out_)), a=w.al, open_=smoothstep(0.,8.,w.out_), sd;      // jam: where the cars wait before the crossroads; open_: everything that belongs to one lane ends softly before the square
    c*=mix(1.,.93+.14*h1(vec2(w.id,floor(a/64.+w.id*.37))),open_);      // laid in strips, not all in the same year
    vec2 t=tracks(f,a,w.id,px,sd); float d=t.y, s=(vn(vec2(a*.05,w.id*5.))-.5)*.08; wheel=t.x*mix(.8,1.,jam)*mix(.62,1.,open_);
    float oil=smoothstep(.11,.02,abs(f-.5-s))*smoothstep(.42,.75,fbm3(vec2(a*.35,w.id*7.))+.22*jam)*(1.-smoothstep(.5,1.5,px))*open_; c*=1.-.30*oil; r-=.22*oil;
    float skid=jam*open_*smoothstep(.055,.03,d)*smoothstep(.55,.70,vn(vec2(a*.11,w.id*4.+sd))); c*=1.-.34*skid*(1.-smoothstep(.2,.8,px));
    c*=1.-.45*open_*strip(min(f,1.-f)*W_,.010+rag*.3,px); g.y=f*W_; }
  else if(w.mid>.5){ vec2 p=abs(q-vec2(uRoad.z,uRoad.x)); float d=length(p-vec2(uRoad.w+4.2,uRoad.y+4.2)), n=smoothstep(.35,.7,fbm3(q*.21+4.)); wheel=(smoothstep(.55,.12,abs(d-7.1))+smoothstep(.55,.12,abs(d-8.9)))*n*.75+.40*smoothstep(.9,.2,min(abs(p.y-1.0),min(abs(p.y-4.2),min(abs(p.x-2.4),abs(p.x-5.4)))))*fbm3(q.yx*.12); 
    // the tracks of both roads go on over the square, weaker in the middle of it
    vec2 s=bigRoads(q), e=abs(s), i=vec2(uRoad.w,uRoad.y)-p, k=mix(vec2(.30),vec2(.62),smoothstep(vec2(9.),vec2(0.),i)); float sd; vec2 la=vec2(e.x/uAve.y,(e.y-uAve.x)/uAve.y);
    wheel=max(wheel*.8,max(tracks(fract(la.x),q.x,floor(la.x)+(s.x>0.?3.:0.),px,sd).x*k.x,la.y>0.?tracks(fract(la.y),q.y,floor(la.y)+(s.y>0.?16.:12.),px,sd).x*k.y:0.)); wheel=min(wheel,.9); g=q; }
  else g=q;
  c*=mix(vec3(1.),vec3(.70,.70,.72),wheel); r-=.24*wheel;
  // places that were dug up and closed again: straight edges, a seam of bitumen, a younger or a paler asphalt
  { bool L=w.lane>=0.; float len=L?13.:15.; vec2 t=L?vec2(g.x/len,w.id):g/len, i=floor(t); if(L) i.y=w.id; float h=h1(i+3.7), h2=h1(i+11.3), h3=h1(i+23.9);
    if(h<(L?.15:.24)){ vec2 z=L?vec2(.7+2.6*h2,W_*(h3<.4?.485:.18+.22*h3)):vec2(.6+2.*h2,.5+1.5*h3), m=L?vec2(len*(.3+.4*h3),W_*.5+(h3<.4?0.:(h2-.5)*W_*.4)):vec2(len*.5)+(vec2(h2,h3)-.5)*4., at=i*len+m, p=(L?vec2(fract(t.x)*len,g.y):fract(t)*len)-m; float d=max(abs(p.x)-z.x,abs(p.y)-z.y)+rag*.5, in_=clamp(.5-d/max(px,.004),0.,1.);
      if(L?w.out_<40.&&(w.id>10.?abs(at.x-uRoad.x)-uRoad.y:abs(at.x-uRoad.z)-uRoad.w)<z.x+1.5:w.mid>.5&&any(greaterThan(abs(at-uRoad.zx)+z+.5,uRoad.wy))) { d=9.; in_=0.; }        // none is cut by the edge of the square
      vec3 n=mix(vec3(.058,.059,.063),vec3(.158,.154,.147),step(.55,h2)); c=mix(c,n*(.94+.12*W.b)*(1.-.16*wheel),in_*.86); old=1.-in_; c=mix(c,vec3(.030),strip(abs(d+.01),.026+rag*.6,px)*.75); } }
  // cracks: closed with bitumen, and open ones
  float seal=strip(W.g*.20,.036+rag,px)*old, gap=strip(W.r*.16,.0065+rag*.22,px)*old; c=mix(c,vec3(.030,.030,.032),seal*.88); r=mix(r,.50,seal*.8); c*=1.-.70*gap;
  // covers of iron in the middle of a lane
  if(px<.20&&w.lane>=0.){ float a=g.x/31.+w.id*.29, i=floor(a); if(h1(vec2(i,w.id+40.))<.42){ vec2 p=vec2((fract(a)-.5)*31.,g.y-W_*(h1(vec2(i,w.id))<.5?.5:.02+.48)); float d=length(p), k=1.-smoothstep(.10,.20,px), on=clamp((.33-d)/max(px,.004)+.5,0.,1.)*k; c=mix(c,c*.72,clamp((.62-max(abs(p.x),abs(p.y))-rag)/max(px,.004)+.5,0.,1.)*k*.55);
      if(on>0.){ vec2 e=abs(fract(p/.062)-.5); float rib=smoothstep(.30,.36,max(e.x,e.y)); c=mix(c,vec3(.090,.084,.078)*mix(1.,.55+.75*(1.-rib),near)*(d>.285?1.15:1.),on); r=mix(r,.46,on); } c*=1.-.75*strip(abs(d-.335),.012,px)*k; } }
  c*=mix(1.,.36+1.28*S.r,.92); c=mix(c,vec3(.170,.160,.142),smoothstep(.55,.04,w.edge)*(.22+.30*vn(vec2(w.al*.9,3.))));      // the dust along the kerb
  lean*=1.-.6*max(seal,wheel*.5); return c; }
// paint wears off where the wheels run and on the tops of the stones: 0 gone, 1 there
float painted(vec2 q, Road w, float px, float r){ float n=fbm3(q*1.7)*.75+.30*vn(q*23.)+.32*(.93-r)+.30*(texture(uStone,q*SIZE/2.4).r-.5); return mix(1.-.92*smoothstep(.62,.80,n),.90,smoothstep(.05,.30,px)); }
// How much of the snow stays on roads (road) and walks. Near by it lies in patches as everywhere (snowOn of the engine); from afar, and a good part of it on the small streets, it is their mean: patches smaller than a point of the screen are black shreds.
float roadSnow(vec2 q, Road w, float px){ float f=fract(w.lane), k=w.lane>=0.?mix(.10+.14*fbm3(q*.4),mix(.14,.98,smoothstep(1.0,.15,w.edge))+.15*smoothstep(.16,.03,min(f,1.-f))*(1.-smoothstep(.5,1.5,px)),smoothstep(-1.,6.,w.out_)):w.mid>.5?.10+.14*fbm3(q*.4):.20+.22*fbm3(q*.4); return k; }
float walkSnow(vec2 q){ return .24+.20*fbm3(q*.23); }
float cover(vec2 p, float k, float px, float calm){ k=(k+.26*uPile*(1.-k))*uSnow*1.35; if(k<.01) return 0.; float n=fbm3(p*.42+3.)*.95+.10*vn(p*3.7); return mix(smoothstep(n-.13,n+.13,k),smoothstep(.17,.74,k),max(calm,smoothstep(.10,.55,px))); }
void snowy(inout Surf s, float k){ gSnow=0.; s.alb=mix(s.alb,SNOW*(.93+.07*s.ao),k); s.rough=mix(s.rough,.95,k); s.spec*=1.-.8*k; }      // what lit() does with snow, for a cover that is known already
// water on roads and walks. th: how rare the puddles are, film: how wet the rest is
vec3 wetRoad(vec3 c, vec3 P, vec2 q, float edge, float th, float hard, float film, float px){ float n=fbm3(q*.17+3.)+.16*(vn(q*1.9)-.5)+(edge<1.6?.05*smoothstep(1.4,.2,edge):0.); th=mix(.80,th,uWet); return wetMirror(c,P,smoothstep(th,th+.045,n)*uWet*mix(.15,1.,hard),uWet*mix(.10,1.,hard)*film,px); }
`;
