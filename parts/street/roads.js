// The big roads as a formula, so that they look the same everywhere: on the fine ground (look.js), in the surroundings and on the hills behind them (ring.js).
// Needs HEAD, LIGHT and SITE before it.
export const ROADS = `
uniform vec4 uRoad; uniform vec2 uAve; uniform float uBend[35];      // uRoad: middle v and half width of the main road, middle u and half width of the avenue; uAve: half of the median, width of a lane; uBend: the middle of the avenue every 62.5 m from v = -1062.5
// metres from the middle of the main road and of the avenue, to the right positive: up to 1000 m ...
vec2 bigRoads(vec2 q){ float k=clamp(q.y/62.5+17.,1.,32.999), f=k-floor(k); int i=int(k); float p0=uBend[i-1], p1=uBend[i], p2=uBend[i+1], p3=uBend[i+2], b=p2-p0, c=2.*p0-5.*p1+4.*p2-p3, d=3.*(p1-p2)+p3-p0, s=.5*(b+f*(2.*c+3.*f*d))/62.5; return vec2(q.y-uRoad.x,(q.x-p1-.5*f*(b+f*(c+f*d)))/sqrt(1.+s*s)); }
// ... and behind that, where both go on over the hills in long soft bends
vec2 farRoads(vec2 q){ vec2 t=max(abs(q)-1000.,0.); bool S=q.y>0.; float a=q.x>0.?70.:-90., k=t.x/620., s=a*sin(k)/620., x=(q.y-uRoad.x-a*(1.-cos(k)))*inversesqrt(1.+s*s);
  a=S?-80.:60.; k=t.y/560.; s=(S?uBend[34]-uBend[33]:uBend[0]-uBend[1])/62.5; float u=(S?uBend[33]:uBend[1])+s*(abs(q.y)-1000.)+a*(1.-cos(k)); s+=a*sin(k)/560.; return vec2(x,(q.x-u)*inversesqrt(1.+s*s)); }
struct Road { float lane, edge, mid, al; };      // lane: place across the lanes, 0 the middle, 1 between them (-1: a small street); edge: metres to the kerb; mid: 1 on the crossroads; al: metres along the road
Road roadAt(vec2 q){ vec2 d=abs(bigRoads(q)); bool A=d.x<uRoad.y, B=d.y<uRoad.w; Road w=Road(-1.,9.,0.,q.y); if(A&&B) w.mid=1.; else if(A){ w.lane=d.x/uAve.y; w.edge=uRoad.y-d.x; w.al=q.x; } else if(B){ w.lane=(d.y-uAve.x)/uAve.y; w.edge=uRoad.w-d.y; } return w; }
vec3 asphalt(vec2 q, Road w, float px, out float r){ float patchy=fbm3(q*.09), wheel=0.;
  if(w.lane>=0.){ float f=fract(w.lane), s=(vn(vec2(w.al*.05,floor(w.lane)*5.))-.5)*.07, d=min(abs(f-.24-s),abs(f-.76-s)); wheel=mix(smoothstep(.13,.03,d)*(.5+.5*fbm3(vec2(w.al*.06,w.lane*3.))),.23,smoothstep(.6,1.8,px)); }
  vec3 c=mix(vec3(.066,.067,.071),vec3(.092,.091,.091),clamp(patchy*1.5-.25,0.,1.)); c*=1.-.17*wheel+.05*(fbm3(vec2(w.al*.7,(w.lane>=0.?w.lane:q.x)*2.))-.45); r=mix(.93,.74,wheel); return c; }
// How much of the snow stays on roads (road) and walks. Near by it lies in patches as everywhere (snowOn of the engine); from afar, and a good part of it on the small streets, it is their mean: patches smaller than a point of the screen are black shreds.
float roadSnow(vec2 q, Road w, float px){ float f=fract(w.lane), k=w.lane>=0.?mix(.14,.98,smoothstep(1.0,.15,w.edge))+.15*smoothstep(.16,.03,min(f,1.-f))*(1.-smoothstep(.5,1.5,px)):w.mid>.5?.10+.14*fbm3(q*.4):.20+.22*fbm3(q*.4); return k; }
float walkSnow(vec2 q){ return .24+.20*fbm3(q*.23); }
float cover(vec2 p, float k, float px, float calm){ k=(k+.26*uPile*(1.-k))*uSnow*1.35; if(k<.01) return 0.; float n=fbm3(p*.42+3.)*.95+.10*vn(p*3.7); return mix(smoothstep(n-.13,n+.13,k),smoothstep(.17,.74,k),max(calm,smoothstep(.10,.55,px))); }
void snowy(inout Surf s, float k){ gSnow=0.; s.alb=mix(s.alb,SNOW*(.93+.07*s.ao),k); s.rough=mix(s.rough,.95,k); s.spec*=1.-.8*k; }      // what lit() does with snow, for a cover that is known already
// water on roads and walks. th: how rare the puddles are, film: how wet the rest is
vec3 wetRoad(vec3 c, vec3 P, vec2 q, float edge, float th, float hard, float film, float px){ float n=fbm3(q*.17+3.)+.16*(vn(q*1.9)-.5)+(edge<1.6?.05*smoothstep(1.4,.2,edge):0.); th=mix(.80,th,uWet); return wetMirror(c,P,smoothstep(th,th+.045,n)*uWet*mix(.15,1.,hard),uWet*mix(.10,1.,hard)*film,px); }
`;
