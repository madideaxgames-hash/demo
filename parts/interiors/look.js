// What the rooms look like: floors, walls, tiles, slats, stone, and how the baked light gets on them and on the furniture. Used by cut.js (the storey from above) and room.js (the walk).
import { HEAD, LIGHT } from '../../engine/glsl.js?v=d5f84a43';
import { SURFACE as THEIRS } from '../furniture/look.js?v=d5f84a43';
// where a surface looks straight into the eye, 1 - nv may be a hair under zero, and its power is then no number: a black dot
const SURFACE = THEIRS.replace(/pow\(1\.-nv,/g, 'pow(max(1.-nv,0.),');
import { FINISH_GLSL } from './finish.js?v=d5f84a43';
import { AIRS, PARTS } from './data.js?v=d5f84a43';

export const EVE = 'vec3(1.,.745,.49)';        // the colour of the lamps
export const STEADY = 'vec3(1.,.86,.70)';     // in rooms without a window: they burn all day, the eye takes them for white

// the parts of the baked light -> one picture for the light of this moment. Drawn again only when the light or the finish changes. rgb: light in the closed room; a: how open to the sky when the storey is cut
export const DEVELOP = `precision highp float; precision highp int; uniform sampler2D uSheet; uniform vec4 uParts[${PARTS.length}]; uniform vec3 uStrip[3], uFm, uWc, uHue; uniform vec2 uAlb; uniform float uDayK, uLampA, uLampB; out vec4 o;
#ifdef DAYMAP
// the mean colour of the city on each side (room.js); the eye gets used to the blue of the sky
uniform sampler2D uDay; uniform float uMix; vec3 side(int i){ vec3 c=mix(texelFetch(uDay,ivec2(i,0),0).rgb,texelFetch(uDay,ivec2(i,1),0).rgb,uMix); return mix(vec3(dot(c,vec3(.25,.6,.15))),c,.42)*vec3(1.04,1.,.95); }
#else
uniform vec3 uSide[4]; vec3 side(int i){ return uSide[i]; }
#endif
float part(int i){ vec4 q=uParts[i]; if(q.z<=0.) return 0.; float v=texelFetch(uSheet,ivec2(gl_FragCoord.xy)+ivec2(q.xy),0).r; return v*v*v*q.z; }
// another floor and other walls give more or less light back
vec3 tint(float f, float w){ return (1.-f*uAlb.x)/max(1.-f*uFm,.05)*(1.-w*uAlb.y)/max(1.-w*uWc,.05); }
void main(){ vec3 d=side(0)*part(0)+side(1)*part(1)+side(2)*part(2)+side(3)*part(3)+uStrip[0]*part(4)+uStrip[1]*part(5)+uStrip[2]*part(6); float f=min(part(10),.95), w=min(part(11),.95), g=min(part(12),.95), h=min(part(13),.95);
  o=vec4(d*uDayK*tint(f,w)+(${EVE}*part(7)*uLampA+${STEADY}*part(8)*uLampB)*uHue*tint(g,h),part(9)); }`;

// the light at a place in the air of a room, for a face that looks along n: six numbers at every point of a grid
export const AIR = `
uniform sampler2D uMap; uniform vec2 uMapSize; uniform vec4 uAir[${AIRS * 2}]; uniform int uDark, uBalcony;
vec4 airAt(vec4 A, vec4 B, vec2 u, float l, float s){ return textureLod(uMap,(B.xy+vec2(l*B.z+u.x*(B.z-1.)+.5,s*B.w+u.y*(B.w-1.)+.5))/uMapSize,0.); }
vec4 air(int r, vec3 p, vec3 n){ vec4 A=uAir[r*2], B=uAir[r*2+1]; vec2 u=clamp((p.xz-A.xy)/(A.zw-A.xy),0.,1.); float y=clamp((p.y-.2)*2.,0.,5.), l=min(floor(y),4.); y-=l; vec3 w=n*n, s=vec3(n.x>0.?0.:1.,n.y>0.?2.:3.,n.z>0.?4.:5.);
  return mix(airAt(A,B,u,l,s.x)*w.x+airAt(A,B,u,l,s.y)*w.y+airAt(A,B,u,l,s.z)*w.z, airAt(A,B,u,l+1.,s.x)*w.x+airAt(A,B,u,l+1.,s.y)*w.y+airAt(A,B,u,l+1.,s.z)*w.z, y); }
bool noWindow(int r){ return ((uDark>>r)&1)==1; }
`;

// s: metres along the surface, m: MAT of shell.py, r: room; returns colour, roughness, shine, a height for the normal
export const SKIN = `
struct Skin { vec3 c; float rough, spec, h; };
float ign(){ return fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))); }
vec3 slab(vec2 s, vec2 size, float shift, vec3 a, vec3 b, float px, out float id, out float e){ vec2 g=s/size; g.x+=shift*mod(floor(g.y),2.); vec2 c=floor(g), j=(.5-abs(fract(g)-.5))*size; id=h1(c+7.); e=joint(min(j.x,j.y),.0011,px); float n=fbm3(s*1.3+id*30.), f=fbm3(s*7.+id*11.); return mix(a*(.93+.06*id)*(.90+.15*n+.07*f),b,e); }
Skin skin(int m, vec2 s, int r, float px){ THING(m==0||m==17?T_PAPER:m==1||m==15||m==16||m==9?T_CEILING:m==2||m==20?T_FLOOR:m==3||m==4?T_TILE:m==5||m==7||m==18?T_PANEL:m==6||m==8?T_STONE:m==14||m==21?T_DECK:-1) s*=SIZE; px*=SIZE; Skin k=Skin(vec3(.8),.9,.12,0.); float fine=1.-smoothstep(.0015,.008,px), dum=0., sp=0.;
  if(m==0||m==17){ k.c=(m==0?uWc:vec3(.70,.68,.64))*(.985+.03*vn(s*2.1)+.016*(vn(s*38.)-.5)*fine); k.h=vn(s*210.)*.00016*fine; k.rough=.86; }
  else if(m==1||m==15||m==16){ k.c=m==1?vec3(.86,.85,.83):vec3(.80,.79,.77); k.spec=.08; }
  else if(m==2){ vec2 q; k.c=floorOf(s,px,q,k.h); k.rough=q.x; k.spec=q.y; }
  else if(m==3){ float id,e; k.c=slab(s,vec2(.6),0.,vec3(.47,.44,.395),vec3(.30,.28,.25),px,id,e); k.rough=.24; k.spec=.7; k.h=-e*.0007; }
  else if(m==4){ float id,e; k.c=slab(s,vec2(1.2,.6),0.,vec3(.62,.58,.52),vec3(.42,.39,.35),px,id,e); vec2 w=s+id*vec2(9.,5.); float v=abs(fbm(w*vec2(.7,1.5)+3.)-.47); k.c*=1.-.20*(1.-smoothstep(0.,.05+px,v))*(1.-e); k.rough=.20; k.spec=.75; k.h=-e*.0007; }
  else if(m==5){ float b=floor(s.x/.05); k.c=timber(0,vec2(s.y,s.x),vec3(.215,.118,.062)*(.88+.24*h1(vec2(b,3.))),b*1.7,px,k.h,k.rough,sp); k.rough=.55; k.spec=.35; }
  else if(m==6){ float i=floor(s.x/1.25); k.c=stone(1,s*vec2(.55,.45),vec3(.60,.53,.44),i,px,k.h,k.rough,k.spec); k.rough=.42; k.spec=.5; }
  else if(m==7){ float i=floor(s.x/.62); k.c=timber(0,vec2(s.y,s.x),vec3(.27,.155,.085)*(.94+.12*h1(vec2(i,1.))),i*3.1,px,k.h,k.rough,sp); k.spec=.4; }
  else if(m==8){ k.c=stone(2,s*.9+3.,vec3(.76,.74,.70),2.,px,k.h,k.rough,k.spec); }
  else if(m==9){ k.c=vec3(.76,.745,.71); k.rough=.42; k.spec=.45; }
  else if(m==10){ k.c=vec3(.115,.072,.040); k.rough=.38; k.spec=1.; }
  else if(m==13){ k.c=vec3(.042,.037,.032); k.spec=0.; }
  else if(m==14){ float id,e; k.c=slab(s,vec2(.9,.45),.5,vec3(.52,.48,.42),vec3(.24,.22,.20),px,id,e); k.rough=.7; k.spec=.3; k.h=-e*.001; }
  else if(m==18){ vec2 q=vec2(s.y,s.x); k.c=timber(0,q,vec3(.235,.135,.075),floor(s.x/8.)+4.,px,k.h,k.rough,sp); k.spec=.4; float j=joint(abs(s.y-1.02)<.0?1.:abs(s.y-2.06),.0016,px); k.c*=1.-.5*j; }
  // the public storeys, the same whatever the flats are laid with: long oak boards inside the glass, outside the slabs of the terrace as the towers lay them
  else if(m==20){ vec2 g=vec2(s.x/2.6,s.y/.22); float row=floor(g.y); g.x+=h1(vec2(row,5.))*7.; float id=h1(vec2(floor(g.x),row)); vec2 j=.5-abs(fract(g)-.5); k.rough=.4; k.c=board(s,id,min(j.x*2.6,j.y*.22),vec3(.345,.212,.115),vec3(.455,.298,.172),px,k.h,k.rough); k.spec=.5; }
  else if(m==21){ float id,e; k.c=slab(s,vec2(.9,.6),.5,vec3(.60,.57,.52),vec3(.36,.34,.31),px,id,e); vec2 g=s/vec2(.9,.6); g.x+=.5*mod(floor(g.y),2.); g=(.5-abs(fract(g)-.5))*vec2(.9,.6); k.c*=1.-.40*(1.-smoothstep(.004,.008+px*.6,min(g.x,g.y)))*(1.-smoothstep(.015,.07,px)); k.rough=.66; k.spec=.3; k.h=-e*.001; }

#ifdef PAINT
  gFree=m==2?uFirst.x:m==0?uFirst.y:1.;
#endif
  PIC(k.c,s) if(PICKED) k.h=0.; DYE(k.c) GLOSS(k.rough,k.spec) return k; }
`;
// lamps in rooms without a window burn all day: the furniture asks gLamp instead of the hour
export const LAMPS = `float gLamp=0.;
#define uLampOn gLamp
`;
export { HEAD, LIGHT, SURFACE, FINISH_GLSL };
