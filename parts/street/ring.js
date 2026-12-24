// The surroundings, drawn as cheaply as they can be: ground, streets, houses (boxes.js), the lamps as spots of light.
import { HEAD, LIGHT, HAZE } from '../../engine/glsl.js?v=d5f84a43';
import { TURF, SITE, WATER_F } from './look.js?v=d5f84a43';
import { ROADS } from './roads.js?v=d5f84a43';
import { BOX_V, BOX_F, BOX_SHADOW_V, boxShape } from './boxes.js?v=d5f84a43';
import { country, FIELDS } from './country.js?v=d5f84a43';
import { SPARK_V, SPARK_F } from './night.js?v=d5f84a43';
import { under } from './index.js?v=d5f84a43';
const v = x => ({ value: x });

const LAND_V = HEAD + `in vec3 position; in vec4 aN, aC; uniform float uLift; out vec3 vP; flat out int vK; out vec2 vT; void main(){ vP=position; vK=int(aN.w+.5); vT=aC.ra; vec4 v=viewMatrix*vec4(position,1.); v.xyz*=1.-uLift; gl_Position=projectionMatrix*v; }`;
const LAND_F = HEAD + LIGHT + SITE + TURF + ROADS + HAZE + FIELDS + `
uniform sampler2D uCover; in vec3 vP; flat in int vK; out vec4 o; float line(float d, float w, float px){ return clamp((w-d)/px+.5,0.,1.)*min(1.,2.*w/px); }
void main(){ vec2 q=siteUV(vP), pq=fwidth(q); float px=max(length(dFdx(q)),length(dFdy(q))), r=1., sp=.05, tr=.3; vec4 m=texture(uCover,vP.xz/2048.+.5); vec3 c;
#ifdef LAWN      // the land and the streets are two shaders: the land fills most of the picture and must not carry the code of the roads
  THING(T_LAWN) c=turf(q*SIZE,max(px,.05)*SIZE,vec3(1)); PIC(c,FLOOR(q)) c*=.80+.36*fbm3(q*.021+4.); c*=mix(1.,.80+.40*vn(q*.11),m.g*.8);      // lawns, no two gardens of quite the same green
    c=mix(c,vec3(.032,.050,.016),m.r*.88); c*=1.-.25*m.g*smoothstep(.2,.0,abs(m.b-.4));      // hedges between the gardens and the dark ground of the woods come from the picture (ring.py, cover)
    if(uFall>.002) c=mix(c,dot(c,vec3(.3,.6,.1))*vec3(1.9,1.25,.34),(.35+.4*m.r)*uFall); gSnow=1.05; DYE(c) float R=length(vP.xz); if(R>560.){ vec4 f=landAt(vP.xz); float w=smoothstep(.40,.62,f.r), k=smoothstep(860.,900.,R)*(1.-w); vec3 fc=field(vP.xz,f,px); if(k>.5) THING(T_FIELD) DYE(fc) c=mix(c,fc,k); if(w>.002){ vec3 wc=canopy(vP.xz,px); THING(T_WOOD) DYE(wc) c=mix(c,wc,w); } gSnow*=1.-w; }      // the forest, and the first fields at its edge
  o=vec4(haze(lit(vP,Surf(c,vec3(0,1,0),r,sp,1.,tr,vec3(0))),vP),1.); }
#else
  if(vK==7){ tr=0.; c=mix(vec3(.05,.08,.024),vec3(.10,.13,.05),fbm3(q*.11)); r=.86; sp=.25; THING(T_LAKE) }
  Surf s=Surf(c,vec3(0,1,0),r,sp,1.,tr,vec3(0)); gSnow=1.08; float edge=9.;
  if(vK<6){       // roads and walks by the same formulas as on the fine ground, so that no edge is seen between them
    Road w=Road(-1.,9.,0.,q.y,0.,99.); vec2 lean; if(vK<=1) w=roadAt(q); edge=w.edge; s.trans=0.; s.spec=.3; s.rough=.8; THING(vK==0?T_ASPHALT:vK==1?T_LINE:vK==5?T_CYCLE:T_PAVING)
    if(vK==0){ s.alb=asphalt(q,w,px,s.rough,lean); PIC(s.alb,FLOOR(q)) DYE(s.alb)
      if(w.lane>=0.&&dot(vP.xz,vP.xz)>220900.){ float a=w.lane*uAve.y, p=abs(q.y-uRoad.x)<9.?pq.y:pq.x; s.alb=mix(s.alb,vec3(.62),line(abs(a-uAve.y-.05),.06,p)*mix(step(fract(w.al/8.),.375),.375,smoothstep(.4,2.,px))+(abs(q.y-uRoad.x)<9.?line(abs(a-.14),.06,p):0.)); } }      // the paint behind 470 m, where there are no faces for it any more
    else { s.alb=vK==1?vec3(.63,.63,.61):vK==5?vec3(.245,.080,.050)*(.90+.18*fbm3(q*.7)):vec3(.405,.385,.355)*(.94+.10*fbm3(q*1.7)); PIC(s.alb,FLOOR(q)) DYE(s.alb) } GLOSS(s.rough,s.spec)
    s.alb*=1.-.25*m.r; if(uFall>.002) s.alb=litter(s.alb,q,vK==0?.03+.30*smoothstep(1.3,.1,edge):vK==1?.02:.07,px);
    if(uSnow>.002){ s.alb*=1.-.26*uSnow; s.rough=mix(s.rough,.45,uSnow*.6); s.spec=1.; snowy(s,cover(vP.xz,vK<=1?roadSnow(q,w,px)*(vK==1?.5:1.):walkSnow(q),px,vK==0&&w.lane<0.&&w.mid<.5?.6:0.)); } }
  vec3 l=lit(vP,s); if(uWet>.004&&vK<6) l=wetRoad(l,vP,q,edge,vK<=1?.500:.56,1.,1.,px);
  o=vec4(haze(l,vP),1.); }
#endif`;

export async function buildRing(core, pack, { near, far, common, R }) {
  const { T, main, refl, ground, shFar, mk } = core, mip = { minFilter: T.LinearMipmapLinearFilter, generateMipmaps: true }, [cover, light, fields] = await Promise.all([core.texture('street_cover.webp', mip), core.texture('street_light.webp'), core.texture('street_country.webp', { ...mip, anisotropy: 4 })]);
  core.setRing(R, light); const land = { ...common, uCover: v(cover), uLand: v(fields) }, lift = x => mk(LAND_V, LAND_F, { ...land, uLift: v(x) });
  core.add(pack.geo('ringland'), core.def({ LAWN: 1 }, lift(0)), [main, refl, ground], 2); core.add(pack.geo('ringroad'), lift(.0008), [main, ground], 3); core.add(pack.geo('ringmarks'), lift(.0012), main, 4); if (pack.ponds) core.add(pack.geo('ringwater'), mk(LAND_V, WATER_F, { ...common, uLift: v(0) }), main, 4);
  const sectors = pack.sectors.map((b, i) => { const g = pack.geo('f' + i); core.add(g, far, core.lite ? main : [main, refl]); core.add(g, core.plainDepth, shFar); const x = new T.Box3(new T.Vector3(b[0] - b[3], b[1] - b[4], b[2] - b[5]), new T.Vector3(b[0] + b[3], b[1] + b[4], b[2] + b[5])); return { o: g.userData.objs[0], r: core.lite ? null : g.userData.objs[1], b: x, rb: under(core, x) }; });
  const boxes = core.inst(boxShape(core), pack.arr('boxes'), 12, [['iA', 4, 0], ['iS', 4, 4], ['iC', 4, 8]]); core.add(boxes, mk(BOX_V, BOX_F), main, 1); core.add(boxes, mk(BOX_SHADOW_V, HEAD + 'out vec4 o; void main(){ o=vec4(1.); }'), shFar);
  country(core, pack, land);
  // the lamps out here as points: streets of the suburb, the two big roads into the country, hamlets, towns on the last hills
  const px = v(.001), a = pack.arr('sparks'), n = a.length / 4, d = new Float32Array(n * 8), look = [[.75, 1.9, 1.0, .46], [1.0, 2.2, 1.18, .56], [.70, 1.2, .65, .31], [1.2, 1.15, .64, .32]];
  for (let i = 0; i < n; i++) { const k = a[i * 4 + 3], [size, ...c] = look[Math.floor(k / 100)], f = k % 100 / 50; d.set([a[i * 4] / 6, a[i * 4 + 1] / 20, a[i * 4 + 2] / 6, size, c[0] * f, c[1] * f, c[2] * f, 1], i * 8); }
  core.add(core.inst(core.quad, d, 8, [['iA', 4, 0], ['iC', 4, 4]]), mk(SPARK_V, SPARK_F, { uPx: px }, { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendEquation: T.AddEquation }), main, 20);
  return (dt, cam) => { px.value = 2 * Math.tan(cam.fov * Math.PI / 360) / core.pipe.size.y; for (const s of sectors) { s.o.visible = core.frustum.intersectsBox(s.b); if (s.r) s.r.visible = core.frustum.intersectsBox(s.rb); } };
}
