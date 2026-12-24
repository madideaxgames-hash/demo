// Trees far away: one rectangle each that carries a picture of the real tree. The pictures are taken here, once at the start, of the same trees that stand near the camera,
// from four heights. They hold no colours but what the colour is made of (the number of a leaf, light and dark, which way it looks, the wood under the leaves),
// so that seasons, snow, sun, lamps and haze are worked out for every point like on the real tree. A tree always turns the same side to the camera, the light turns over it:
// therefore nothing changes suddenly when the camera goes round.
import * as T from '../../vendor/three.module.js?v=aa56b5fa';
import { copy } from '../../engine/field.js?v=aa56b5fa';
import { HEAD, LIGHT, HAZE } from '../../engine/glsl.js?v=aa56b5fa';
import { V, KINDS, BARK, HOLES, SWAP, TONE, PLANT } from './plants.js?v=aa56b5fa';

const { sin, cos, PI, max } = Math, UPWARD = [0, 20, 42, 72], SS = 3, FACES = 26, v = x => ({ value: x }), nf = x => x.toFixed(4);       // UPWARD: degrees the camera stands above the tree; SS: points of the drawing for one of the picture
// metres from the camera at which the picture takes over, for each metre of the tree (a lens of 32 degrees). The change goes on from SWAP.full to SWAP.out of it: first the picture comes, then the pieces of the tree go
export const swapAt = lite => lite ? 6.4 : 7.6;

// ---- the pictures. First the leaves (with the wood that hides some of them), then all the wood as it looks in winter
const IN = 'in vec3 vP, vN; in vec2 vU; in vec4 vA; flat in vec4 vS; flat in int vK;\n';
const LEAVES = HEAD + IN + HOLES + `layout(location=0) out vec4 a; layout(location=1) out vec4 b;
void main(){ if(vA.w<.25){ a=b=vec4(0); return; } if(vA.w<.75){ a=vec4(vA.y,mix(.36,.62,vU.x),1.,1.); b=vec4(normalize(vN)*.5+.5,vA.x); return; } vec4 t=texture(uLeaf,vU); float m=grain(vU); vec2 h=t.ab; if(solid(h,m)<.5) discard; float lf=clamp(h.x/(h.x+h.y*.55+1e-3)*1.25-.12,0.,1.), id=vK==4?.0:vK==7?1.:fract(t.g*.75+vA.y*.85), s=pow(max(t.r*2.,.02),1.15)*(.80+.40*fract(vA.y*17.3));
  a=vec4(id,clamp(s*.5,0.,1.),1.,1.)*lf; b=vec4(normalize(vN)*.5+.5,vA.x)*lf; }`;
const WOOD = HEAD + IN + `uniform sampler2D uLeaf; out vec4 o; void main(){ float a=vA.w<.25?1.:vA.w<.75?0.:clamp(texture(uLeaf,vU).b*1.15,0.,1.); if(a<.01) discard; o=vec4(a); }`;
const SMALL_V = 'precision highp float; in vec3 position; void main(){ gl_Position=vec4(position.xy,0.,1.); }';
const SMALL = `precision highp float; precision highp int; uniform sampler2D uA, uB, uC; uniform int uWhat; out vec4 o;
void main(){ ivec2 p=ivec2(gl_FragCoord.xy)*${SS}; vec4 s=vec4(0); float w=0.; for(int j=0;j<${SS};j++) for(int i=0;i<${SS};i++){ ivec2 q=p+ivec2(i,j); if(uWhat==0){ s+=vec4(texelFetch(uA,q,0).rgb,0.); w+=texelFetch(uC,q,0).a; } else s+=texelFetch(uB,q,0); } s/=${SS * SS}.; if(uWhat==0) s.a=w/${SS * SS}.; o=s; }`;

// ---- a tree far away. uFace: first picture, height of the middle, half the side of the picture, kind of the leaves + 100 * kind of the bark
const FAR_V = HEAD + '#define VERT\n#define VLIT\n' + LIGHT + HAZE + TONE + `
in vec3 position; in vec4 iT, iF; uniform vec4 uFace[${FACES}]; uniform vec4 uKind[${KINDS.length * 4}], uBark[12]; uniform float uZoom, uSwap; uniform highp sampler2D uCut;      // uCut: corners of the outline (a line for each pair of heights), last column: radius of the crown. iT: place, scale; iF: number 0..1, tint, face, 1 the other way round
out vec2 vU; flat out vec3 vLayer, vLo, vHi, vWood, vSunL, vThru; flat out vec4 vKd; 
#ifndef SHADE
out vec4 vAdd; flat out vec3 vFoot; out vec3 vLamp; out float vSh, vLow, vTall; flat out vec4 vSky; flat out vec3 vBack, vS0, vS1;
#endif
// colour of a leaf with this number on the tree S: as in leafCol() of plants.js
vec3 leaf(vec4 k0, vec4 k1, vec4 k2, vec4 k3, float id, float S, int k){ vec3 c=mix(k0.rgb,k1.rgb,clamp(id*.62+fract(S*5.7)*.30+.04,0.,1.)); float turn=k0.a>.75?smoothstep(id*.45,id*.45+.55,uFall):(k0.a>.05?1.:.25)*uFall;
  if(turn>.002){ float h=clamp(fract(S*9.7+.13)*1.15-.08+(id-.5)*.45,0.,1.); vec3 q=mix(k2.rgb,k3.rgb,smoothstep(.15,.85,h))*(.72+.5*fract(id*7.3)); float late=step(.88,fract(S*17.3+.4))*step(.75,k0.a); c=mix(c,q,turn*mix(1.,step(id,.45)*.8,late)); }
  if(k==3) c=mix(c,dot(c,vec3(.3,.6,.1))*vec3(.84,.98,1.12),uSnow*.85); return c; }
void main(){ vec4 F=uFace[int(iF.z+.5)]; float s=iT.w; vec3 C=iT.xyz+vec3(0.,F.y*s,0.), E=cameraPosition-C; float d=length(E), fade=1.; E/=d;
#ifdef SHADE
  E=uSunDir;
#elif !defined(MIRROR)
  fade=smoothstep(${nf(SWAP.full)},${nf(SWAP.in)},d*uZoom/(uSwap*F.y*2.*s+1e-4));
#endif
  if(s<.01||fade<=0.){ gl_Position=vec4(2.,2.,2.,1.); return; }
  float up=max(E.y,0.), l=length(E.xz)+1e-5; vec3 h=vec3(E.x/l,0.,E.z/l), R=vec3(h.z,0.,-h.x); vec3 Q=vec3(h.x*sqrt(1.-up*up),up,h.z*sqrt(1.-up*up)), U=cross(Q,R);
  // between two of the four heights; every tree a little earlier or later than its neighbours
  float g=degrees(asin(min(up,1.)))+(iF.x-.5)*6., n=g<${UPWARD[1]}.?max(g,0.)/${UPWARD[1]}.:g<${UPWARD[2]}.?1.+(g-${UPWARD[1]}.)/${UPWARD[2] - UPWARD[1]}.:min(2.+(g-${UPWARD[2]}.)/${UPWARD[3] - UPWARD[2]}.,3.), i=min(floor(n),2.); vLayer=vec3(F.x+i,F.x+i+1.,n-i);
  vec2 q=texelFetch(uCut,ivec2(int(position.x+.5),int(F.x+i+.5)),0).xy; q.x*=iF.w>.5?-1.:1.; float r=F.z*s; vec3 P=C+(R*q.x+U*q.y)*r; vU=q*vec2(iF.w>.5?-.5:.5,.5)+.5;
#ifndef SHADE
  { vec3 a=P-cameraPosition; float k=min(r*.45/d,.5); P=cameraPosition+a*(1.-k); }       // nearer to the camera, but of the same size: a crown is round, it hides what stands close behind it
#endif
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
  int kd=int(mod(F.w,100.)+.5); vec4 k0=uKind[kd*4], k1=uKind[kd*4+1], k2=uKind[kd*4+2], k3=uKind[kd*4+3]; vec3 tint=tone(iF.y); vLo=leaf(k0,k1,k2,k3,.12,iF.x,kd)*tint; vHi=leaf(k0,k1,k2,k3,.88,iF.x,kd)*tint; vKd=vec4(k0.a>.75?1.:0.,k1.a,fade,kd);
#ifndef SHADE
  int b=int(F.w/100.); vWood=mix(uBark[b*2].rgb,uBark[b*2+1].rgb,.35)*(b==2?.55:.9); if(b==3) vWood=vec3(.26,.14,.075);
  if(kd==4){ vLo=mix(vLo,vHi,.5); vHi=mix(vec3(.80,.74,.73),vLo,smoothstep(.15,.6,uFall)); }
  float tr=.9*k1.a*(k0.a>.75?1.-uBare:1.-uSnow); vKd.y=tr; vec2 e=q*.62; vec3 W=C+(R*e.x+U*e.y+E*.35)*r;
  vSh=sunShadow(W+uSunDir*r*1.35,uSunDir); float m=mix(-1.,1.,iF.w<.5?1.:0.); vSunL=vec3(dot(uSunDir,R)*m,uSunDir.y,dot(uSunDir,h)); vThru=vec3(1.05,1.15,.32)*tr*THROUGH*pow(max(dot(-E,uSunDir)*.5+.5,0.),2.);
  // the light of the sky as the baked grid has it here, turned to the camera
  { vec3 p=C+vec3(0.,F.y*s*.3,0.); float k=pow(clamp((p.y-.35)/59.65,0.,1.),1./1.7); vec3 t=vec3(clamp(tileUV(p),0.,1.),(k*13.+.5)/14.); vec4 B=textureLod(uSkyB,t,0.), A=textureLod(uSkyA,t,0.); float w=smoothstep(.0,.12,B.a); if(uRing>0.){ vec2 x=abs(tileUV(p)-.5); w*=1.-smoothstep(.45,.503,max(x.x,x.y)); }
    A=mix(vec4(.35,0.,.35,0.),A/max(B.a,.03),w); vec3 bc=mix(vec3(.18,.16,.13),B.rgb/max(B.a,.03),w); vSky=vec4(A.x,dot(A.yzw,R)*m,A.z,dot(A.yzw,h));
    bc=mix(bc,vec3(dot(bc,vec3(.3,.6,.1))),1.-uAmb.z); bc=mix(bc,vec3(.42,.45,.50),.6*uSnow); vec3 sunB=uSunCol*max(uSunDir.y,0.)*.8+mix(uHorizon,uZenith,.6)*.6; vBack=bc*sunB*uAmb.y+uBounce*.30; vec3 z=hzn(h), y=mix(vec3(1.04,1.,.88),vec3(1),uNight)*uAmb.x; vS0=(mix(z,uZenith,.42)*y+.02*uGlow*uAmb.x); vS1=(uZenith-z)*.22*y; }
  vLamp=vec3(0); if(uLampOn>.004){ vec3 N=normalize(R*q.x*.6+vec3(0.,q.y*.5-.25,0.)+h*.6); vLamp=lampLight(W,N,E,Surf(vec3(1),N,.9,0.,1.,tr,vec3(0))); }
  { vec2 b=beside(iF.x); vFoot=vec3(dot(b,R.xz)*m,dot(b,h.xz),foot(iF.y)); } vLow=(q.y*.5+.5)*mix(1.,.55,up)+.30*up; vTall=.5+F.z*(q.y*U.y+.45*up)/(2.*F.y);
  float k=exp(-d*uFog*exp(-max(P.y,0.)*.012)); vec3 z0=haze(vec3(0),C); float z=haze(vec3(1),C).g-z0.g; vAdd=vec4(mix(hzn(-E),uVoid,.35)*(1.-k)*z+z0,k*z);      // the haze of the houses and the forest, the same for the whole tree
#endif
}`;
const FAR_F = HEAD + TONE + PLANT + `precision highp sampler2DArray; uniform sampler2DArray uFarA, uFarB; in vec2 vU; flat in vec3 vLayer, vLo, vHi, vWood, vSunL, vThru; flat in vec4 vKd; out vec4 o;
#ifndef SHADE
uniform vec3 uSunCol; in vec4 vAdd; flat in vec3 vFoot; in vec3 vLamp; in float vSh, vLow, vTall; flat in vec4 vSky; flat in vec3 vBack, vS0, vS1;
#endif
void main(){
#ifdef SHADE
  vec4 A=texture(uFarA,vec3(vU,vLayer.x+step(.5,vLayer.z))); float L=A.b*mix(1.,1.-smoothstep(.2,.7,uBare),vKd.x); if(L+A.a*(1.-L)<.42) discard; o=vec4(1);
#else
  vec4 A=mix(texture(uFarA,vec3(vU,vLayer.x),-.6),texture(uFarA,vec3(vU,vLayer.y),-.6),vLayer.z); float L=A.b, id=A.r/max(L,.004);
  if(uBare>.002&&vKd.x>.5){ float q=int(vKd.w+.5)==4?.5:id; L*=1.-smoothstep(q-.25,q+.25,uBare*1.5-.25); }
  float W=min(A.a*1.25,1.)*(1.-L), al=L+W;
#ifdef MIRROR
  if(al<.45) discard; al=1.;
#else
  al=clamp((al-.10)*1.55,0.,1.)*vKd.z; if(al<.06) discard;
#endif
  vec4 B=mix(texture(uFarB,vec3(vU,vLayer.x),-.6),texture(uFarB,vec3(vU,vLayer.y),-.6),vLayer.z); float i=1./max(A.b,.004), lf=L/max(L+W,.004), ao=mix(.8,B.a*i,lf); vec2 r=(vU-.5)*vec2(2.4,2.); vec3 Nb=vec3(r,sqrt(max(1.-dot(r,r),.04))), N=normalize(mix(Nb,B.rgb*i*2.-1.,step(.02,L)*lf));
  float solid=smoothstep(.7,1.,A.a)*(1.-lf); vec3 wd=vWood*mix(vec3(.30,.32,.38),vec3(.62,.66,.72),solid), lc=mix(vLo,vHi,id)*crown(vTall,N.y)*clamp((A.g*i*2.-.8)*1.35+.8,.1,2.);
#ifdef PAINT
  { THING(T_BARK) DYE(wd) int kd=int(vKd.w+.5); THING(PLANT(kd)) FADES DYE(lc) if(lf<.5) gThing=T_BARK; }
#endif
  vec3 c=mix(wd,lc,lf); float tr=vKd.y*lf, sn=0.;
  if(uSnow>.002){ sn=uSnow*mix(mix(.58,.12,solid),smoothstep(.0,.85,N.y*.75+(A.g*i-.5)*1.1+.12)*.66,lf); c=mix(c,SNOW*mix(.80,1.,ao),sn); tr*=1.-.8*sn; }
  float side=dot(N,vSunL), nl=mix((length(vSunL.xz)+vSunL.z)*.42+.1*vSunL.y,side,lf), own=smoothstep(-.30,.55,side+(ao-.55)*1.1);       // own: the crown throws a shadow on itself: on the side away from the sun and in its gaps
  own=mix(mix(.04+.40*own,.66,solid),own,lf); float vis=clamp(vSky.x+dot(vSky.yzw,N),0.,1.); vis=mix(vis,max(vis,.5+.3*N.y),tr*.45);
  vec3 l=uSunCol*vSh*(max(mix(nl,(nl+.35)/1.35,tr),0.)+vThru*lf*(1.-sn))*own+((vS0+vS1*N.y)*vis+vBack*(1.-vis))*mix(mix(1.25,.8,solid),ao*mix(1.,smoothstep(.12,.70,vLow),.42),lf)+vLamp*mix(1.,ao,.6);
  if(vFoot.z>.002) l+=vFoot.z*climb(vTall,N.y,ao,lf,dot(N.xz,vFoot.xy));
  o=vec4(c*l*vAdd.w+vAdd.rgb,al);
#endif
}`;

// ---- the dark spot on the ground under a tree: less light of the sky
const SPOT_V = HEAD + `in vec3 position; in vec4 iT, iF; uniform vec4 uFace[${FACES}]; uniform highp sampler2D uCut; uniform float uFog, uHaze; out vec2 vQ; flat out float vK;
void main(){ float R=texelFetch(uCut,ivec2(8,int(uFace[int(iF.z+.5)].x+.5)),0).x*iT.w*1.25; if(iT.w<.01||iT.y>1.||R<.9){ gl_Position=vec4(2.,2.,2.,1.); return; } vQ=position.xy; vec3 P=iT.xyz+vec3(position.x,0.,position.y)*R+vec3(0.,.05,0.); float d=distance(P,cameraPosition); vK=.50*mix(1.,.45,uBare)*exp(-d*uFog-pow(max(d-250.,0.)/uHaze,1.5)); P=mix(P,cameraPosition,min(.012,1.5/d)); gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }`;
const SPOT_F = HEAD + 'in vec2 vQ; flat in float vK; out vec4 o; void main(){ float r=dot(vQ,vQ); if(r>1.) discard; r=1.-r; o=vec4(vec3(1.-vK*r*r*(3.-2.*r))*vec3(1.,1.,1.),1.); }';
// the pictures as a grid of 32 x 32 points: is there anything of the tree
const GRID = 32, ROWS_OF = 16, FIND = `precision highp float; precision highp int; precision highp sampler2DArray; uniform sampler2DArray uFarA; uniform int uN; out vec4 o; void main(){ ivec2 p=ivec2(gl_FragCoord.xy), c=p/${GRID}; int L=c.y*${ROWS_OF}+c.x; ivec2 q=p-c*${GRID}; float n=float(uN)/${GRID}.; float m=0.; if(L<textureSize(uFarA,0).z) for(float j=.5;j<n;j++) for(float i=.5;i<n;i++){ vec4 a=texelFetch(uFarA,ivec3(ivec2((vec2(q))*n+vec2(i,j)),L),0); m=max(m,max(a.b,a.a)); } o=vec4(m); }`;

export class Far {
  // u: the uniforms of the grove
  constructor(core, u) { this.core = core; this.u = u; this.lite = core.lite; this.size = core.lite ? 192 : 256; { const t = core.Q.get('far') ?? ''; this.corners = +(t.match(/[468]/)?.[0] ?? 4); this.groups = !t.includes('-g'); this.spots = !t.includes('-s'); } this.jobs = []; this.faces = []; this.rows = []; this.hide = []; }
  // the sides of a tree that get a picture. species: number, m: treeGeo(), id: its number in the grove, turns: yaws
  face(species, m, id, turns) { for (const yaw of turns) { this.faces.push({ species, m, id, yaw, n: this.faces.length }); (this.of ??= {})[species] ??= []; this.of[species].push(this.faces.length - 1); } }
  async take() {
    const t0 = performance.now();
    const { core, size: n, faces, u } = this, r = core.renderer, big = n * SS, N = faces.length * UPWARD.length, o8 = { type: T.UnsignedByteType, minFilter: T.NearestFilter, magFilter: T.NearestFilter }; if (faces.length > FACES) throw Error('too many faces of trees');
    const arr = () => { const t = new T.WebGLArrayRenderTarget(n, n, N, { type: T.UnsignedByteType, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, depthBuffer: false }); t.texture.anisotropy = 1; t.texture.generateMipmaps = false; return t; }, A = arr(), B = arr();
    const two = new T.WebGLRenderTarget(big, big, { ...o8, count: 2, depthBuffer: true }), one = new T.WebGLRenderTarget(big, big, { ...o8, depthBuffer: false }), cam = new T.OrthographicCamera(-1, 1, 1, -1, 1, 200), mk = (f, o) => { const m = core.mk(HEAD + V, f, { ...u, uFixed: v(1) }, { side: T.DoubleSide, ...o }); Object.assign(m.defines, { FIXED: 1, BAKE: 1 }); return m; };
    const leaves = mk(LEAVES, {}), wood = mk(WOOD, { depthTest: false, depthWrite: false, transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor }), s = new T.Scene(), flat = new T.Scene(), small = new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: SMALL_V, fragmentShader: SMALL, uniforms: { uA: v(two.textures[0]), uB: v(two.textures[1]), uC: v(one.texture), uWhat: v(0) }, depthTest: false, depthWrite: false });
    s.matrixWorldAutoUpdate = false; const tri = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), small); tri.frustumCulled = false; flat.add(tri);
    this.uFace = Array.from({ length: FACES }, () => new T.Vector4()); const meshes = faces.map(f => { const o = new T.Mesh(core.inst(f.m.geos[0], core.row(0, 0, 0, f.yaw, 1, .5, [1, 1, 1], f.id)), leaves); o.frustumCulled = false; o.matrixAutoUpdate = false; return o; });
    const old = r.getRenderTarget(), last = N - 1; s.add(meshes[0]); r.setRenderTarget(two); await r.compileAsync(s, cam); meshes[0].material = wood; r.setRenderTarget(one); await r.compileAsync(s, cam); r.setRenderTarget(A); await r.compileAsync(flat, cam); s.clear();
    for (const [i, f] of faces.entries()) {
      const { high, wide } = f.m, mid = high * .5, half = max(high * .5 + .4, wide + .6), o = meshes[i]; Object.assign(cam, { left: -half, right: half, top: half, bottom: -half }); cam.updateProjectionMatrix(); this.uFace[i].set(i * UPWARD.length, mid, half, f.m.leaf + 100 * f.m.bark); s.add(o);
      UPWARD.forEach((d, j) => { const a = d * PI / 180, L = i * UPWARD.length + j; cam.position.set(0, mid + sin(a) * 100, cos(a) * 100); cam.up.set(0, 1, 0); cam.lookAt(0, mid, 0); cam.updateMatrixWorld();
        o.material = leaves; r.setRenderTarget(two); r.clear(); r.render(s, cam); o.material = wood; r.setRenderTarget(one); r.clear(); r.render(s, cam);
        [A, B].forEach((t, w) => { small.uniforms.uWhat.value = w; t.texture.generateMipmaps = L === last; r.setRenderTarget(t, L); r.render(flat, cam); }); });
      s.clear(); await core.breath(); }
    r.setRenderTarget(old); for (const x of [two, one, leaves, wood, small, tri.geometry]) x.dispose(); this.A = A.texture; this.B = B.texture; await this.cut(N); this.ms = Math.round(performance.now() - t0);
  }
  // the outline of a tree in its pictures: a shape with `corners` corners round it, so that the card draws less of nothing
  async cut(N) {
    const { core, corners: K } = this, r = core.renderer, W = GRID * ROWS_OF, H = GRID * Math.ceil(N / ROWS_OF), t = new T.WebGLRenderTarget(W, H, { depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter }), m = new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: SMALL_V, fragmentShader: FIND, uniforms: { uFarA: v(this.A), uN: v(this.size) }, depthTest: false, depthWrite: false }), s = new T.Scene(), o = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), m), cam = new T.Camera(), old = r.getRenderTarget(), px = new Uint8Array(W * H * 4);
    o.frustumCulled = false; s.add(o); r.setRenderTarget(t); await r.compileAsync(s, cam); r.setRenderTarget(t); r.render(s, cam); r.setRenderTarget(old); await r.readRenderTargetPixelsAsync(t, 0, 0, W, H, px);
    const out = new Float32Array(9 * N * 4), dir = Array.from({ length: K }, (_, k) => [cos((k + .5) / K * 2 * PI + (K === 4 ? PI / 4 : 0)), sin((k + .5) / K * 2 * PI + (K === 4 ? PI / 4 : 0))]), far = Array.from({ length: N }, (_, L) => { const a = new Array(K).fill(-9), x0 = L % ROWS_OF * GRID, y0 = Math.floor(L / ROWS_OF) * GRID; for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) if (px[((y0 + j) * W + x0 + i) * 4] > 20) for (let k = 0; k < K; k++) { const [c, d] = dir[k]; a[k] = max(a[k], c * ((i + (c > 0 ? 1 : 0)) / GRID * 2 - 1) + d * ((j + (d > 0 ? 1 : 0)) / GRID * 2 - 1)); } return a; });
    for (let L = 0; L < N; L++) { const b = far[L % UPWARD.length < UPWARD.length - 1 ? L + 1 : L], h = far[L].map((x, k) => max(x, b[k]) + .012); for (let k = 0; k < 8; k++) { const i = k % K, j = (i + 1) % K, [a, c] = dir[i], [d, e] = dir[j], w = a * e - c * d; out.set([(h[i] * e - h[j] * c) / w, (h[j] * a - h[i] * d) / w], (L * 9 + k) * 4); } out[(L * 9 + 8) * 4] = this.faces[Math.floor(L / UPWARD.length)].m.wide; }
    this.area = far.map((_, L) => { let a = 0; for (let k = 0; k < K; k++) { const p = (L * 9 + k) * 4, q = (L * 9 + (k + 1) % K) * 4; a += out[p] * out[q + 1] - out[q] * out[p + 1]; } return Math.abs(a) / 8; }); this.C = new T.DataTexture(out, 9, N, T.RGBAFormat, T.FloatType); this.C.needsUpdate = true; for (const x of [t, m, o.geometry]) x.dispose();
  }
  // x, y, z: the foot; hide: as in grove.js, put()
  put(species, x, y, z, s, seed, tint, hide = null) { const f = this.of[species] ?? this.of[0]; this.rows.push([x, y, z, s, seed, tint, f[Math.floor(seed * 61.7) % f.length], seed * 13.3 % 1 > .5 ? 1 : 0]); this.hide.push(hide); }
  build() {
    const { core, u } = this, order = this.rows.map((r, i) => [r[0] * r[0] + r[2] * r[2], i]).sort((a, b) => a[0] - b[0]).map(q => q[1]); this.n = order.length; if (!this.n) return; this.d = new Float32Array(order.flatMap(i => this.rows[i])); this.hides = order.map(i => this.hide[i]).map((h, i) => h && { h, i, off: 0, up: 0, y: this.d[i * 8 + 1], s: this.d[i * 8 + 3] }).filter(Boolean); this.rows = null;      // from the middle outwards: near ones hide the far ones first
    const uf = { uFarA: v(this.A), uFarB: v(this.B), uFace: v(this.uFace), uCut: v(this.C), uKind: u.uKind, uBark: u.uBark, uZoom: u.uZoom, uSwap: u.uSwap }, K = this.corners, q = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(Array.from({ length: K * 3 }, (_, i) => i % 3 ? 0 : i / 3)), 3)).setIndex(K === 4 ? [0, 1, 2, 0, 2, 3] : K === 6 ? [0, 2, 4, 0, 1, 2, 2, 3, 4, 4, 5, 0] : [0, 2, 4, 0, 4, 6, 0, 1, 2, 2, 3, 4, 4, 5, 6, 6, 7, 0]), AT = [['iT', 4, 0], ['iF', 4, 4]], g = core.inst(q, this.d, 8, AT), mk = (d, o) => { const m = core.mk(FAR_V, FAR_F, uf, { side: T.DoubleSide, ...o }); Object.assign(m.defines, d); return m; }; this.g = g;
    // groups of trees that stand together: what the camera does not see is left out, near groups are drawn first
    let G = g; if (this.groups) { this.tiles = this.tile(96); G = this.G = core.inst(q, new Float32Array(this.d.length), 8, AT); this.last = ''; }
    core.add(G, this.mat = mk({}, { alphaToCoverage: true }), core.main, 2); if (this.spots) { const flat = core.inst(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3)).setIndex([0, 1, 2, 1, 3, 2]), G.userData.b.array, 8, AT); for (const n of ['iT', 'iF']) flat.setAttribute(n, G.getAttribute(n)); this.flat = flat; core.add(flat, core.mk(SPOT_V, SPOT_F, { uFace: uf.uFace, uCut: uf.uCut }, { side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.ZeroFactor, blendDst: T.SrcColorFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }), core.main, 1); }
    core.add(g, mk({ MIRROR: 1 }), core.refl); core.add(g, mk({ SHADE: 1 }), core.shFar); }
  tile(size) { const by = new Map(), { d, n } = this; for (let i = 0; i < n; i++) { const k = Math.floor(d[i * 8] / size) + ',' + Math.floor(d[i * 8 + 2] / size); by.has(k) || by.set(k, []); by.get(k).push(i); } return [...by.values()].map((list, id) => { const box = new T.Box3(), p = new T.Vector3(); for (const i of list) { const o = i * 8, h = this.uFace[d[o + 6]], r = h.z * d[o + 3]; box.expandByPoint(p.set(d[o] - r, d[o + 1], d[o + 2] - r)); box.expandByPoint(p.set(d[o] + r, d[o + 1] + h.y * 2 * d[o + 3], d[o + 2] + r)); } return { id, list, box, mid: box.getCenter(new T.Vector3()) }; }); }
  step(cam, fr) { if (!this.G) return; const c = cam.position, seen = this.tiles.filter(t => fr.intersectsBox(t.box)); for (const t of seen) t.far = Math.round(Math.hypot(t.mid.x - c.x, t.mid.y - c.y, t.mid.z - c.z) / 40); seen.sort((a, b) => a.far - b.far || a.id - b.id); const key = seen.map(t => t.id).join(); if (key === this.last) return; this.last = key;
    const a = this.G.userData.b.array, d = this.d; let n = 0; for (const t of seen) for (const i of t.list) if (d[i * 8 + 3] > 0) copy(a, n++ * 8, d, i * 8, 8); this.core.upload(this.G, n); if (this.flat) this.flat.instanceCount = n; this.seen = [seen.length, n]; }
  // when a tower opens or closes
  hidden() { let ch = false; for (const q of this.hides ?? []) { const x = q.h.gone(), y = q.h.up(); if (x !== q.off || y !== q.up) { const a = this.g.userData.b.array; q.off = x; q.up = y; a[q.i * 8 + 1] = q.y + y; a[q.i * 8 + 3] = q.s * (1 - x); ch = true; } } if (ch) { this.core.upload(this.g, this.n); this.last = ''; } return ch; }
}
