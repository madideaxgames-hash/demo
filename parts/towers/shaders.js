// The materials of the towers: place() puts a vertex where the storeys stand and cuts the tower with a level plane, SOLID paints everything that is built,
// PANE is the glass of the closed storeys (mirror of the surroundings, a room by formula behind it), RAIL the thin clear glass of railings and of the opened storey.
import { HEAD, LIGHT, NOISE } from '../../engine/glsl.js?v=aa56b5fa';
import { AROUND } from '../../engine/around.js?v=aa56b5fa';

// The base colours, linear. Others may take them (index.js, look), so that what they draw agrees with the towers. rail, frame and fin are the middle of a range: every piece has its own tone
export const LOOK = { band: [.835, .812, .772], soffit: [.45, .285, .16], deck: [.52, .485, .43], rail: [.415, .3275, .2325], frame: [.0525, .0495, .0475], fin: [.3015, .1905, .095], cap: [.042, .037, .032] };
const rgb = c => `vec3(${c.map(x => x.toFixed(4))})`;

// A tower that opens is up to four blocks of storeys, each moves for itself (index.js, blocks). uBlock: the level planes it lies between, how far it has risen, how far it has melted away;
// uEdge: its first and its last storey, how far the glass of the last one has melted (there it was cut). uGone: how far a whole tower is gone (it stood in the way)
const PLACE = `
#ifdef FADE
#define MELTED .999
#else
#define MELTED .5       // without the pattern a thing is there or not
#endif
uniform vec4 uAx, uBlock[8], uEdge[8], uFloor; uniform vec2 uGone; uniform float uOnly; in vec3 position; in vec4 aN, aC, iA, iB;      // uFloor: level of storey 1, height of a storey; iA: place of the frame, tower (2: the podium); iB: storey, edges hidden under the ribbon, zones of fins over the ribbon, 0: a storey, 1..4: a mesh that exists once, drawn for this block
// a tower that is gone is still there in the picture that the glass of the other one mirrors (uOnly is set while that is taken)
vec4 gB, gE;      // the block of this vertex
int blockOf(int t, float n){ int b=t*4, g=b; if(n>uEdge[b+1].x-.5) g=b+1; if(n>uEdge[b+2].x-.5) g=b+2; if(n>uEdge[b+3].x-.5) g=b+3; return g; }
float goneOf(int t){ return uOnly>-.5?0.:uGone[t]; }
bool bit(float m, float i){ return mod(floor(m/exp2(i)),2.)>.5; }
vec3 place(out vec3 N, out float ok, out float n, out float cap, out float y0){
  int t=int(iA.w+.5), k=int(aN.w+.5); vec4 D=floor(aC*255.+.5); bool once=iB.w>.5; n=once?D.r:iB.x; gB=vec4(-1e5,1e5,0.,0.); gE=vec4(0.,99.,0.,0.); if(t<2){ int g=once?t*4+int(iB.w-.5):blockOf(t,n); gB=uBlock[g]; gE=uEdge[g]; } ok=n>gE.y+.5||n<gE.x-.5?0.:1.;
#ifndef GLASS
  if(once&&k==0&&abs(n-gE.x+1.)<.5) ok=1.;       // the upright ribbons reach over two storeys: their upper half goes with the upper block
  if(!once&&k==0&&D.r>.5&&bit(iB.y,D.r-1.)) ok=0.;
#endif
  if(uOnly>-.5&&abs(iA.w-uOnly)>.5) ok=0.;
  float y=position.y+iA.y; y0=(t<2?uFloor.x+uFloor.y*(n-1.):0.)+gB.z; cap=y>gB.y?1.:0.; y=clamp(y,gB.x,gB.y)+gB.z;
  N=vec3(aN.x*uAx.x+aN.z*uAx.z,aN.y,aN.x*uAx.y+aN.z*uAx.w)/127.; return vec3(iA.x+position.x*uAx.x+position.z*uAx.z,y,iA.z+position.x*uAx.y+position.z*uAx.w); }
`;
// the lamps of a flat: what light a room has in the evening. q: which corner of the storey (4, 5: the small flats), k: what room
const ROOM = `uniform float uLitK;
vec3 roomLit(float t, float n, float q, float k){ if(k>4.5) return vec3(1.,.72,.42); float h=h1(vec2(q*7.3+k*3.1+t*37.,n*1.7+3.)), g=h1(vec2(n*2.3+k,q*5.1+t*11.)); float home=h1(vec2(q*3.7+t*19.+.5,n*2.9+1.)), share=(home<.52?.05:k<.5?.85:k<1.5?.50:.42)*uLitK*uLit/.42;      // home: in half of the flats nobody is at home or they sleep
  return h<share?mix(vec3(1.,.47,.16),vec3(1.,.67,.36),fract(h*91.))*(.50+1.05*pow(fract(g*37.),1.6)):vec3(0); }
float cornerOf(vec2 p, float t, float n){ float c=t>.5&&n>16.5?4.:0.; return (p.x<c?0.:1.)+(p.y<0.?0.:2.)+(t>.5&&n<16.5&&abs(p.x)<5.?4.:0.); }
`;
// the ordered pattern of a thing that melts away
export const MELT = `float melt(){ return fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))); }
`;

export const SOLID_V = HEAD + '#define VERT\n#define NOTEX\n' + NOISE + PLACE + ROOM + `out vec3 vP, vN, vL; out vec4 vD; flat out vec4 vI; flat out vec3 vW; flat out ivec2 vK;
// the picture of the lamps that belongs to a soffit or a floor (index.js, pools)
int layer(int t, float n, float up, vec2 p){ if(t==2) return 6; if(up<0.){ if(t==0) return n>23.5?3:n>16.5&&n<17.5&&p.x<2.&&p.y>0.&&p.x>-11.1&&p.y<11.1?2:0; return n>19.5?5:n>16.5&&n<17.5?4:n>18.5?-1:n>17.5?7:1; }
  if(t==0) return n>23.5?-1:n>22.5?3:n>14.5&&n<15.5&&p.x<2.&&p.y>0.&&p.x>-11.1&&p.y<11.1?2:0; return n>17.5?-1:n>16.5?7:n>15.5?4:1; }
void main(){ float ok,n,cap,y0; vP=place(vN,ok,n,cap,y0); int k=int(aN.w+.5), t=int(iA.w+.5); vL=vec3(position.x,vP.y-y0,position.z); vD=vec4(aC.gba,cap); float z=0.; if((k==3||k==15)&&iB.w<.5&&bit(iB.z,floor(aC.r*255.+.5))) z=1.;
  vI=vec4(n,float(t),z,gB.w); if(t<2) vI.w=max(vI.w,goneOf(t)); if(vI.w>MELTED) ok=0.; vK=ivec2(k,abs(aN.y)>100.?layer(t,n,aN.y,position.xz):-1); vW=uLampOn>.001&&t<2?roomLit(float(t),aN.y<-60.?n-1.:n,cornerOf(position.xz,float(t),n),0.):vec3(0);
  if(uLampOn>.001&&t<2&&abs(n-gE.y)<.5) vW=max(vW,vec3(.90,.58,.30)*gE.z);      // the opened storey lights its own balconies
  gl_Position=ok>.5?projectionMatrix*viewMatrix*vec4(vP,1.):vec4(2.,2.,2.,1.); }`;

export const SOLID_F = HEAD + LIGHT + AROUND + MELT + `
in vec3 vP, vN, vL; in vec4 vD; flat in vec4 vI; flat in vec3 vW; flat in ivec2 vK; out vec4 o; uniform vec4 uFloor; uniform sampler2DArray uPools; uniform vec4 uPoolAt[8], uOver, uAx; uniform vec2 uOverC; const vec3 WARM=vec3(1.,.64,.33);
// what a soft metal mirrors: the photographs of the surroundings, strongly blurred, the bright sky a little stronger
vec3 soft(vec3 R, float l){ return vP.y<34.?textureLod(uEnv,R,l).rgb:textureLod(uEnv2,R,l).rgb; }
// the light of a storey or a flat under the finger: uOver: tower, storey, how strong, 1: only one corner (uOverC)
float over(){ if(uOver.z<.002||abs(vI.y-uOver.x)>.5||abs(vI.x-uOver.y)>.5) return 0.; if(uOver.w<.5) return uOver.z; vec2 p=vL.xz; float c=uOver.x>.5&&uOver.y>16.5?4.:0.; if(uOver.w>1.5) return abs(p.x)<6.&&p.y*uOverC.y>0.?uOver.z:0.; return (p.x-c)*uOverC.x>0.&&p.y*uOverC.y>0.?uOver.z:0.; }
void main(){
#ifdef FADE
  if(vI.w>0.&&melt()<vI.w) discard;
#endif
  int k=vK.x; THING(k==0||k==12?T_BAND:k==1?T_WALL:k==2||k==17||k==7?T_SOFFIT:k==3||k==15||k==11?T_FIN:k==4||k==16?T_FRAME:k==5||k==9||k==10||k==14?T_DECK:-1) vec3 N=normalize(vN), V=cameraPosition-vP; float dist=length(V); V/=dist; if(!gl_FrontFacing) N=-N; vec3 a=abs(vec3(N.x*uAx.x+N.z*uAx.y,N.y,N.x*uAx.z+N.z*uAx.w)); vec3 L=vL; float px=max(length(dFdx(vP)),length(dFdy(vP)))*SIZE, tone=vD.x, ao=vD.z, fine=1.-smoothstep(.004,.02,px), mid=1.-smoothstep(.02,.12,px);
  float high=vI.y<1.5?L.y+uFloor.x+uFloor.y*(vI.x-1.):vP.y; vec2 q=(a.y>.6?L.xz:a.x>a.z?vec2(L.z,high):vec2(L.x,high))*SIZE; vec3 c=vec3(.8), e=vec3(0), F0=vec3(0); float r=.8, sp=.25, lod=6., night=uLampOn, day=1.-uLampOn; 
#ifdef PAINT
  vec2 w_=vec2(N.x*uAx.x+N.z*uAx.y,N.x*uAx.z+N.z*uAx.w), pq=a.y>.6?vec2(q.x,-q.y):vec2(a.x>a.z?-q.x*sign(w_.x):q.x*sign(w_.y),q.y);
#endif
  bool flatFace=max(a.x,a.z)>.985; float open=1.;
  if(k==0||k==12){                                             // the white ribbon: fine pale concrete with joints, a little dust under the upper edge
    c=(k==0?${rgb(LOOK.band)}:vec3(.74,.72,.68))*(.955+.075*fbm3(q*vec2(.45,.8)+vI.x*3.7)); float st=fbm3(vec2(q.x*2.6,q.y*.22)+vI.x*1.3); c*=mix(vec3(1),vec3(.90,.885,.86),smoothstep(.48,.80,st)*.75*step(a.y,.6)); if(flatFace&&k==0){ float j=abs(fract(q.x/2.6+.5)-.5)*2.6; c*=1.-.34*(1.-smoothstep(.005,.007+px,j))*min(.012/max(px,.012),1.); }
    PIC(c,pq) DYE(c) r=.42; sp=.55; GLOSS(r,sp) F0=vec3(MIRR(.045)); lod=5.; if(a.y>.8&&vN.y<0.) ao*=.80;
    if(k==0&&vI.y<1.5&&night>.001){ float h=vL.y; float on=vW.x>.001?1.:.35; e+=c*WARM*uOwn*night*on*(vN.y<-.35?.20:.055)*(1.+2.*vD.y); e+=c*vW*night*.10; }   // the light of the soffits lies on the edge
    if(k==0&&vI.y>1.5) e+=c*WARM*uOwn*night*(vN.y<-.35?.55:.06); }
  else if(k==1){ vec2 g=q/vec2(2.4,1.65); vec2 f=abs(fract(g)-.5); c=vec3(.595,.572,.530)*(.90+.16*fbm3(q*.55+7.)+.05*(vn(q*13.)-.5)*mid)*(.965+.07*h1(floor(g)+3.)); float st=fbm3(vec2(q.x*3.1,q.y*.18)); c*=1.-.13*smoothstep(.5,.85,st); c*=1.-.32*(1.-smoothstep(.004,.006+px,min((.5-f.x)*2.4,(.5-f.y)*1.65)))*min(.01/max(px,.01),1.)*step(1.5,vI.y);
    vec2 h=(abs(fract(g)-.5)-vec2(.32,.30))*vec2(2.4,1.65); c*=1.-.45*(1.-smoothstep(.014,.019,length(h)))*fine*step(1.5,vI.y); PIC(c,pq) DYE(c) r=.74; sp=.25; GLOSS(r,sp) e=c*vW*night*.22; }
  else if(k==2||k==17){ vec2 g=k==17?L.zx:(abs(L.x)>abs(L.z)?L.zx:L.xz).yx; if(vI.y>1.5) g=L.xz; g*=SIZE; float w=k==17?.145:.115, b=g.x/w, i=floor(b), f=fract(b), m=1.-smoothstep(.02,.35,px/w); c=(k==17?vec3(.405,.230,.108):${rgb(LOOK.soffit)})*(.84+.30*mix(.5,h1(vec2(i,floor(g.y/2.7+h1(vec2(i,3.))))),m))*(1.+.22*(fbm3(vec2(g.x*24.,g.y*1.2+i))-.5)*mid)*mix(.93,.60+.40*smoothstep(0.,.10,min(f,1.-f)),m); PIC(c,g) DYE(c) r=.55; sp=.35; GLOSS(r,sp) if(k==2&&vN.y<-.5){ ao*=.9; e=c*(uSunCol*max(uSunDir.y,0.)*.20+mix(hzn(N),uZenith,.4)*uAmb.x*.17)*(1.-uNight); } }      // the floor under it throws light back
  else if(k==3||k==15||k==11||k==16){                          // bronze: warm metal, brushed upright, every blade of its own tone; 15: the blades far away, drawn on a flat face
    if(k==15){ float s=(a.x>a.z?L.z:L.x), st=.265, g=fract(s/st+.5)-.5, w=px/st, gap=smoothstep(.16-w*.5,.16+w*.5,abs(g)); tone=mix(h1(vec2(floor(s/st+.5),a.x>a.z?3.:7.)),.5,clamp(w*1.2,0.,1.)); gap*=1.-.45*clamp(w,0.,1.); ao*=mix(1.,.30,gap); open=1.-.55*gap*day; }
    else if(k==3&&a.y<.5){ float f=clamp(1.-vD.y*4.25,0.,1.); if(f>.001){ vec3 s=vec3(dot(uSunDir.xz,uAx.xy),0.,dot(uSunDir.xz,uAx.zw)), n=vec3(N.x*uAx.x+N.z*uAx.y,0.,N.x*uAx.z+N.z*uAx.w); float out_=a.x>a.z?s.z*sign(L.z):s.x*sign(L.x); ao*=1.-.72*f; open=mix(1.,mix(.34,1.,smoothstep(-.04-px,.04+px,.18*max(out_,0.)/max(dot(s,n),.02)-f*.40)),1.-uNight); } }      // the flank of a blade: the next blade takes its sun and, further in, its sky
    vec3 b=k==11?mix(vec3(.33,.255,.175),vec3(.50,.40,.29),tone):k==16?vec3(.46,.45,.43)*(.7+.5*tone):mix(vec3(.183,.109,.052),vec3(.420,.272,.138),tone*tone*.5+.5*tone); float brush=fbm3(vec2(q.x*34.,q.y*.6))*mid+.5*(1.-mid); b*=.90+.20*brush; DYE(b) c=b*.62*open; F0=b*.95*open; r=.40; sp=.5; lod=k==11?4.5:5.4;
#ifdef PAINT
    GLOSS(r,sp) lod*=clamp(r/.40,.05,1.25); F0=min(F0*gDc.a,vec3(.98)); c*=clamp(1.35-.35*gDc.a,0.,1.);
#endif
  }
  else if(k==4){ c=mix(vec3(.030,.029,.029),vec3(.075,.070,.066),tone); DYE(c) F0=vec3(.10,.095,.09)*MIRR(1.); r=.42; sp=.6; GLOSS(r,sp) e=vW*night*.012; }
  else if(k==5||k==14||k==10){ vec2 sz=k==5?vec2(.9,.6):k==14?vec2(1.2):vec2(.8,.8); vec2 g=L.xz*SIZE/sz; if(k!=14) g.x+=.5*mod(floor(g.y),2.); vec2 f=abs(fract(g)-.5); float j=smoothstep(.5-.008/sz.x-px*.6,.5,max(f.x,f.y))*(1.-smoothstep(.015,.07,px)); c=(k==5?${rgb(LOOK.deck)}:k==14?vec3(.60,.565,.505):vec3(.42,.405,.38))*(.92+.13*mix(.5,h1(floor(g)),1.-smoothstep(.1,.5,px)))*(.96+.08*fbm3(L.xz*SIZE*1.7))*(1.-.42*j);
    if(k==14&&a.y<.5) c=vec3(.52,.49,.44)*(.92+.12*fbm3(q*vec2(1.2,3.))); PIC(c,pq) DYE(c) r=k==14?.30:.66; sp=k==14?.7:.35; GLOSS(r,sp) }
  else if(k==6){ c=vec3(.9,.8,.65); e=vec3(1.,.70,.38)*uOwn*mix(.9,11.,night)*(vI.y>1.5||dot(vW,vec3(1))>0.||night<.01?1.:.25); r=.5; }
  else if(k==7){ c=vec3(.080,.054,.036); r=.6; sp=.3; e=c*(mix(hzn(N),uZenith,.4)*uAmb.x*.30+uSunCol*max(uSunDir.y,0.)*.06)*(1.-.8*uNight); }
  else if(k==8) c=vec3(.76,.735,.69)*(.97+.05*fbm3(q));
  else if(k==9){ c=vec3(.56,.54,.50)*(.90+.2*fbm3(q*.9)); PIC(c,pq) DYE(c) r=.85; GLOSS(r,sp) }
  else if(k==13){ c=vec3(.085,.060,.040)*(.7+.6*vn(L.xz*9.)); r=1.; sp=0.; }
  // the light of the small lamps in the soffits: pools on the floors, halos round the lamps; the light of the rooms near the glass
  if(night>.001&&vD.y>.5&&vK.y>=0){ vec4 A=uPoolAt[vK.y]; vec2 g=(L.xz-A.xy)/A.zw+.5; vec2 s=texture(uPools,vec3(g,float(vK.y))).rg; float on=vI.y>1.5?1.:vK.y>1?.78:vW.x>.001?.25+.55*min(vW.x,1.):.10; e+=c*WARM*uOwn*night*on*(vN.y>0.?s.x*(vK.y==6?.62:vK.y==3||vK.y==5?.80:.55):s.y*2.6+(vK.y==3||vK.y==5?.20:.07)); }
  if(night>.001&&vI.y<1.5&&vD.y>.5&&a.y>.7){ vec2 h=vI.y>.5?vec2(vI.x>16.5?11.:15.,11.):vec2(11.); vec2 p=abs(L.xz-vec2(vI.y>.5&&vI.x>16.5?4.:0.,0.))-h; float d=max(max(p.x,p.y),0.); e+=c*vW*night*uWinGlow*.24*exp(-d*.95); }
  if(night>.001&&vI.y<1.5&&(k==8||k==9||k==14||k==16)) e+=c*WARM*uOwn*night*(a.y>.7?.34:.42);      // the rooms of an opened storey are lit
  if((k==3||k==15)&&night>.001){ float w=vI.y>1.5?.55*exp(-(vP.y-.45)*.55)+.7*exp(-(5.2-vP.y)*.8):vI.z*2.1*pow(clamp(1.-(vL.y-.2)/3.1,0.,1.),2.5)+.022; if(vI.y<.5&&vI.x>24.5) w=N.y<-.5?.24:N.y>.5?0.:.06; e+=c*vec3(1.,.56,.25)*uOwn*night*w*2.6; }       // a line of light at the foot of the blades where they stand on the ribbon
  if(k==18||vD.w>.99&&vN.y>.5){ c=${rgb(LOOK.cap)}; e=vec3(0); F0=vec3(0); r=.9; sp=0.; ao=1.; }      // the edge of the cut
  float gl=over(); if(gl>.001) e+=c*vec3(1.,.66,.34)*gl*(k==0||k==2||k==11?mix(3.2,.55,uNight):mix(1.1,.16,uNight));
#ifdef LITE
  if(k==2||k==5||k==17) gSky=.6;
#endif
  if(dot(F0,vec3(1))>0.){ gSky=0.; vec3 R=reflect(-V,N); float f=pow(clamp(1.-dot(N,V),0.,1.),5.); vec3 env=soft(R,lod+clamp(px*3.,0.,1.)); vec3 F=F0+(max(vec3(1.-r),F0)-F0)*f; e+=env*F*ao*(1.-.6*uRain*day)*mix(1.,.85,uSnow); }
  if(k<=1||k==12) gSnow=1.; if(k==5||k==17||k==10) gSnow=vI.y<1.5&&vI.x<16.5&&a.y>.5?.28:.85; if(vN.y>.5&&k==9) gSnow=0.; if(k==14||k==18||vD.w>.99) gSnow=0.; if(vI.y<1.5&&k==8) gSnow=0.;
  vec3 col=lit(vP,Surf(c,N,r,sp,ao,0.,e));
  if(k==3||k==15||k==11||k==16) col+=F0*uSunCol*ggx(N,V,uSunDir,.46,.75)*gSun*.62*(k==15?.6:1.)*exp(-dist*uFog);
  o=vec4(col,1.); }`;

export const GLASS_V = HEAD + '#define VERT\n#define NOTEX\n#define GLASS\n' + NOISE + PLACE + ROOM + `uniform vec4 uRoom[ROOMS2]; uniform vec4 uCell[CELLS]; flat out vec4 vPic; flat out vec2 vPic2; out vec3 vP, vQ; out float vU; flat out vec3 vN, vNl; flat out vec4 vBox, vR, vI, vG; flat out vec3 vW;       // vQ: in the frame of the tower, y over the floor; vR: kind, which walls are glass, height, number; vI: storey, pane, what stands before it, tower; vG: melted, curtains at the left and at the right, seed of the room
void main(){ float ok,n,cap,y0; vP=place(vN,ok,n,cap,y0); int id=int(aN.w+.5), t=int(iA.w+.5); vec4 D=floor(aC*255.+.5); vBox=uRoom[id*2]; vR=uRoom[id*2+1]; vU=D.b/255.;
  { vec2 c=vec2(mod(floor(vR.x/16.),64.),floor(vR.x/1024.))-1.; int m=int(vR.y+.5); vR.x=mod(vR.x,16.); bool x=c.x>=0.&&(c.y<0.||abs(aN.x)>abs(aN.z)); float n_=x?c.x:c.y; vec4 cl=n_<0.?vec4(3.):uCell[int(n_+.5)]; vPic2=cl.zw; vPic=n_<0.?vec4(-1.):vec4(n_,cl.xy,x?((m&2)==2?1.:0.):((m&8)==8?3.:2.)); }       // the picture of the room: cell, how far outside its eye stood, how deep it goes, on which wall of the box: 0 -x, 1 +x, 2 -z, 3 +z; vPic2: how high the picture is, how far behind that wall it begins
  float m=D.a; vI=vec4(n,D.g,mod(m,16.),float(t)); vQ=vec3(position.x,vP.y-y0,position.z); if(t==2) vQ.y-=.45; vNl=aN.xyz/127.;
  vec2 mdl=vec2(vBox.x+vBox.y,vBox.z+vBox.w)*.5; vW=uLampOn>.001?roomLit(float(t),n,cornerOf(mdl,float(t),n),vR.x):vec3(0); 
  float clear=gE.z*step(abs(n-gE.y),.5); vG=vec4(t<2?max(max(gB.w,goneOf(t)),clear):0.,mod(floor(m/16.),2.),mod(floor(m/32.),2.),h1(vec2(float(id)*3.7+float(t)*11.,n*3.1+1.)));

#ifdef CLEAR
  vG.x=clear*(1.-gB.w); if(vG.x<.004) ok=0.;
#else
  if(vG.x>MELTED) ok=0.;
#endif
  gl_Position=ok>.5?projectionMatrix*viewMatrix*vec4(vP,1.):vec4(2.,2.,2.,1.); }`;

// The coating of the glass, uCoat: how much it mirrors when seen straight on, how blue the mirror is, blue of the sky that lies on it from any side, how much brighter the sky is in it. Blue only by day, the mirror until the lamps are lit
const COAT = `
uniform vec4 uCoat; float coatDay(){ return smoothstep(.08,.45,uSunDir.y)*(1.-uNight)*(1.-.75*uRain); }
vec3 coat(vec3 S, vec3 R, float day){ float up=smoothstep(-.03,.12,R.y)*(1.-uLampOn)*(1.-.75*uRain); return S*mix(vec3(1),vec3(.76,.98,1.22),uCoat.y*day)*(1.+uCoat.w*up)+uZenith*uCoat.z*day; }
`;

// A room behind the glass by formula: the look is followed into the box of the real room (its walls are where plan.json has them) and meets walls, floor, ceiling and a few pieces of furniture
const PHOTO = `
uniform sampler2D uRoomC, uRoomL; uniform vec2 uRoomG; flat in vec4 vPic; flat in vec2 vPic2;        // uRoomG: columns, rows
// A furnished flat seen through the glass: its picture was taken from outside (tools/rooms.py). The look is followed through the picture (x, y, how near) until something in it stands before the look: a straight line there.
// k: the way to that thing; li: light of the lamps against its mean, daylight against the brightest place; glow: a lamp itself; open_: how much of the glass of another side is seen here
struct Shot { vec3 c; vec2 li; float glow, k, open_; };
Shot photo(vec3 p, vec3 d, float seed, float px){
  int w=int(vPic.w+.5); bool x=w<2; float sg=(w&1)==1?1.:-1., rs=x?-sg:sg, D=vPic.y, C=D/(D+vPic.z), line=x?(sg>0.?vBox.y:vBox.x):(sg>0.?vBox.w:vBox.z), wide=x?vBox.w-vBox.z:vBox.y-vBox.x, mid=x?(vBox.z+vBox.w)*.5:(vBox.x+vBox.y)*.5, h=vPic2.x; bool pub=h>4.;
  if(pub){ float n=max(floor(wide/11.5+.5),1.), at=(x?p.z:p.x)-mid; wide/=n; mid+=(clamp(floor(at/wide+n*.5),0.,n-1.)+.5-n*.5)*wide; }       // a long room shows its picture several times
  float z0=(line-(x?p.x:p.z))*sg-vPic2.y, dz=max((x?d.x:d.z)*-sg,.04), u=((x?p.z:p.x)-mid)*rs, du=(x?d.z:d.x)*rs, t0=-z0/dz, t1=(vPic.z-z0)/dz;
  vec3 A=vec3(clamp((u+du*t0)/wide+.5,.004,.996),clamp((p.y+d.y*t0)/h,.004,.996),1.), S=vec3((u+du*t1)/wide*C+.5,((p.y+d.y*t1)/h-.5)*C+.5,0.)-A;
  vec2 far=(step(0.,S.xy)-A.xy)/(S.xy+vec2(1e-5)); S*=clamp(min(far.x,far.y),.002,1.);
  vec2 size=vec2(textureSize(uRoomL,0))/uRoomG, cell=vec2(mod(vPic.x+.01,uRoomG.x),(vPic.x+.01)/uRoomG.x); cell=floor(cell); float lod=clamp(log2(px*size.x/wide*.8),0.,4.); int l=int(lod*.5); ivec2 n=ivec2(size)>>l, o=ivec2(cell)*n;
  #define NEAR(q) texelFetch(uRoomL,o+clamp(ivec2(vec2((q).x,1.-(q).y)*vec2(n)),ivec2(0),n-1),l).gb
#ifdef LITE
  const int M=10, B=3;
#else
  const int M=26, B=5;
#endif
  // behind: the look has passed behind a thin thing (a plant, a lamp, a chair) and waits for what is seen past it
  float a=0., b=0.; bool hit=false, behind=false; for(int i=1;i<=M;i++){ b=float(i)/float(M); vec3 q=A+S*b; vec2 e=NEAR(q); bool in_=e.y>.002&&e.y>=q.z, th=l==0&&int(e.x*255.+.5)%2==1;
    if(!in_) behind=false; else if(!(behind&&th)){ float a2=a, b2=b; vec2 f=e; for(int j=0;j<B;j++){ float m=(a2+b2)*.5; vec3 g=A+S*m; vec2 h2=NEAR(g); if(h2.y>.002&&h2.y>=g.z){ b2=m; f=h2; } else a2=m; } if(l>0||int(f.x*255.+.5)%2==0||f.y-(A.z+S.z*b2)<.05){ hit=true; b=b2; break; } behind=true; }
    a=b; }
  vec3 q=A+S*b; Shot r; float near=mix(C,1.,q.z); r.k=max((D/near-D-z0)/dz,.1); r.open_=0.;
  if(!pub&&(!hit||A.z+S.z*b<.2)){ vec2 g=vec2(q.x,1.-q.y)*vec2(n)-.5, f=fract(g); ivec2 i=ivec2(floor(g)); for(int j=0;j<4;j++){ ivec2 e=ivec2(j&1,j>>1); if(texelFetch(uRoomL,o+clamp(i+e,ivec2(0),n-1),l).b<.002) r.open_+=(e.x==1?f.x:1.-f.x)*(e.y==1?f.y:1.-f.y); } }
  vec2 e=vec2(.5*exp2(lod)+.5)/size, uv=(cell+clamp(vec2(q.x,1.-q.y),e,1.-e))/uRoomG; vec3 c=textureLod(uRoomC,uv,lod).rgb; c*=c; vec2 L=textureLod(uRoomL,uv,lod).rg; r.glow=smoothstep(.91,.99,L.r); r.li=L*L*vec2(3.,1.);
  // no two flats are painted alike
  float s2=fract(seed*17.3), s3=fract(seed*61.7), pale=smoothstep(.34,.62,min(c.r,min(c.g,c.b))), woody=smoothstep(.22,.42,(c.r-c.b)/max(c.r,.02))*(1.-pale);
  if(pub){ r.c=c; return r; } c*=mix(vec3(1.),s2<.40?vec3(1.):s2<.58?vec3(.92,.86,.76):s2<.72?vec3(.80,.86,.80):s2<.86?vec3(.90,.78,.68):vec3(.74,.79,.86),pale); c*=mix(vec3(1.),s3<.5?vec3(1.):s3<.75?vec3(.58,.50,.44):vec3(1.12,1.10,1.06),woody); r.c=c; return r; }
`;
const INSIDE = `
struct Hit { vec3 c; float glow; vec3 q; float k; };          // colour, how much of it is a lamp, the place, the way to it
bool cube(vec3 p, vec3 iv, vec3 c, vec3 h, inout float k, out float top){ vec3 a=(c-h-p)*iv, b=(c+h-p)*iv, lo=min(a,b), hi=max(a,b); float n=max(max(lo.x,lo.y),lo.z), f=min(min(hi.x,hi.y),hi.z); top=lo.y>=n-1e-4?1.:0.; if(n<f&&n>0.&&n<k){ k=n; return true; } return false; }
vec3 beyond(vec3 d){ return skyCol(normalize(vec3(d.x,max(d.y,.02),d.z)))*mix(.42,.55,uNight); }
// The rooms that have no picture: bathrooms behind milky glass, the sky lounge, the hall round the lifts
Hit inside(vec3 p, vec3 d, vec3 dw, float seed, float px){
  vec3 lo=vec3(vBox.x,0.,vBox.z), hi=vec3(vBox.y,vR.z,vBox.w), iv=1./(d+vec3(1e-5)), t=max((lo-p)*iv,(hi-p)*iv); float k=min(min(t.x,t.y),t.z), s2=fract(seed*17.3), s3=fract(seed*61.7); int kind=int(vR.x+.5), mask=int(vR.y+.5); vec3 q=p+d*k, sz=hi-lo, md=(lo+hi)*.5; Hit h; h.glow=0.;
  vec3 wall=mix(vec3(.80,.765,.70),s2<.33?vec3(.62,.63,.58):s2<.6?vec3(.70,.60,.49):vec3(.76,.74,.70),step(.40,s3)), wood=mix(vec3(.46,.29,.165),vec3(.34,.225,.14),s2); vec3 c; int side=k==t.x?(d.x<0.?0:1):(d.z<0.?2:3);
  if(k==t.y){ if(d.y>0.){ c=vec3(.84,.83,.80); vec2 e=min(q.xz-lo.xz,hi.xz-q.xz); float cove=smoothstep(.16,.0,abs(min(e.x,e.y)-.42)); h.glow=cove*.22; if(kind>=5){ vec2 g=abs(fract(q.xz/1.8)-.5)*1.8; h.glow+=smoothstep(.10,.05,length(g)); } }
    else { c=kind==4||kind>=5?vec3(.56,.53,.48)*(.93+.14*mix(.5,h1(floor(q.xz/.9)),1.-smoothstep(.1,.5,px))):wood*(.86+.28*mix(.5,h1(vec2(floor(q.x/.16),floor(q.z/1.9))),1.-smoothstep(.02,.1,px))); vec2 r=abs(q.xz-md.xz)-sz.xz*vec2(.27,.25); if(kind<4&&max(r.x,r.y)<0.) c=mix(vec3(.62,.58,.52),mix(vec3(.30,.33,.36),vec3(.55,.40,.30),s2),step(.45,s3)); } }
  else if((mask>>side&1)==1){ c=vec3(0); float w=k==t.x?q.z:q.x; float bar=smoothstep(.045+px,.045,abs(fract(w/1.27+.5)-.5)*1.27); h.c=mix(beyond(dw),vec3(.02),max(bar,smoothstep(.10,.08,min(q.y,vR.z-q.y)))); h.q=q; h.k=k; h.glow=-1.; return h; }      // the glass of the other side: the sky
  else { float w=k==t.x?q.z-md.z:q.x-md.x, y=q.y; c=wall;
    if(kind==9||kind==5){ vec2 g=vec2(w/1.3,y); float v=abs(fbm(vec2(w*.9+seed*7.,y*.55)+fbm3(vec2(w,y)*1.2))-.47); c=vec3(.70,.63,.53)*mix(.72,1.,smoothstep(0.,.05+px,v)); float sl=smoothstep(.035+px,.03,abs(fract(g.x)-.5)*1.3); h.glow=sl*.50; c=mix(c,vec3(.95,.80,.55),sl); }      // stone with upright lines of light
  }
  // furniture
  float top=0.; vec3 fab=mix(vec3(.55,.51,.45),mix(vec3(.30,.33,.35),vec3(.48,.34,.24),s2),step(.5,s3)); vec2 m=md.xz;
#ifdef LITE
  if(px<.03)
#endif
  {
  if(kind==5){ for(int i=0;i<2;i++){ vec3 s=vec3(m.x+(float(i)-.5)*9.,.36,m.y+(float(i)-.5)*6.); if(cube(p,iv,s,vec3(1.2,.34,.5),k,top)) c=fab*mix(.75,1.,top); } if(cube(p,iv,vec3(m.x,1.5,m.y),vec3(3.2,1.5,2.2),k,top)) { c=vec3(.52,.36,.22)*(.85+.3*step(.5,fract((p.x+d.x*k+p.z+d.z*k)/.3))); } }
  }
  h.c=c; h.q=p+d*k; h.k=k; return h; }
`;

export const PANE_F = HEAD + LIGHT + AROUND + COAT + MELT + `
in vec3 vP, vQ; in float vU; flat in vec3 vN, vNl; flat in vec4 vBox, vR, vI, vG; flat in vec3 vW; out vec4 o; uniform vec4 uOver, uAx; uniform vec2 uOverC; float fine_(float px){ return 1.-smoothstep(.02,.10,px); }
${PHOTO}${INSIDE}
float over(){ if(uOver.z<.002||abs(vI.w-uOver.x)>.5||abs(vI.x-uOver.y)>.5) return 0.; if(uOver.w<.5) return uOver.z; float c=uOver.x>.5&&uOver.y>16.5?4.:0.; if(uOver.w>1.5) return abs(vQ.x)<6.&&vQ.z*uOverC.y>0.?uOver.z:0.; return (vQ.x-c)*uOverC.x>0.&&vQ.z*uOverC.y>0.?uOver.z:0.; }
void main(){
#ifdef FADE
  if(vG.x>0.&&melt()<vG.x) discard;
#endif
  THING(T_GLASS) vec3 W=vP-cameraPosition; float dist=length(W); W/=dist; int kind=int(vR.x+.5), before=int(vI.z+.5); float H=vR.z, px=dist*uEnvC.w, fine=fine_(px), seed=vG.w, y=vQ.y; bool pod=vI.w>1.5;
  vec3 N=normalize(vN); vec2 n2=normalize(N.xz), t2=vec2(-n2.y,n2.x); float m=dot(vP.xz,t2), a=h1(vec2(vI.y+vI.w*53.,vI.x*1.3+2.)), b=h1(vec2(vI.x*2.1+7.,vI.y+vI.w*29.)), xx=vU, nz=y/H-.5;
  // every pane hangs a little differently and is a little bent
  float ga=(a-.5)*.012+(xx-.5)*(.006+.010*b)+fine*sin(m*1.9+y*.8+a*6.3)*.0014, gb=(b-.5)*.009+nz*(.004+.008*a)+fine*cos(y*2.1+m*.5+b*6.3)*.0014; if(pod){ ga*=.5; gb*=.5; }
  if(uRain>.01&&px<.012&&uSnow<.5&&before==0){ vec2 g=vec2(m,y)*26., c=floor(g); float h=h1(c+vI.x*3.); vec2 q=fract(g)-.5-(vec2(h1(c+5.),h1(c+9.))-.5)*.4; float r=.12+.26*fract(h*9.); if(h<uRain*.4&&length(q)<r){ ga+=q.x*.8; gb+=q.y*.8; } }
  vec3 G=normalize(N+vec3(t2.x*ga,gb,t2.y*ga)), R=reflect(W,G), amb=mix(hzn(N),uZenith,.42); float nv=max(-dot(W,G),.02), day=coatDay(), F0=MIRR(mix(uCoat.x,.17,uLampOn)*(pod?mix(.55,.60,uLampOn):1.)), F=F0+(1.-F0)*pow(1.-nv,5.), sh=sunShadow(vP,N);
  float sd=dot(R,uSunDir); vec3 S=coat(around(vP,R,int(min(vI.w,1.)+.5),vP.y-y,dist,0.),R,pod?day*.35:day)+uGlow*pow(max(sd,0.),22.)*2.2*(1.-uNight); S*=HUE*BRIGHT;
  // the way of the mirrored ray through the balcony or under the canopy: its ceiling, floor and railing
  float nr=max(dot(R.xz,n2),.05), aa=max(px*1.2,.006)+.01; vec3 wood=vec3(.50,.300,.150), warm=vec3(1.,.66,.36)*uLampOn;
  if(before==1||before==2||before==3){ float B=before==1?2.2:before==2?1.5:2.6, top=before==3?H:2.88, yy=y+R.y*B/nr;
    if(before!=3){ S*=mix(1.,.82,smoothstep(1.03+aa,1.03-aa,yy)); S=mix(S,amb*vec3(.30,.24,.18),smoothstep(.03+aa,.03,abs(yy-1.04))*.03/(.03+aa*.5)); }
    float s=clamp((top-y)/max(R.y,.01)*nr/B,0.,1.); S=mix(S,wood*(amb*mix(.20,.60,s)+vW*uWinGlow*uLampOn*.5*(1.-s)+warm*(pod?.75:.42)),smoothstep(top-aa,top+aa,yy));
    S=mix(S,vec3(.50,.465,.41)*(amb*.55+uSunCol*sh*max(uSunDir.y,0.)*.55+vW*uWinGlow*uLampOn*.35+warm*.25),smoothstep(aa,-aa,yy)); }
  // the room
  vec3 dl=vec3(dot(W.xz,uAx.xy),W.y,dot(W.xz,uAx.zw)), sl=vec3(dot(uSunDir.xz,uAx.xy),uSunDir.y,dot(uSunDir.xz,uAx.zw)), am2=mix(amb,vec3(dot(amb,vec3(.25,.65,.1)))*vec3(1.04,1.,.94),.6*(1.-uNight)); vec3 p=vQ-vNl*.05; p.x=clamp(p.x,vBox.x+.01,vBox.y-.01); p.z=clamp(p.z,vBox.z+.01,vBox.w-.01); int mask=int(vR.y+.5);
  Hit h; h.c=vec3(.44,.39,.33)*mix(1.,(.50+.75*a)*(.62+.60*clamp(y/H,0.,1.)),uLampOn); h.glow=0.; h.k=2.2; h.q=p+dl*2.2; float pic=0., free_=0.; vec2 li=vec2(1.);      // far away in the light version there is no room, only its light: uneven from pane to pane, brighter near the ceiling
#ifdef LITE
  if(dist<95.||pod&&dist<160.)
#endif
  if(uNight<.95||kind>=5||max(vW.r,vW.g)*uLampOn>.003){ if(vPic.x>=0.){ Shot s=photo(p,dl,seed,px); pic=1.; li=s.li; h.k=s.k; h.q=p+dl*s.k; h.glow=s.glow; h.c=s.c; free_=s.open_; } else h=inside(p,dl,W,seed,px); }
  float dg=min(min((mask&1)==1?h.q.x-vBox.x:99.,(mask&2)==2?vBox.y-h.q.x:99.),min((mask&4)==4?h.q.z-vBox.z:99.,(mask&8)==8?vBox.w-h.q.z:99.)); dg=max(dg,0.);
  vec3 room=mix(vec3(1.),uWinGlow/1.9,uLampOn), lampAt=h.q-vec3((vBox.x+vBox.y)*.5,H-.4,(vBox.z+vBox.w)*.5); float lamp=kind>=5?.80:1.35/(1.+.15*dot(lampAt,lampAt)); vec3 Lr=vW*uWinGlow*uLampOn*1.45; if(kind>=5) Lr=vec3(1.,.70,.40)*mix(pod?1.05:.45,.82,uLampOn)*room;       // the public rooms are lit by day too
  // the sun on the floor and on the furniture behind the glass
  float sunIn=0.; if(uSunDir.y>.02&&uNight<.5){ vec2 way=vec2(sl.x>0.?((mask&2)==2?(vBox.y-h.q.x)/sl.x:99.):((mask&1)==1?(vBox.x-h.q.x)/sl.x:99.),sl.z>0.?((mask&8)==8?(vBox.w-h.q.z)/sl.z:99.):((mask&4)==4?(vBox.z-h.q.z)/sl.z:99.)); float w=min(way.x,way.y), over_=before==1?2.2:before==2?1.5:before==3?2.6:.6, l=w+over_/max(way.x<way.y?abs(sl.x):abs(sl.z),.05); sunIn=step(w,90.)*smoothstep(.1,-.1,h.q.y+sl.y*l-(H-.1)); }
  vec3 I; if(h.glow<-.5) I=h.c+Lr*vec3(.085,.065,.050); else if(pic>.5&&kind>=5) I=mix(vec3(dot(h.c,vec3(.25,.65,.1))),h.c,mix(.72,1.,uLampOn))*(mix(vec3(.93,1.,1.10),vec3(1.,.97,.94),uLampOn)*room*mix(pod?1.45:.6,.74,uLampOn)*(.80+h.glow*2.8)+uSunCol*sunIn*sh*.35); else if(pic>.5) I=h.c*(am2*uAmb.x*.62*li.y*(before==0?1.12:.86)+uSunCol*sunIn*sh*.55+Lr*vec3(.96,1.,1.10)*(.44*li.x+h.glow*2.6)); else I=h.c*(am2*uAmb.x*.46/(1.+dg*dg*.16)*(before==0?1.12:.86)+uSunCol*sunIn*sh*.55+Lr*(.62*lamp+max(h.glow,0.)*3.6)); if(free_>.004) I=mix(I,beyond(W)+Lr*vec3(.085,.065,.050),free_);
  // curtains at the ends of the bay, thin ones over the whole bay in some rooms, blinds from above in others
  if(kind<4){ float s2=fract(seed*37.7), cw=.30+.55*s2, edge=min(vG.y>.5?xx:9.,vG.z>.5?1.-xx:9.), cu=seed<.72?smoothstep(cw+.02+px*.5,cw-.02-px*.5,edge):0., bl=s2>.80?smoothstep(.012+aa*.3,-.012,H*(.30+.5*seed)-y):0., sheer=seed>.60&&seed<.80?.62:0., s=m+.02*sin(y*2.+seed*9.), fo=mix(.88,.78+.22*sin(s*46.+sin(y*1.3+seed*9.)*.7)*(.6+.4*sin(s*17.+seed*5.)),fine), cl=max(max(cu*.95,bl),sheer*(1.-cu)); vec3 cc=mix(vec3(.80,.77,.71),mix(vec3(.62,.59,.55),vec3(.55,.47,.38),step(.7,s2)),step(.45,fract(seed*7.7)))*(bl>cu?.92:fo);
    I=mix(I,cc*(am2*uAmb.x*.42+uSunCol*sh*max(dot(N,uSunDir),0.)*.28+Lr*vec3(1.,.93,.84)*.42),cl); }
  if(kind==4) I=mix(I,vec3(.74,.74,.72)*(am2*uAmb.x*.40+Lr*.5),.86);
  // frames, drawn where they are too thin to be built
  { float e=min(xx,1.-xx), w=max(px*.9,.004), bar=1.-smoothstep(.028,.028+w,e), fy=max(px*.8,.004); bar=max(bar,1.-smoothstep(.07,.07+fy,min(y,H-y))); if(pod) bar=max(bar,1.-smoothstep(.035,.035+fy,abs(y-2.8))); if(bar>.001){ vec3 f=vec3(.036,.034,.033)*(amb*.9+uSunCol*sh*max(dot(N,uSunDir),0.)*.4+warm*.1)+S*.05; I=mix(I,f/max(1.-F0,.3),bar); F=mix(F,.06,bar); } }
  vec3 sun=uSunCol*sh*(1.-uRain)*(1.-uNight)*(smoothstep(.99925,.99985,sd)*9.+pow(max(sd,0.),260.)*1.3);
  vec3 col=I*HUE*mix(vec3(.80,.875,.885),vec3(1.02,1.,.95),max(uLampOn,pod?.6:0.))*(1.-F)+(S*vec3(.95,1.,1.02)+sun)*F; float gl=over(); if(gl>.001) col+=vec3(1.,.62,.30)*gl*mix(.85,.07,uNight);
  o=vec4(mix(col,mix(hzn(W),uVoid,.35),1.-exp(-dist*uFog*exp(-max(vP.y,0.)*.012))),1.); }`;

// thin clear glass: the railings; with CLEAR the panes of the opened storey
export const RAIL_F = HEAD + LIGHT + AROUND + COAT + `
in vec3 vP, vQ; in float vU; flat in vec4 vBox, vR, vI, vG; flat in vec3 vW; out vec4 o;
#ifdef CLEAR
flat in vec3 vN;
#else
in vec3 vS;
#define vN vS
#endif
void main(){ vec3 N=normalize(vN), W=vP-cameraPosition;
#ifdef CLEAR
  THING(T_GLASS)
#else
  THING(T_RAIL)
#endif
  float dist=length(W); W/=dist; bool front=dot(N,W)<0.; if(!front) N=-N; vec2 t2=normalize(vec2(-N.z,N.x)); float m=dot(vP.xz,t2), y=vQ.y, px=dist*uEnvC.w, fine=1.-smoothstep(.02,.10,px), a=h1(vec2(vI.y,vI.x+vI.w*31.));
  float ga=(a-.5)*.016+fine*sin(m*2.3+y*1.1+a*6.)*.002, gb=(fract(a*7.)-.5)*.012+fine*cos(m*.9+y*3.)*.002;
  if(uRain>.01&&px<.02&&uSnow<.5){ vec2 g=vec2(m,y)*26., c=floor(g); float h=h1(c+vI.x*3.); vec2 q=fract(g)-.5-(vec2(h1(c+5.),h1(c+9.))-.5)*.4; float r=.12+.26*fract(h*9.); if(h<uRain*.5&&length(q)<r){ ga+=q.x*1.6; gb+=q.y*1.6; } }      // drops on the glass
  vec3 G=normalize(N+vec3(t2.x*ga,gb,t2.y*ga)), R=reflect(W,G), amb=mix(hzn(N),uZenith,.42); float day=coatDay(), F0=MIRR(mix(uCoat.x*.36,.07,uLampOn)), F=F0+(1.-F0)*pow(1.-max(-dot(W,G),.02),5.);
  vec3 S=front?coat(around(vP,R,int(min(vI.w,1.)+.5),vP.y-y,dist,clamp(log2(max(length(fwidth(R))*uTwS.z*.8,1.)),0.,5.)),R,day):amb*vec3(.20,.17,.14)+vW*uLampOn*.22; S*=HUE*BRIGHT;
  float sd=dot(R,uSunDir), sh=sd>.93?sunShadow(vP,N):0.; S+=uSunCol*sh*(1.-uRain)*(1.-uNight)*(smoothstep(.9985,.9998,sd)*5.+pow(max(sd,0.),160.)*1.);
  float w=fwidth(vU), e=min(vU,1.-vU), edge=(1.-smoothstep(.0,.012+w,e))*min(.012/max(w,.002),1.)*.55;       // the green of the edges
#ifdef CLEAR
  vec3 body=amb*vec3(.16,.21,.20); float al=.045+edge*.2, line=0.;
#else
  float top=1.-smoothstep(.035,.035+max(px,.004),1.06-y), line=(fine<.9?top*(1.-fine):0.);
  vec3 body=amb*vec3(.22,.29,.27)+vW*uLampOn*.05; float al=.075+edge*.35;
#endif
  vec3 c=S*F+body*al; al=F+al*(1.-F); c=mix(c,vec3(.40,.31,.22)*amb*.8,line*.7); al=mix(al,1.,line*.7);
  float fg=1.-exp(-dist*uFog*exp(-max(vP.y,0.)*.012)); o=vec4(mix(c,mix(hzn(W),uVoid,.35)*al,fg),clamp(al,0.,1.));
#ifdef CLEAR
  o*=clamp(vG.x,0.,1.)*(1.-uGoneF(vI.w));
#else
  o*=1.-vG.x;
#endif
}`.replace('void main(){ vec3 N', 'uniform vec2 uGone; float uGoneF(float t){ return t<.5?uGone.x:t<1.5?uGone.y:0.; }\nvoid main(){ vec3 N');
export const RAIL_V = HEAD + '#define VERT\n#define NOTEX\n#define GLASS\n' + NOISE + PLACE + ROOM + `out vec3 vP, vQ, vS; out float vU; flat out vec4 vBox, vR, vI, vG; flat out vec3 vW;
void main(){ float ok,n,cap,y0; vP=place(vS,ok,n,cap,y0); int t=int(iA.w+.5); vec4 D=floor(aC*255.+.5); vU=D.b/255.; vI=vec4(n,D.g,0.,float(t)); vBox=vR=vec4(0); vQ=vec3(position.x,vP.y-y0,position.z); if(t==2) vQ.y=aC.a*.95; vW=uLampOn>.001&&t<2?roomLit(float(t),n,cornerOf(position.xz,float(t),n),0.):vec3(0); vG=vec4(t<2?max(gB.w,goneOf(t)):0.,0.,0.,0.);
  gl_Position=ok>.5?projectionMatrix*viewMatrix*vec4(vP,1.):vec4(2.,2.,2.,1.); }`;
export const DEPTH_V = HEAD + PLACE + `void main(){ vec3 N; float ok,n,cap,y0; vec3 P=place(N,ok,n,cap,y0); if(aN.w>14.5&&aN.w<15.5) P-=N*.16; if(iA.w<1.5&&gB.w>0.){ P.y=min(P.y,mix(min(gB.y,90.),gB.x,gB.w)+gB.z); if(gB.w>.98) ok=0.; }      // the shadow of a block that melts sinks into its foot; the flat face that stands for the blades far away lies between them, so that their fronts are not in its shadow
#ifdef GLASS
  int t=int(iA.w+.5); if(t<2&&gE.z>.5&&abs(n-gE.y)<.5) ok=0.;       // the sun shines into the opened storey
#endif
  gl_Position=ok>.5?projectionMatrix*viewMatrix*vec4(P,1.):vec4(2.,2.,2.,1.); }`;
