// Everything that grows. A plant is one list of pieces (leaf cards, blades, branches) with a rank 0..1; the further away a copy stands, the shorter the first part
// of the list that is drawn, and the pieces that stay get larger in the same measure (uPl, keep in the shader). So there are no levels that could jump:
// the lists of triangles below (levels) only leave out what the shader has already shrunk to nothing.
import * as T from '../../vendor/three.module.js?v=d5f84a43';
import { HEAD, LIGHT } from '../../engine/glsl.js?v=d5f84a43';

const { sin, cos, PI, max, min, hypot, round, sqrt, floor, abs, exp } = Math, mix = (a, b, t) => a + (b - a) * t, sat = x => min(max(x, 0), 1);
export const random = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const l = hypot(...a) || 1; return a.map(x => x / l); };

// ---- colours. Every kind: dark leaf + what the cold does (1 the leaves fall, 0 evergreen, .5 it dries to straw), light leaf + how much light comes through,
// two colours of the autumn + number of the bark, flower: 1 petals (gone in autumn)
const K = (name, dark, light, a, b, cold = 1, through = 1, bark = 0, flower = 0) => ({ name, v: [[...dark, cold], [...light, through], [...a, bark], [...b, flower]] }), STRAW = [[.40, .29, .12], [.52, .40, .19]];
export const KINDS = [
  K('lime', [0.030, 0.043, 0.016], [0.108, 0.130, 0.038], [.50, .32, .040], [.46, .17, .022], 1, 1, 0), K('light', [0.034, 0.048, 0.018], [0.120, 0.147, 0.045], [.52, .37, .060], [.50, .28, .036], 1, 1, 1), K('birch', [0.036, 0.048, 0.020], [0.122, 0.142, 0.052], [.52, .40, .085], [.48, .31, .045], 1, 1, 2),
  K('pine', [0.018, 0.035, 0.022], [0.052, 0.082, 0.047], [.07, .10, .035], [.13, .16, .05], 0, .45, 3), K('flower', [0.036, 0.047, 0.017], [0.130, 0.145, 0.042], [.60, .16, .030], [.42, .055, .028], 1, 1, 1), K('palm', [.052, .092, .020], [.140, .190, .040], [.10, .12, .03], [.22, .19, .05], 0, .5, 5), K('column', [0.028, 0.040, 0.015], [0.100, 0.121, 0.036], [.47, .29, .042], [.38, .19, .032], 1, .9, 4),
  K('blossom', [.62, .50, .52], [.92, .86, .84], [.6, .5, .5], [.6, .5, .5], 1, .7, 1, 1), K('shrub', [.048, .070, .020], [.132, .160, .044], [.56, .20, .04], [.40, .06, .03], 1, .7, 1), K('box', [.036, .066, .014], [.110, .150, .030], [.05, .075, .016], [.12, .15, .03], 0, .45, 1),
  K('hydra_white', [.60, .66, .50], [.93, .92, .82], [.42, .33, .20], [.50, .40, .26], .5, .5, 1, 0), K('hydra_pink', [.55, .24, .34], [.86, .55, .62], [.40, .26, .19], [.48, .33, .24], .5, .5, 1, 0), K('lavender', [.150, .085, .33], [.36, .24, .62], [.20, .17, .20], [.28, .24, .25], .5, .3, 1, 0), K('silver', [.105, .125, .075], [.235, .255, .170], [.19, .19, .13], [.24, .23, .16], 0, .4, 1),
  K('feather', [.085, .115, .030], [.240, .265, .085], ...STRAW, .5, .6, 1), K('plume', [.27, .185, .115], [.52, .40, .27], [.38, .27, .16], [.62, .48, .31], .5, .8, 1), K('sedge', [.080, .115, .050], [.200, .240, .105], [.34, .27, .12], [.44, .36, .17], .5, .5, 1), K('cover', [.040, .062, .018], [.112, .142, .040], [.20, .14, .035], [.30, .15, .04], .3, .5, 1),
  K('meadow', [.075, .110, .025], [.190, .225, .055], ...STRAW, .5, .6, 1), K('reed', [.075, .110, .030], [.205, .240, .070], ...STRAW, .5, .6, 1), K('trail', [.055, .092, .020], [.160, .205, .045], [.45, .14, .03], [.34, .06, .03], .6, .7, 1), K('lawn', [.058, .098, .014], [.150, .200, .032], [.20, .19, .045], [.26, .23, .07], .3, .5, 1),
  K('oak', [0.024, 0.036, 0.013], [0.094, 0.114, 0.033], [.44, .25, .036], [.36, .14, .022], 1, .8, 0), K('ash', [0.027, 0.039, 0.015], [0.103, 0.126, 0.036], [.52, .35, .050], [.48, .26, .032], 1, .9, 1), K('willow', [.050, .066, .024], [.146, .170, .064], [.56, .45, .10], [.50, .36, .06], 1, 1, 0)];
// the kind of the leaves of a species; its number for the first seven
const LEAF = { 7: 'oak', 8: 'ash', 10: 'willow' };
// the looks of the crowns (room.py, LOOKS): mid, olive, light, deep, burgundy, pale; a factor on the colour of the leaves, gone in autumn but for the burgundy
const TONES = [[1, 1, 1], [1.09, 1.01, .94], [1.24, 1.23, 1.08], [.72, .82, .95], [.60, .24, .80], [1.12, 1.09, 1.12]], g3 = a => `vec3(${a.map(x => x.toFixed(3)).join()})`;
// t: 2 * look + a little warmer or cooler (.95 to 1.05); h: 0 the lowest leaves, 1 the top of the crown, which is lighter and warmer: young leaves, more of the sky
export const LOW = [.64, .75, .96], TOP = [1.36, 1.24, 1.06], GOLD = [8.2, 4.9, 1.6], TONE = `const vec3 TONES[${TONES.length}]=vec3[${TONES.length}](${TONES.map(g3).join()});
vec3 tone(float t){ t=mod(t,16.); int k=int(t*.5); float w=t-2.*float(k); return (k==4?TONES[4]:mix(TONES[k],vec3(1),uFall*.8))*vec3(w,1.,2.-w); }
vec3 crown(float y, float up){ return mix(mix(${g3(LOW)},vec3(.80,.74,.78),uFall),mix(${g3(TOP)},vec3(1.04,.98,.94),uFall),smoothstep(-.9,1.1,(y-.6)*1.75+up*.6)); }      // y: part of the height of the tree
// lamps in the grass at the foot of some trees (room.py; 16 on the number t: some light, 32: much), warm light that climbs into the crown and fades on the way: y as above, up: how much the leaf looks up, ao: how open its place is, leaf: 0 wood, side: how much it looks to the lamp, which stands on one side of the stem (beside(): mostly the side of the first view, south-west, a little different for each tree)
vec2 beside(float seed){ float a=2.32+(fract(seed*43.7)-.5)*2.4; return vec2(cos(a),sin(a)); }
float foot(float t){ return floor(t/16.)*uLampOn; }
vec3 climb(float y, float up, float ao, float leaf, float side){ float q=max(1.08-y,0.); return ${g3(GOLD)}*mix(vec3(.36,.56,1.05),vec3(1),leaf)*(q*q*q*(.75-.35*up)*(.08+.92*ao*ao*ao)*mix(.22,1.,smoothstep(-.35,.85,side))*mix(1.,.25,uSnow)*mix(1.,.38,uFall)); }
`;
export const kind = n => { const i = KINDS.findIndex(k => k.name === n); if (i < 0) throw Error('no kind ' + n); return i; };

// ---- the shader
const BARE_KINDS = KINDS.reduce((m, k, i) => k.v[0][3] > .75 ? m | 1 << i : m, 0), PLANTS = 64, SWAP = { full: .86, in: 1.02, out: 1.24 }, V = `
${TONE}in vec4 aP, aO, aN, aA; in vec2 uv; in vec4 iA, iS, iC;       // aP: middle of a piece, its rank; aO: from there to the corner; aN: light normal, kind; aA: shade, number, looseness, 0 bark / .5 blade / 1 card
uniform vec4 uPl[${PLANTS * 2}]; uniform float uZoom, uWind, uSwap, uEnd[${PLANTS}]; // uEnd: metres (for a copy of scale 1) from which a picture stands for the tree, see far.js // uPl: [metres where the thinning starts, share of the large cards in the ranks, in the area, the least that stays] [height of the middle, pull, power, looseness]
#ifdef FIXED
uniform float uFixed;
#endif
#ifdef VERTEXLIT
out mediump vec3 vM, vG;
#else
out mediump vec3 vLift;
#endif
out vec3 vP, vN; out vec2 vU; out vec4 vA; out mediump vec3 vTone; flat out vec4 vS; flat out int vK;
void main(){ int pi=int(iC.a+.5)*2; vec4 a=uPl[pi], b=uPl[pi+1]; float c=cos(iA.w), s=sin(iA.w); mat3 R=mat3(c,0,-s,0,1,0,s,0,c);
  float D=distance(cameraPosition,iA.xyz+vec3(0.,b.x*iS.y,0.))*uZoom/iS.y, k=min(pow(a.x/max(D,.01),1.3),1.), last=1.;
#ifdef FIXED
  k=uFixed;
#else
  last=1.-smoothstep(${SWAP.in.toFixed(3)},${SWAP.out.toFixed(3)},D/uEnd[pi/2]);      // the picture is there already, the pieces shrink behind it
#endif
  k=max(k,a.w); bool bark=aA.w<.25, blade=aA.w>.25&&aA.w<.75; float rank=aP.w/32767., kk=bark?min(k*(1.+uBare),1.):k, g=clamp((kk*1.15-rank)/(.15*kk),0.,1.)*last;
  if(g<=0.){ gl_Position=vec4(2.,2.,2.,1.); return; }
  float m=min(k*1.07,1.), area=m<a.y?a.z*m/a.y:a.z+(1.-a.z)*(m-a.y)/max(1.-a.y,1e-3), big=bark?1.:pow(1./area,b.z); { int kd=int(aN.w+.5); if(kd==${kind('blossom')}) big=min(big,1.2); else if(kd==${kind('plume')}) big=min(big,1.2); } vec3 P=aP.xyz/2000., O=aO.xyz/8000.*g*(blade?big*big:big);
  if(!bark){ float f=clamp(1.-b.y*(big-1.),.5,1.); P=vec3(P.x*f,mix(b.x,P.y,.65+.35*f),P.z*f); }                                    // larger cards stand a little further inside: the outline stays
  vec3 p=R*((P+O)*iS.xyz); float h=max(p.y,0.), ph=iS.w*40.+iA.x*.07+iA.z*.05;
#ifndef FIXED
  float w=uWind*b.w*(1.+.8*uRain); p.xz+=vec2(sin(uTime*.8+ph)+.5*sin(uTime*1.9+ph*1.7),cos(uTime*.63+ph*1.3))*(h*h*.00022+h*aA.z*.0022)*w;
  if(!bark){ float f=uTime*(1.5+aA.y*1.4)+aA.y*50.+ph; p+=vec3(sin(f),sin(f*1.3)*.6,cos(f*.9))*.016*aA.z*w*(blade?h:1.); }
#endif
  p+=iA.xyz; vP=p; vN=normalize(R*(aN.xyz/iS.xyz)); vU=uv; vA=aA; vK=int(aN.w+.5); vS=vec4(iS.w,bark?length(O):big,iC.r,iC.g);
  vec3 up=vec3(0); float lift; { float e=uEnd[pi/2]; vTone=tone(iC.r)*(e<1e8?crown(P.y*uSwap/e,aN.y):vec3(1)); lift=foot(iC.r); if(lift>.002) up=lift*climb(P.y*uSwap/e,vN.y,aA.x,bark?0.:1.,dot(vN.xz,beside(iS.w))); }
#ifdef VERTEXLIT
  vec3 ad; float q, tr=bark?0.:.9*(((${BARE_KINDS}>>vK)&1)==1?1.-uBare:1.-uSnow);       // bare twigs and snow let no light through
  vM=lightOnly(p,vN,aA.x,tr,ad,q)*q+up;
   vG=ad;
#else
  vLift=up;
#endif
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;

// what of a card is there: x leaves, y stems. A leaf falls when the season has passed its own number
const HOLES = `uniform sampler2D uLeaf; uniform vec4 uKind[${KINDS.length * 4}];
vec2 there(vec4 t, vec4 A, vec4 S, vec4 k0, float flower){ float q=t.g*.62+A.y*.30+fract(S.x*3.1)*.08, d=k0.a>.75?smoothstep(q-.05,q+.05,uBare*1.12-.03):0.; if(flower>.5) d=max(d,smoothstep(.15+.4*t.g,.25+.5*t.g,uFall)); return vec2(t.a*(1.-d),t.b*(flower>.5?1.-smoothstep(.3,.7,uFall):1.)); }
float grain(vec2 u){ vec2 d=fwidth(u)*vec2(4096.,2048.); return max(log2(max(d.x,d.y)),0.); }
// the small levels of the picture lose thin leaves: lift them. Close by the edge is sharp, far away a card is a veil
float solid(vec2 h, float m){ float a=max(h.x,h.y*(1.+.35*min(m,3.))), s=clamp((a*(1.+m*.20)-.45)/max(fwidth(a),.08)+.5,0.,1.); return mix(s,clamp(a*1.45,0.,1.),smoothstep(2.2,4.2,m)); }`;
// which thing of the panel a kind belongs to; what is chosen for leaves gives way to the colours of the autumn
export const PLANT = `
#define PLANT(k) (k==3?T_NEEDLE:k<7||k>=22?T_LEAF:k==7||k>=10&&k<=12?T_BLOOM:k>=14&&k<=16||k==18||k==19||k==21?T_GRASS:T_SHRUB)
#ifdef PAINT
#define FADES gDa.a*=1.-uFall;
#else
#define FADES
#endif
`;
const PAINT = PLANT + `uniform vec4 uBark[12]; in mediump vec3 vTone;
vec3 barkCol(int b, vec2 q, float px, float r, vec3 N, out float ao){ vec4 a=uBark[b*2], z=uBark[b*2+1]; float fine=1.-smoothstep(.004,.03,px), n=fbm3(vec2(q.x*7.,q.y*1.3)); vec3 c=mix(a.rgb,z.rgb,n); ao=1.;
  if(b==2){ float l=smoothstep(.62,.72,vn(vec2(q.x*5.+3.,q.y*34.)))*smoothstep(.35,.6,vn(vec2(q.x*2.,q.y*7.))); c=mix(c,vec3(.045,.038,.034),l*fine*.85); c=mix(vec3(.075,.060,.050),c,smoothstep(.012,.040,r)); c=mix(c,vec3(.055,.046,.042),smoothstep(.62,.8,fbm3(q*vec2(3.,2.)))*smoothstep(1.6,.2,q.y)); }      // white with dark strokes, dark twigs
  else if(b==3){ vec3 e=cell(vec2(q.x*13.,q.y*5.)); c=mix(c*.35,c*(.8+.5*e.z),mix(1.,smoothstep(.04,.22,e.y-e.x),fine)); c=mix(c,vec3(.36,.17,.075),smoothstep(3.5,7.5,vP.y-vS.w)*.65); }       // plates, orange higher up
  else { float f=vn(vec2(q.x*30.,q.y*3.))*.6+vn(vec2(q.x*60.,q.y*9.))*.4; c*=mix(1.,.62+.76*f,fine*a.a); }
  return c; }
vec3 leafCol(vec4 t, vec4 A, vec4 S, int k, float lf, out float tr){ vec4 k0=uKind[k*4],k1=uKind[k*4+1],k2=uKind[k*4+2],k3=uKind[k*4+3]; float id=fract(t.g*.75+A.y*.85), n=clamp(id*.62+fract(S.x*5.7)*.30+.04,0.,1.); vec3 c=mix(k0.rgb,k1.rgb,n); tr=k1.a;
  if(k3.a>.5||k==${kind('hydra_white')}||k==${kind('hydra_pink')}) c=mix(c,vec3(.62,.44,.08),smoothstep(.93,.96,t.g)*.8*k3.a);
  if(k==${kind('meadow')}&&t.g>.2&&t.r>.5&&A.w>.75){ vec3 f=t.g<.42?vec3(.86,.84,.78):t.g<.67?vec3(.30,.16,.55):t.g<.9?vec3(.80,.36,.44):vec3(.75,.50,.08); c=mix(c,f,(1.-smoothstep(.1,.5,uFall))*lf); }
  if(k==4) c=mix(c,vec3(.80,.74,.73),smoothstep(.02,-.02,fract(t.g*5.3+A.y)-.24*smoothstep(1.15,2.6,S.y))*(1.-smoothstep(.15,.6,uFall)));      // far away the blossom is painted on the leaves
  if(k==${kind('reed')}&&t.g>.93) c=vec3(.14,.070,.032);
  float turn=k0.a>.75?smoothstep(id*.45,id*.45+.55,uFall):(k0.a>.05?1.:.25)*uFall; if(turn>.002){ float h=clamp(fract(S.x*9.7+.13)*1.15-.08+(id-.5)*.45,0.,1.); vec3 q=mix(k2.rgb,k3.rgb,smoothstep(.15,.85,h))*(.72+.5*fract(id*7.3)); float late=step(.88,fract(S.x*17.3+.4))*step(.75,k0.a); c=mix(c,q,turn*mix(1.,step(id,.45)*.8,late)); }
  if(k0.a>.2&&k0.a<.75) c=mix(c,c*vec3(.80,.74,.70),uSnow*.6);
  if(k==3) c=mix(c,dot(c,vec3(.3,.6,.1))*vec3(.84,.98,1.12),uSnow*.85);       // the frost takes the yellow out of the needles
  return c*vTone; }
Surf plantSurf(float m, out float al){
  vec4 t=texture(uLeaf,vU);
  vec2 hole=there(t,vA,vS,uKind[vK*4],uKind[vK*4+3].a), bu=vec2(vU.x*6.2832*max(vS.y,.012),vU.y*16.), dx=dFdx(vU), dy=dFdy(vU); vec3 G=cross(dFdx(vP),dFdy(vP)); float whole=solid(hole,m)*(vA.w>.95?smoothstep(.06,.34,abs(dot(normalize(G+1e-12),normalize(cameraPosition-vP)))):1.), bpx=length(fwidth(bu)), hx=dFdx(vP.y), hy=dFdy(vP.y); if(vA.w>.75&&whole<.02) discard;
  vec3 N=normalize(vN), c; al=1.; float tr=0., rough=.9, sp=.15, ao=vA.x, sn=0.; int k=vK;
  if(vA.w<.25){ float q; c=barkCol(k,bu,bpx,vS.y,N,q); THING(T_BARK) DYE(c) ao*=q; if(uSnow>.002) sn=smoothstep(.25,.75,N.y+(vn(vP.xz*9.+vP.y*4.)-.5)*.5)*.95+.16*smoothstep(.1,.5,-N.x*.7+N.z*.3)*smoothstep(.5,.8,vn(vec2(vP.y*5.,vU.x*9.))); }
  else { float lf=1.; if(vA.w<.75) t=vec4(mix(.36,.62,vU.x),vA.y,0.,1.); else { al=whole;
    lf=clamp(hole.x/(hole.x+hole.y*.55+1e-3)*1.25-.12,0.,1.); }
    c=leafCol(t,vA,vS,k,lf,tr)*pow(max(t.r*2.,.02),1.15)*(vA.w>.75?.80+.40*fract(vA.y*17.3):1.); THING(PLANT(k)) FADES DYE(c) if(vA.w>.75&&vA.w<.95) c*=mix(.22,1.,vA.x); float near=1.-smoothstep(1.,3.,m); N=normalize(N+(vec3(fract(t.g*7.13),fract(t.g*13.7),fract(t.g*23.9))-.5)*.62*near*lf); tr*=lf; rough=mix(.9,.52,lf); sp=mix(.1,.34,lf);
    if(lf<.98){ float k0a=uKind[k*4].a; vec4 b0=uBark[int(uKind[k*4+2].a+.5)*2]; float herb=k0a>.2&&k0a<.75&&k!=${kind('hydra_white')}&&k!=${kind('hydra_pink')}?1.:0.; vec3 st=(vA.w<.75?c:herb>.5?mix(vec3(.13,.17,.065),vec3(.40,.30,.15),uFall):b0.rgb*(uKind[k*4+2].a>1.5&&uKind[k*4+2].a<2.5?.16:.9))*(.55+.9*t.r); c=mix(st,c,lf); }
    if(uSnow>.002){ // on a twig: on its upper side (G keeps the direction of the surface); on leaves: where they look up
      float q=t.g*6.2832; vec2 up=vec2(hx*dy.y-hy*dx.y,hy*dx.x-hx*dy.x)*sign(dx.x*dy.y-dx.y*dy.x); up/=length(up)+1e-9; up.y=-up.y; float on=mix(smoothstep(-.35,.35,dot(up,vec2(cos(q),sin(q)))),.52,smoothstep(1.,3.,m));
      float ev=smoothstep(.02,.80,N.y*.75+(t.r-.5)*1.1+(fract(vA.y*41.3)-.5)*.8+.05); if(vA.w<.75) ev*=.55*smoothstep(.2,1.,vU.y); ev=mix(ev,.40,.62*smoothstep(1.5,3.5,m)); sn=mix(on*.86,ev*(k==3?.80:.72),lf); } }
  sn*=uSnow; c=mix(c,SNOW*mix(.80,1.,ao),clamp(sn,0.,1.)); tr*=1.-.8*sn; gSnow=0.; gSky=0.; return Surf(c,N,rough,sp*(1.-.8*sn),ao,tr,vec3(0)); }`;
const IN = `in vec3 vP, vN; in vec2 vU; in vec4 vA; flat in vec4 vS; flat in int vK; out vec4 o;\n`;
const F = HEAD + LIGHT + IN + 'in mediump vec3 vLift;\n' + HOLES + PAINT + `void main(){ float al,m=grain(vU); Surf s=plantSurf(m,al);
#ifdef MIRROR
  if(al<.5) discard; al=1.;
#endif
  vec3 up=s.alb*vLift; o=vec4(lit(vP,s)+up,al); }`;
// tablets: the light comes from the corners of the cards
const F_LITE = HEAD + LIGHT.slice(0, LIGHT.indexOf('uniform vec3 uSunDir')) + `struct Surf { vec3 alb; vec3 N; float rough; float spec; float ao; float trans; vec3 emi; }; float gSnow=1., gSky=1.;\n` + IN + `in mediump vec3 vM, vG;\n` + HOLES + PAINT + `void main(){ float al,m=grain(vU); Surf s=plantSurf(m,al);
#ifdef MIRROR
  if(al<.5) discard; al=1.;
#endif
  o=vec4(s.alb*vM+vG,al); }`;
const F_DEPTH = HEAD + IN + HOLES + `void main(){ if(vA.w>.75){ vec2 h=there(texture(uLeaf,vU),vA,vS,uKind[vK*4],uKind[vK*4+3].a); if(h.x<.42&&h.y<.20) discard; } o=vec4(1.); }`;
//             dark, light colour of the bark; w: how rough. lime, smooth grey, birch, pine, hornbeam, palm
const BARK = [[.115, .088, .064, .9], [.20, .165, .13, 0], [.13, .112, .095, .5], [.20, .175, .15, 0], [.52, .50, .46, .3], [.70, .68, .63, 0], [.13, .080, .050, 1], [.24, .150, .095, 0], [.125, .112, .095, .35], [.185, .17, .145, 0], [.16, .125, .09, .8], [.26, .215, .165, 0]];

// ---- pieces -> vertices
class Pieces {
  constructor(tiles) { this.t = tiles; this.P = []; this.O = []; this.N = []; this.U = []; this.A = []; this.tris = []; }
  vert(p, o, n, k, u, v, ao, id, loose, type, rank) { const l = hypot(...n) || 1; this.P.push(round(p[0] * 2000), round(p[1] * 2000), round(p[2] * 2000), round(sat(rank) * 32767)); this.O.push(round(o[0] * 8000), round(o[1] * 8000), round(o[2] * 8000), 0); this.N.push(round(n[0] / l * 127), round(n[1] / l * 127), round(n[2] / l * 127), k); this.U.push(round(sat(u) * 65535), round(sat(v) * 65535)); this.A.push(round(sat(ao) * 255), round(sat(id) * 255), round(sat(loose) * 255), round(type * 255)); return this.P.length / 4 - 1; }
  // rank: the triangle is needed while keep >= rank / 1.15; lo..hi: levels that use it (0 the finest)
  tri(rank, lo, hi, ...i) { this.tris.push([rank, lo, hi, i]); }
  // a leaf card: c middle, a along, f face, n light normal. fine: how many levels get the bent shape
  card(c, a, f, n, L, tile, k, ao, id, loose, rank, { droop = .22, rows = 2, wide = 1, puff = .35, flip = id * 97 % 1 > .5, aos = null } = {}) {
    const t = this.t[tile], X = cross(a, f), [col, row, u0, v0, u1, v1] = t, m = rows > 1 ? [0, .5, 1] : [0, 1], e = [0, .5, 1], g = m.map((_, j) => e.map((_, i) => { const u = mix(u0, u1, e[i]), v = mix(v0, v1, m[j]), x = (u - .5) * L * wide * (flip ? -1 : 1), y = (v - .5) * L, z = -droop * L * ((v - .35) ** 2 * .9 + (u - .5) ** 2 * 1.4);
      const o = [0, 1, 2].map(q => X[q] * x + a[q] * y + f[q] * z), nn = [0, 1, 2].map(q => n[q] + (X[q] * x + a[q] * y * .7) / L * 2 * puff); return this.vert(c, o, nn, k, (col + u) / 8, (row + 1 - v) / 4, ao * (aos ? mix(aos, 1, v) : 1), id, loose, 1, rank); }));
    for (let j = 0; j + 1 < g.length; j++) for (let i = 0; i < 2; i++) { const [p, q, r, s] = [g[j][i], g[j][i + 1], g[j + 1][i], g[j + 1][i + 1]]; this.tri(rank, 0, 0, p, q, r); this.tri(rank, 0, 0, q, s, r); }
    const J = g.length - 1, [p, q, r, s] = [g[0][0], g[0][2], g[J][0], g[J][2]]; this.tri(rank, 1, 5, p, q, r); this.tri(rank, 1, 5, q, s, r); }
  // a branch along points with radii
  tube(p, r, bark, rank, last = 2) {
    const big = r.reduce((a, b) => max(a, b), 0), n = big > .05 ? 9 : big > .02 ? 6 : big > .009 ? 4 : 3, rows = []; let len = 0, S = [1, 0, 0];
    for (let j = 0; j < p.length; j++) { if (j) len += hypot(...sub(p[j], p[j - 1])); const d = unit(sub(p[min(j + 1, p.length - 1)], p[max(j - 1, 0)])); S = unit(sub(S, d.map(x => x * dot(S, d)))); const B = cross(d, S), ao = mix(.55, 1, sat((big - r[j]) / big * .5 + .5)), row = [];
      for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI, q = [0, 1, 2].map(c => S[c] * cos(a) + B[c] * sin(a)); row.push(this.vert(p[j], q.map(x => x * r[j]), q, bark, i / n, len / 16, ao, 0, 0, 0, rank)); } rows.push(row); }
    const skin = (rs, cols, lo, hi) => { for (let j = 0; j + 1 < rs.length; j++) for (let i = 0; i + 1 < cols.length; i++) { const [a, b, c, d] = [rs[j][cols[i]], rs[j][cols[i + 1]], rs[j + 1][cols[i]], rs[j + 1][cols[i + 1]]]; this.tri(rank, lo, hi, a, c, b); this.tri(rank, lo, hi, b, c, d); } };
    const pick = m => Array.from({ length: m + 1 }, (_, i) => round(i * n / m)), all = pick(n); skin(rows, all, 0, 0); if (last >= 1) skin(rows, pick(min(n, n > 6 ? 5 : 3)), 1, 1); if (last >= 2) skin(rows.filter((_, j) => j % 2 === 0 || j === rows.length - 1), pick(3), 2, 2); if (last >= 3) skin([rows[0], rows[rows.length >> 1], rows[rows.length - 1]], pick(3), 3, 4), skin([rows[0], rows[rows.length - 1]], pick(3), 5, 5); }
  // a blade of grass: a strip along points
  blade(p, w, side, k, n, id, loose, rank, shade = .35, tip = 0) { const rows = p.map((q, j) => { const v = j / (p.length - 1), h = w * (v < .3 ? mix(.7, 1, v / .3) : sqrt(max(1 - ((v - .3) / .72) ** 2, 0))), ao = mix(shade, 1, sat(v * 1.6)); return j === p.length - 1 && !tip ? [this.vert(q, [0, 0, 0], n, k, .5, v, ao, id, loose * v, .5, rank)] : [-1, 1].map(e => this.vert(q, side.map(x => x * e * max(h, w * tip)), n, k, e * .5 + .5, v, ao, id, loose * v, .5, rank)); });
    for (let j = 0; j + 1 < rows.length; j++) { const [a, b] = rows[j], [c, d] = rows[j + 1]; this.tri(rank, 0, 1, a, c, b); if (d !== undefined) this.tri(rank, 0, 1, b, c, d); } const [a, b] = rows[0], c = rows[rows.length - 1][0], m = rows[rows.length >> 1]; if (rows.length > 2) { this.tri(rank, 2, 5, a, m[0], b); this.tri(rank, 2, 5, b, m[0], m[1]); this.tri(rank, 2, 5, m[0], c, m[1]); } else this.tri(rank, 2, 5, a, c, b); }
  // keeps: the largest part of the list each level can show
  done(keeps) {
    const g = new T.BufferGeometry(), n = this.P.length / 4; g.setAttribute('aP', new T.BufferAttribute(new Int16Array(this.P), 4)); g.setAttribute('aO', new T.BufferAttribute(new Int16Array(this.O), 4)); g.setAttribute('aN', new T.BufferAttribute(new Int8Array(this.N), 4)); g.setAttribute('uv', new T.BufferAttribute(new Uint16Array(this.U), 2, true)); g.setAttribute('aA', new T.BufferAttribute(new Uint8Array(this.A), 4, true));
    const list = keeps.map((k, l) => { const o = []; for (const [r, lo, hi, i] of this.tris) if (l >= lo && l <= hi && r < k * 1.15) o.push(...i); return new T.BufferAttribute(n > 65535 ? new Uint32Array(o) : new Uint16Array(o), 1); });
    return list.map(i => { const q = new T.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) q.setAttribute(k, a); q.setIndex(i); return q; }); }
}

export const KEEPS = [1, .42, .17, .062, .026, .011];
// a tree of grow.py
export function treeGeo(pack, info, tiles, lite) {
  const P = new Pieces(tiles), key = `${info.species}.${info.variant}`, lp = pack.arr(key + '.lp'), lr = pack.arr(key + '.lr'), ln = pack.arr(key + '.ln'), cp = pack.arr(key + '.cp'), cd = pack.arr(key + '.cd'), cx = pack.arr(key + '.cx'), names = Object.keys(tiles), N = info.cards, leaf = LEAF[info.species] ? kind(LEAF[info.species]) : info.species; let o = 0;
  ln.forEach((n, i) => { let p = [], r = []; for (let j = 0; j < n; j++, o++) { p.push([lp[o * 3] / 2000, lp[o * 3 + 1] / 2000, lp[o * 3 + 2] / 2000]); r.push(lr[o] / 1e4); }
    if (p[0][1] < .06) { const a = p[0], b = p[1], q = [], s = []; for (const y of [-.08, .06, .22, .5, 1]) if (y < b[1]) { const t = max(y / b[1], 0); q.push([mix(a[0], b[0], t), y, mix(a[2], b[2], t)]); s.push(mix(r[0], r[1], t) * (1 + .55 * exp(-max(y, 0) / .16))); } p = [...q, ...p.slice(1)]; r = [...s, ...r.slice(1)]; }      // the foot gets wider
    const big = max(...r), rank = i === 0 || p[0][1] < .1 ? 0 : sat(.85 - sqrt(big / .10) * .8); P.tube(p, r, info.bark, rank, i === 0 || p[0][1] < 0 ? 3 : big > .03 ? 2 : 1); });
  for (let i = 0; i < N; i++) { const v = (a, k) => [a[i * 9 + k] / 127, a[i * 9 + k + 1] / 127, a[i * 9 + k + 2] / 127], tile = names[cx[i * 5 + 1]], bough = i < info.boughs; P.card([cp[i * 3] / 2000, cp[i * 3 + 1] / 2000, cp[i * 3 + 2] / 2000], v(cd, 0), v(cd, 3), v(cd, 6), cx[i * 5] / 100 * (tile === 'blossom' ? .66 : 1), tile, tile === 'blossom' ? kind('blossom') : leaf, cx[i * 5 + 2] / 255, cx[i * 5 + 3] / 255, .35 + .65 * cx[i * 5 + 4] / 255, (i + .5) / N, { rows: bough && !lite ? 2 : 1, droop: leaf === 3 ? .10 : .24 }); }
  return { geos: P.done(KEEPS), fb: info.boughs / N, wb: info.share, high: info.high, wide: info.wide, mid: (info.high + info.base) / 2, n: N, leaf, bark: info.bark }; }

export { Pieces, V, F, F_LITE, F_DEPTH, BARK, PLANTS, HOLES, SWAP, mix, sat, unit, cross, sub };
