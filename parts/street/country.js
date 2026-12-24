// The land behind the suburb up to the horizon (country.py makes it): hills with fields in several shades, separate woods, and the two big roads that run on until the haze takes them.
import { HEAD, LIGHT, HAZE } from '../../engine/glsl.js?v=aa56b5fa';
import { SITE } from './look.js?v=aa56b5fa';
import { ROADS } from './roads.js?v=aa56b5fa';

// the coarse shadow map ends at the edge of the disc; without this its last row would be drawn out over the fields as long dark stripes
const OPEN = LIGHT.replace('return texture(uShadowFar,q);', 'return any(greaterThan(abs(q.xy-.5),vec2(.498)))?1.:texture(uShadowFar,q);');
// the picture of the land, 8800 m wide. r: trees, g: tone of the field, 0 fresh green, 1/3 yellow green, 2/3 straw, 1 earth, a little different in every field
export const FIELDS = `
// by night the eye sees hardly any colour in the open land
vec3 duskly(vec3 c, float k){ return mix(c,dot(c,vec3(.3,.6,.1))*vec3(.80,1.05,1.05)*k,.8*uNight); }
uniform sampler2D uLand;
vec4 landAt(vec2 p){ return texture(uLand,p/8800.+.5); }
vec3 field(vec2 p, vec4 m, float px){ float t=m.g*3., lot=.5+.5*sin(m.g*21.), a=lot*6.283; vec3 c=t<1.?mix(vec3(.105,.150,.024),vec3(.205,.205,.042),t):t<2.?mix(vec3(.205,.205,.042),vec3(.325,.268,.098),t-1.):mix(vec3(.325,.268,.098),vec3(.365,.225,.115),t-2.);
  float s=dot(p,vec2(cos(a),sin(a))), rows=(vn(vec2(s*.22,dot(p,vec2(-sin(a),cos(a)))*.006))-.5)*(1.-smoothstep(1.5,5.,px)); c*=(.74+.50*lot)*(.82+.40*fbm3(p*.011))*(1.+.22*rows);
  if(uFall>.002) c=mix(c,dot(c,vec3(.3,.6,.1))*vec3(1.55,1.2,.45),.45*uFall); c=duskly(c,.52); return c*(1.-.50*smoothstep(.02,.45,m.r)); }      // darker beside the trees
// light and dark parts of the woods, by the place and not by the row of trees: they run on from row to row, else the rows show as bands
float groves(vec2 p){ return .50+.62*smoothstep(.25,.65,fbm3(p*.0085+9.))+.40*(vn(p*.024)-.5); }
const vec3 LEAF0=vec3(.024,.034,.010), LEAF1=vec3(.062,.074,.017), NEEDLE=vec3(.013,.025,.013);
// the tops of the woods from above, seen between the rows of trees
vec3 canopy(vec2 p, float px){ vec3 t=cell(p/9.5); float k=smoothstep(3.,9.,px); vec3 l=mix(LEAF0,LEAF1,mix(t.z,.4,k))*mix(1.15-1.0*t.x,.62,k)*groves(p); l=duskly(l,.8); if(uFall>.002) l=mix(l,dot(l,vec3(.3,.6,.1))*vec3(4.4,2.7,.38),.8*uFall); l=mix(l,vec3(.070,.058,.046),uBare*.9); return mix(l,SNOW*.92,uSnow*.13); }
`;

const HILL_V = HEAD + `in vec3 position; in vec4 aN; out vec3 vP, vN; void main(){ vP=position; vN=aN.xyz; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;
const HILL_F = HEAD + OPEN + SITE + ROADS + HAZE + FIELDS + `
in vec3 vP, vN; out vec4 o; float band(float x, float a, float b, float p){ return clamp((min(x+p*.5,b)-max(x-p*.5,a))/p,0.,1.); }      // how much of a point p wide lies between a and b
void main(){ vec3 N=normalize(vN); vec2 p=vP.xz; vec4 m=landAt(p); float w=smoothstep(.40,.62,m.r), k0=length(fwidth(p)), tr=.25; vec3 c=field(p,m,k0), e=vec3(0); THING(T_FIELD) DYE(c)
  if(w>.002){ vec3 f=canopy(p,k0); THING(T_WOOD) DYE(f) c=mix(c,f,w); }
  gSnow=1.1*(1.-w);
  vec2 q=siteUV(vP), pq=fwidth(q), d=farRoads(q), g=vec2(fwidth(d.x),fwidth(d.y))+.01; bool A=abs(d.x)-uRoad.y<abs(d.y)-uRoad.w; float x=A?d.x:d.y, h=A?uRoad.y:uRoad.w, k=A?g.x:g.y, a=abs(x);
  if(a<h+14.+k){ float al=A?q.x:q.y, town=1.-smoothstep(1250.,1900.,abs(al)), trees=band(a,h+(x>0.?6.5:4.),h+(x>0.?12.:9.5),k)*mix(smoothstep(.75,.35,vn(vec2(al*.16,x>0.?3.:9.))),.55,smoothstep(3.,9.,length(pq))); c=mix(c,vec3(.030,.045,.015),trees*.85*(1.-uSnow*.4));      // rows of trees, then the walks with the cycle track, then the asphalt with its median; out in the country the walks end
    float walk=band(x,-h-4.*town,h+6.5*town,k), red=band(x,h+1.9,h+4.1,k)*town, road=band(a,0.,h,k), green=A?0.:band(a,0.,uAve.x,k); vec3 s=mix(mix(vec3(.40,.38,.35),vec3(.240,.078,.049),red/max(walk,.01)),vec3(.077),road/max(walk,.01)); s=mix(s,vec3(.07,.10,.035),green/max(walk,.01));
    if(uSnow>.002) s=mix(s*(1.-.26*uSnow),SNOW,uSnow*mix(.46,mix(.10,.98,green/max(road,.01)),road/max(walk,.01))); c=mix(c,s,walk); gSnow*=1.-walk; tr*=1.-walk;
    float on=uLampOn*smoothstep(1900.,1000.,abs(al)); if(on>.003) e=c*vec3(1.,.60,.29)*.26*on*band(x,-h-6.,h+8.,k); }      // the light of the lamps on the road gets fainter and ends; the lamps themselves are points (night.js)
  o=vec4(haze(lit(vP,Surf(c,N,1.,0.,1.,tr,e)),vP),1.); }`;

// the woods: rows of tree tops one behind another, two rows of crowns on each. aT: metres along the row, height of the trees, a number for the row, 0 the foot 1 the top
const WOOD_V = HEAD + `in vec3 position; in vec4 aT; out vec3 vP; out vec3 vT; flat out float vI; void main(){ vP=position; vP.y+=aT.w*aT.y*1.08-1.5; vT=vec3(aT.x,aT.w*aT.y*1.08-1.5,aT.y); vI=aT.z; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
const WOOD_F = HEAD + OPEN + HAZE + FIELDS + `
in vec3 vP; in vec3 vT; flat in float vI; out vec4 o;
float crowns(float s, float w, float k, out float id, out float side){ float t=s/w, i=floor(t), f=t-i, best=0.; id=0.; side=0.; for(int j=-1;j<=1;j++){ float a=i+float(j), h=h1(vec2(a,k)), c=float(j)+.5+(h-.5)*.6, d=(f-c)/(.60+.35*h1(vec2(a,k+3.))); float y=(.66+.34*h)*(fract(h*7.)>.80?1.12-1.15*abs(d):sqrt(max(1.-d*d*.85,0.))); if(y>best){ best=y; id=h; side=d; } } return best; }
void main(){ float s=vT.x, y=vT.y, H=vT.z, px=fwidth(vT.y)+.02, id, i2, x, x2, wave=fbm3(vec2(s*.013,vI*31.)), a=crowns(s,8.5,vI*97.,id,x)*(.72+.42*wave)*H, b=crowns(s+4.,7.,vI*61.+1.,i2,x2)*(.38+.34*wave)*H; if(y<b||b>a){ a=b; id=i2; x=x2; }
  float leaf=(vn(vec2(s*.85,y*.95+vI*50.))-.5)*(1.-smoothstep(.5,1.6,px)); if(a+leaf*1.6<y) discard; float up=clamp(y/max(a,1.),0.,1.), pine=step(.80,fract(id*7.)); vec2 R=normalize(vP.xz); if(dot(R,cameraPosition.xz-vP.xz)>0.) R=-R;      // R: away from the eye
  vec3 N=normalize(vec3(-R.x,0.,-R.y)*.55+vec3(-R.y,0.,R.x)*x*.75+vec3(0.,.15+.95*up*up,0.)), c=mix(mix(LEAF0,LEAF1,fract(id*3.7)),NEEDLE,pine)*(.40+.80*up*up)*(1.+1.1*leaf)*groves(vP.xz); THING(T_WOOD) DYE(c)
  c=duskly(c,.8); if(uFall>.002) c=mix(c,dot(c,vec3(.3,.6,.1))*mix(vec3(5.0,3.7,.48),vec3(4.4,1.75,.26),id),.80*uFall*(1.-pine)); c=mix(c,vec3(.074,.060,.047)*(.7+.6*id),uBare*.9*(1.-pine)); c=mix(c,SNOW*.92,uSnow*(.03+.17*up*up)); gSnow=0.;
  o=vec4(haze(
#ifdef LITE
    litMatte(vP,N,c,mix(.45,1.,up))
#else
    lit(vP,Surf(c,N,1.,0.,mix(.45,1.,up),.35,vec3(0)))
#endif
    ,vP),1.); }`;

// the rows as country.py packs them: four lists of steps. Number of the ray * 20, radius * 5, height of the ground * 40, height of the trees in % (+ 1000: a new row, + 2000: not in the light version)
function tops({ T, lite, site }, a) {
  const P = [], A = [], I = []; const m = a.length / 4, at = [0, 0, 0, 0]; let s = 0, id = 0, n = 0, x0 = 0, z0 = 0;
  for (let i = 0; i < m; i++) { for (let k = 0; k < 4; k++) at[k] += a[k * m + i];
    const w = at[0] / 20 / 480 * 2 * Math.PI - site.yaw, x = Math.cos(w) * at[1] / 5, z = Math.sin(w) * at[1] / 5, f = at[3], first = f % 2000 >= 1000, h = f % 1000 / 100 * 19; if (lite && f >= 2000) continue; if (first) { s = i * 15.1 % 911; id = i * .618 % 1; } else s += Math.hypot(x - x0, z - z0); x0 = x; z0 = z;
    for (const t of [0, 1]) { P.push(x, at[2] / 40, z); A.push(s, h, id, t); } if (!first) I.push(n - 2, n, n + 1, n - 2, n + 1, n - 1); n += 2; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aT', new T.Float32BufferAttribute(A, 4)); g.setIndex(I); return g; }

export function country(core, pack, common) {
  const { T, main, refl, mk } = core, two = { side: T.DoubleSide };
  core.add(pack.geo('hills'), mk(HILL_V, HILL_F, common, two), [main, refl], 5); core.add(tops(core, pack.arr('woods')), mk(WOOD_V, WOOD_F, { uLand: common.uLand }, two), [main, refl], 1);
}
