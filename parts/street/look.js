// The shaders of the part "street": ground, water. (Houses: houses.js, the surroundings: ring.js.) All begin with HEAD + LIGHT of the engine, so sun, lamps, rain and seasons are the same everywhere.
import { HEAD, LIGHT } from '../../engine/glsl.js?v=ba7ae564';

// the frame of the site: u along the main road, v to the south; uAx: its axes in the world
export const SITE = `uniform vec4 uAx; vec2 siteUV(vec3 p){ return vec2(dot(p.xz,uAx.xy),dot(p.xz,uAx.zw)); }
`;
// kinds of ground.py: 0 asphalt 1 paint 2 kerb 3 slabs 4 setts 5 cycle track 6 lawn 7 bed 8 gravel 9 tactile 10 bank 11 rubber 12 deck 13 court 14 pit 15 concrete
export const GROUND_V = HEAD + `
in vec3 position; in vec4 aN, aC; out vec3 vP; flat out vec3 vN; flat out vec3 vC; flat out int vK;
void main(){ vP=position; vN=aN.xyz/127.; vC=aC.rgb*aC.rgb*2.; vK=int(aN.w+.5); vec4 v=viewMatrix*vec4(position,1.); if(vK==1) v.xyz*=.9992; gl_Position=projectionMatrix*v; }`;      // paint lies on the asphalt
export const TURF = `
vec3 turf(vec2 q, float px, vec3 tint){ float big=fbm3(q*.055+3.), mid=fbm3(q*.55+9.), near=1.-smoothstep(.010,.05,px), far=smoothstep(.05,.4,px);
  vec3 c=mix(vec3(.052,.088,.018),vec3(.098,.138,.030),clamp(big*1.5-.25+(mid-.45)*.8,0.,1.)); c=mix(c,vec3(.150,.150,.048),smoothstep(.55,.82,fbm3(q*.13+40.))*.45);
  float fine=1.-smoothstep(.003,.012,px); if(near>.01) c*=mix(1.,.62+.42*vn(q*vec2(47.,53.))+.36*vn(q*vec2(113.,97.)),near); if(fine>.01){ vec2 b=q*mat2(.8,.6,-.6,.8); c*=mix(1.,.55+.52*vn(q*vec2(330.,90.))+.46*vn(b*vec2(90.,310.)),fine); } c*=mix(1.,.80+.42*vn(q*2.6),1.-far); return c*tint; }
// a bed of perennials and low shrubs, seen as a carpet: greens with patches of lavender, white, rose and straw
vec3 bloom(vec2 q, float px){ vec3 e=cell(q*1.15); float h=e.z, n=fbm3(q*3.1), f=1.-smoothstep(.02,.16,px); vec3 c=mix(vec3(.040,.070,.020),vec3(.095,.125,.045),n); vec3 b=h<.22?vec3(.22,.13,.36):h<.36?vec3(.55,.54,.47):h<.48?vec3(.42,.12,.17):h<.66?vec3(.34,.26,.13):vec3(.07,.13,.04);
  float dots=smoothstep(.45,.75,vn(q*19.)+.25*n); c=mix(c,b,mix(.38,dots*.85,f)*smoothstep(.75,.25,e.x)*(1.-uSnow)*mix(1.,.45,uFall)); return c*mix(1.,.55+.8*vn(q*27.),f); }
`;
export const GROUND_F = HEAD + LIGHT + SITE + TURF + `
uniform vec4 uRoad; uniform vec3 uAve;      // uRoad: middle v and half width of the main road, middle u and half width of the avenue; uAve: half of the median, width of a lane, how far the avenue is straight
in vec3 vP; flat in vec3 vN; flat in vec3 vC; flat in int vK; out vec4 o;
void main(){ vec3 N=normalize(vN); vec2 q=siteUV(vP); float px=max(length(dFdx(q)),length(dFdy(q))), near=1.-smoothstep(.01,.05,px); vec3 c=vec3(.3), e=vec3(0); float r=.9, sp=.3, tr=0., hard=1., film=1.;
  vec2 tu=tileUV(vP); vec4 m=any(greaterThan(abs(tu-.5),vec2(.499)))?vec4(0):texture(uMask,tu); float lane=-1., edge=9., mid=0.;      // lane: place across a lane 0..1; edge: metres to the kerb of a big road
  if(vK<=1){ float a=q.y-uRoad.x, b=q.x-uRoad.z; bool onA=abs(a)<uRoad.y, onB=abs(b)<uRoad.w&&abs(q.y)<uAve.z; if(onA&&onB) mid=1.; else if(onA&&!onB){ lane=abs(a)/uAve.y; edge=uRoad.y-abs(a); } else if(onB&&!onA){ lane=(abs(b)-uAve.x)/uAve.y; edge=uRoad.w-abs(b); } }
  if(vK==0){ float al=lane>=0.&&abs(q.y-uRoad.x)<uRoad.y?q.x:q.y, patchy=fbm3(q*.09), wheel=0.;
    if(lane>=0.){ float f=fract(lane), w=(vn(vec2(al*.05,floor(lane)*5.))-.5)*.07, d=min(abs(f-.24-w),abs(f-.76-w)); wheel=smoothstep(.13,.03,d)*(.5+.5*fbm3(vec2(al*.06,lane*3.))); }
    c=mix(vec3(.066,.067,.071),vec3(.092,.091,.091),clamp(patchy*1.5-.25,0.,1.)); c*=1.-.17*wheel+.05*(fbm3(vec2(al*.7,(lane>=0.?lane:q.x)*2.))-.45);
    c*=mix(1.,.70+.42*vn(q*46.)+.24*step(.90,h1(floor(q*78.))),near*.75); r=mix(.93,.74,wheel); }
  else if(vK==1){ float w=smoothstep(.25,.50,fbm3(q*2.1)*.8+.2*vn(q*60.)); c=vec3(.70,.70,.68)*mix(.80,1.,w); r=.62; }
  else if(vK==2||vK==16){ float j=smoothstep(.492,.499,abs(fract((abs(uAx.x)>0.?q.x+q.y:0.)/1.)-.5))*near; c=vec3(.42,.415,.40)*(.90+.16*vn(q*38.)*near+.06*fbm3(q*3.))*(1.-.45*j); r=.8; }
  else if(vK==3){ vec2 t=q/vec2(.90,.45); t.x+=.5*mod(floor(t.y),2.); vec2 i=floor(t), f=abs(fract(t)-.5)*vec2(.90,.45); float j=smoothstep(.0045,.0,min(.45-f.x,.225-f.y))*(1.-smoothstep(.004,.03,px)); vec3 k=mix(vec3(.375,.355,.325),vec3(.445,.425,.395),h1(i)); k=mix(k,vec3(.34,.335,.325),step(.86,h1(i+7.)));
    c=mix(vec3(.405,.385,.355),k,1.-smoothstep(.10,.5,px))*(.94+.10*fbm3(q*1.7)); c*=mix(1.,.93+.13*vn(q*52.),near)*(1.-.45*j); r=.70; sp=.35; }
  else if(vK==4){ vec2 t=q/vec2(.20,.10); t.x+=.5*mod(floor(t.y),2.); vec2 i=floor(t), f=abs(fract(t)-.5); float j=smoothstep(.42,.5,max(f.x+.03,f.y))*(1.-smoothstep(.006,.03,px)); c=vec3(.33,.315,.30)*mix(1.,.80+.42*h1(i),1.-smoothstep(.02,.09,px))*(1.-.5*j)*(.92+.14*fbm3(q*.8)); r=.8; }
  else if(vK==5){ c=vec3(.245,.080,.050)*(.90+.18*fbm3(q*.7)); c*=mix(1.,.80+.38*vn(q*60.),near); if(vP.y<.05) c*=.92; r=.86; }
  else if(vK==6){ c=turf(q,px,vec3(1)); r=1.; sp=.05; tr=.35; hard=0.; }
  else if(vK==7||vK==14){ c=bloom(q,px); if(vK==14) c=mix(c,vec3(.060,.045,.032),.35); r=1.; sp=.05; tr=.35; hard=0.; }
  else if(vK==8){ c=vec3(.41,.345,.265)*(.88+.22*fbm3(q*1.3)); c*=mix(1.,.72+.50*vn(q*44.),near); r=.95; hard=.5; }
  else if(vK==9){ vec2 f=fract(q/.06)-.5; float d=smoothstep(.34,.22,length(f))*(1.-smoothstep(.006,.02,px)); c=vec3(.66,.64,.59)*(.93+.12*d); r=.7; }
  else if(vK==10){ float y=vP.y+.10*(fbm3(q*1.3)-.5); vec3 g=turf(q,px,vec3(.92,.95,.85)), s=mix(vec3(.23,.20,.16),vec3(.36,.33,.29),vn(q*7.)); vec3 st=cell(q*3.4); s=mix(s,vec3(.33,.32,.30)*(.6+.7*st.z),smoothstep(.45,.25,st.x)); c=mix(s,g,smoothstep(-.30,-.10,y)); float w=smoothstep(-.42,-.52,vP.y); c*=1.-.5*w; r=mix(1.,.35,w); hard=0.; sp=mix(.1,.7,w); }
  else if(vK==11){ vec3 e1=cell(q*.23); c=e1.z<.4?vec3(.32,.15,.075):e1.z<.75?vec3(.40,.30,.18):vec3(.16,.24,.20); c*=mix(1.,.75+.45*vn(q*70.),near); r=.95; }
  else if(vK==12){ float b=q.y/.14, i=floor(b), f=fract(b), k=1.-smoothstep(.01,.05,px); c=vec3(.235,.150,.090)*(.84+.32*h1(vec2(i,floor(q.x/3.+h1(vec2(i,2.))))))*(1.+.18*(fbm3(vec2(q.x*2.,q.y*28.))-.5)*near)*mix(1.,.55+.45*smoothstep(0.,.07,min(f,1.-f)),k); r=.75; }
  else if(vK==13){ c=vec3(.075,.150,.175); r=.8; }
  else { c=vec3(.42,.41,.39)*(.9+.16*fbm3(q*.7)); r=.8; }
  if(vK!=1) c*=vC; float ao=1.-.10*m.g; if(vK==16) ao=.8;
  if(uFall>.002){ if(hard<.5) c=mix(c,dot(c,vec3(.3,.6,.1))*vec3(1.75,1.28,.34),(vK==6?.34:.62)*uFall); c=litter(c,q,vK==0?.03+.30*smoothstep(1.3,.1,edge)+.22*m.g:vK==1?.02:vK>5?.16+.75*m.g:.07+.42*m.g,px); }
  if(uSnow>.002){       // cleared roads and walks, white gardens
    if(vK<=1){ float f=lane>=0.?fract(lane):.5; gSnow=(lane>=0.?mix(.14,.98,smoothstep(1.0,.15,edge))+.15*smoothstep(.16,.03,min(f,1.-f)):mid>.5?.10+.14*fbm3(q*.4):.20+.22*fbm3(q*.4)); if(vK==1) gSnow*=.5; } else gSnow=vK==2||vK==16?.62:vK==3||vK==5||vK==9||vK==4?.24+.20*fbm3(q*.23):vK==8||vK==12?.6:1.08-.2*m.g; if(vK==10) gSnow*=smoothstep(-.60,-.35,vP.y); gSnow+=.26*uPile*(1.-gSnow); if(hard>.5){ c*=1.-.26*uSnow; r=mix(r,.45,uSnow*.6); sp=1.; } }
  vec3 res=lit(vP,Surf(c,N,r,sp,ao,tr,e));
  if(uWet>.004&&N.y>.6&&vP.y>-.2){ float n=fbm3(q*.17+3.)+.16*(vn(q*1.9)-.5)+(edge<1.6?.05*smoothstep(1.4,.2,edge):0.); float th=mix(.80,vK<=1?.500:hard>.5?.56:.62,uWet); res=wetMirror(res,vP,smoothstep(th,th+.045,n)*uWet*mix(.15,1.,hard),uWet*mix(.10,1.,hard)*mix(1.,.45,m.r),px); }
  o=vec4(res,1.); }`;

// The lake. Waves of three sizes that grow calmer with the distance, a mirror that is stretched downwards like on real water, clear green depth, ice in winter.
export const WATER_F = '#define NOTEX\n' + HEAD + LIGHT + `
in vec3 vP; out vec4 o; float uF;
float wv(vec2 p){ vec2 w=vec2(.8,.6); float s=(sin(dot(p,w)*.9+uTime*.9+2.*vn(p*.13))+sin(dot(p,vec2(-.35,.94))*1.4+uTime*1.1+2.*vn(p*.17+4.)))*.16; s+=vn(p*.55+uTime*vec2(.16,.11))*1.0+vn(p*1.5-uTime*vec2(.24,.17))*.46*uF; return s+vn(p*4.1+uTime*vec2(.5,-.36))*.15*uF*uF; }
void main(){ vec2 p=vP.xz; vec3 V=cameraPosition-vP; float e=.10, d=length(V), px=max(length(dFdx(p)),length(dFdy(p))); V/=d; uF=1.-smoothstep(30.,240.,d)*.8; float gust=.55+.9*smoothstep(.35,.7,vn(p*.035+uTime*.03)), amp=.036*gust*(1.+.5*uRain), a=wv(p);
  vec2 dr=drops(p,px)*.8, sl=vec2(a-wv(p+vec2(e,0.)),a-wv(p+vec2(0.,e)))/e*amp-dr; vec3 N=normalize(vec3(sl.x,1.,sl.y)); vec2 tu=tileUV(vP); float shore=any(greaterThan(abs(tu-.5),vec2(.5)))?.7:texture(uMask,tu).b, nv=max(dot(N,V),0.), f=.022+.978*pow(1.-nv,5.);
  vec3 deep=vec3(.013,.034,.034), shal=vec3(.070,.082,.052), body=mix(shal,deep,smoothstep(.05,.62,shore)); body=lit(vP,Surf(body,vec3(0,1,0),1.,0.,1.,0.,vec3(0)));
  vec3 R=reflect(-V,N); R.y=abs(R.y); vec3 rf=skyCol(R); if(uReflOn>.5){ vec4 q=uReflMat*vec4(vP+vec3(N.x,0.,N.z)*(7.+d*.03),1.); vec2 uv=q.xy/q.w; float st=.010+.020*gust*clamp(d/90.,.3,1.); rf=vec3(0); float w=0.; for(int i=-1;i<=1;i++){ float k=float(i); rf+=min(textureLod(uRefl,clamp(uv+vec2(0.,k*st),.002,.998),.6+1.1*abs(k)).rgb,vec3(6.))*(1.-.35*abs(k)); w+=1.-.35*abs(k); } rf/=w; }
  float sun=sunShadow(vP,vec3(0,1,0)); vec3 g=uSunCol*(ggx(N,V,uSunDir,.10,.03)+.35*ggx(N,V,uSunDir,.26,.03))*sun; vec3 c=mix(body,rf*mix(vec3(.93,1.,.97),vec3(1),uNight),clamp(f*1.05+.02,0.,1.))+g+lampLight(vP,N,V,Surf(vec3(0),N,.16,1.,1.,0.,vec3(0)))*1.6;
  if(uSnow>.002){       // ice from the banks inwards, blown snow on it, cracks
    float n=fbm(p*.11+5.), k=smoothstep(.30,.62,uSnow*1.15-.35*(shore-.5)-.3*(n-.5)); vec3 q=cell(p*.13+n*1.5); float crack=smoothstep(.030+px*.13,.0,q.y-q.x)*step(.35,q.z), blown=smoothstep(.44,.62,fbm(p*vec2(.07,.16)+2.)+.10*(vn(p*1.7)-.5));
    vec3 ice=mix(mix(vec3(.135,.215,.250),vec3(.26,.37,.42),n),vec3(.62,.72,.78),crack*.45); ice=mix(ice,SNOW,blown); gSnow=0.; vec3 l=lit(vP,Surf(ice,vec3(0,1,0),.9,.0,1.,0.,vec3(0))), m0=skyCol(reflect(-V,vec3(0,1,0))); if(uReflOn>.5){ vec4 q0=uReflMat*vec4(vP,1.); m0=min(textureLod(uRefl,clamp(q0.xy/q0.w,.002,.998),2.2).rgb,vec3(6.)); }
    l=mix(l,m0,(1.-blown)*(.07+.80*pow(1.-max(V.y,0.),4.))); c=mix(c,l,k); }
  float fg=1.-exp(-d*uFog); o=vec4(mix(c,mix(hzn(-V),uVoid,.35),fg),1.); }`;

// the lamps of the traffic lights: iA place and direction, iB: 0 red 1 amber 2 green 3 red man 4 green man, number of the junction, group
export const BULB_V = `in vec3 position; in vec4 iA, iB; uniform vec4 uSig; out vec2 vQ; flat out vec4 vE;
void main(){ int k=int(iB.x+.5); float t=mod(uTime+iB.y*7.,uSig.z*uSig.w)-iB.z*uSig.z; if(t<0.) t+=uSig.z*uSig.w; int s=t>=uSig.x+uSig.y?0:t<uSig.x?2:1;       // the same clock as phase() of index.js
  float on=k<3?float(s==k):k==3?float(s!=0):float(s==0); vec3 c=k==0||k==3?vec3(1.,.045,.02):k==1?vec3(1.,.42,.03):vec3(.04,.95,.42); vE=vec4(c*mix(.035,mix(2.6,3.6,uNight),on),float(k)); vQ=position.xy;
  float d=distance(cameraPosition,iA.xyz), r=max(k<3?.105:.085,on*d*.0008); vec3 S=-vec3(sin(iA.w),0.,cos(iA.w)); vec3 p=iA.xyz+S*position.x*r+vec3(0.,position.y*r,0.); vec4 v=viewMatrix*vec4(p,1.); v.xyz*=.9996; gl_Position=projectionMatrix*v; }`;
export const BULB_F = `in vec2 vQ; flat in vec4 vE; out vec4 o; void main(){ float l=length(vQ); if(l>1.) discard; float m=1.; if(vE.w>2.5){ vec2 q=vQ*vec2(1.5,1.)+vec2(.12*step(3.5,vE.w)*sign(-vQ.y),0.); m=max(step(length(q-vec2(0.,.66)),.20),step(abs(q.x),.30)*step(-.85,q.y)*step(q.y,.40)*step(.07,abs(q.x)+step(-.25,q.y))); m=mix(.10,1.,m); } o=vec4(vE.rgb*m*(1.-.35*l*l),1.); }`;
