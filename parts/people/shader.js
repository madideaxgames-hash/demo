// How people are drawn: the bones come from a table (motion.js), the colours of the clothes from the copy; the face, cloth, hair and folds are small pictures (paint.js) laid over the standing figure, seams and buttons are lines worked out from its measures.
import { HEAD, LIGHT } from '../../engine/glsl.js?v=5942df53';

// a copy: iA place, turn; iB row and moment of the movement, row and moment of a second one; iC how much of the second, size, seed, how much of the person is there; iD, iE colours, each packed into one number
export const STRIDE = 20, ROWS = [['iA', 4, 0], ['iB', 4, 4], ['iC', 4, 8], ['iD', 4, 12], ['iE', 4, 16]];
export const packColor = c => { const q = c.map(x => Math.round(Math.sqrt(Math.min(Math.max(x, 0), 1)) * 255)); return q[0] * 65536 + q[1] * 256 + q[2]; };

const BONE = `
uniform highp sampler2D uPose; const float FR=32.; const int NB=13;
vec3 unpack(float v){ vec3 c=vec3(floor(v/65536.),mod(floor(v/256.),256.),mod(v,256.))/255.; return c*c; }
void bone(int row, float f, int b, out vec4 q, out vec3 t){ int i=int(f)%int(FR); ivec2 c=ivec2((i*NB+b)*2,row); q=texelFetch(uPose,c,0); t=texelFetch(uPose,c+ivec2(1,0),0).xyz;
#ifdef FINE
  int j=(i+1)%int(FR); float k=fract(f); c.x=(j*NB+b)*2; vec4 q1=texelFetch(uPose,c,0); q=normalize(mix(q,dot(q,q1)<0.?-q1:q1,k)); t=mix(t,texelFetch(uPose,c+ivec2(1,0),0).xyz,k);
#endif
}
void pose(vec2 rp, ivec3 b, vec3 w, inout vec3 p, inout vec3 n){ int row=int(rp.x+.5); float f=fract(rp.y)*FR; vec4 q; vec3 t, P=vec3(0.), N=vec3(0.); for(int i=0;i<3;i++) if(w[i]>.002){ bone(row,f,b[i],q,t); P+=w[i]*(qrot(q,p)+t); N+=w[i]*qrot(q,n); } p=P; n=N; }
void figure(inout vec3 p, inout vec3 n, vec2 uv, vec4 B, vec4 C){ int c=int(uv.x+.5), d=int(uv.y+.5); ivec3 b=ivec3(c&15,(c>>4)&15,(c>>8)&15); vec3 w=vec3(0.,float(d&255),float(d>>8))/255.; w.x=1.-w.y-w.z; vec3 q=p, m=n; pose(B.xy,b,w,p,n); if(C.x>.002){ pose(B.zw,b,w,q,m); p=mix(p,q,C.x); n=mix(n,m,C.x); } p*=C.y; }`;
const MAIN = `
in vec3 position; in vec4 aN, aC; in vec2 uv; in vec4 iA, iB, iC, iD, iE; ${BONE}
out vec3 vP, vN, vL, vC, vM; out float vO; flat out vec4 vI; flat out vec3 vH; flat out int vK;
void main(){ vec3 p=position, n=aN.xyz/127.; vK=int(aN.w+.5); vL=p; vM=n; figure(p,n,uv,iB,iC); float c=cos(iA.w), s=sin(iA.w); mat3 R=mat3(c,0,-s,0,1,0,s,0,c); vP=R*p+iA.xyz; vN=R*n; vO=aC.a; vI=vec4(iC.zw,iC.y,0.); vH=unpack(iD.y);
  vC=(vK<4?unpack(iD[vK]):vK<7?unpack(iE[vK-4]):vK==7?vec3(.62,.61,.58):vK==8?vec3(.10):vec3(.016))*aC.rgb*aC.rgb; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
export const MAN_V = HEAD + '#define FINE\n' + MAIN, MAN_V1 = HEAD + MAIN;
export const MAN_DEPTH_V = HEAD + `in vec3 position; in vec2 uv; in vec4 iA, iB, iC; ${BONE} flat out float vF; void main(){ vec3 p=position, n=vec3(0.,1.,0.); vF=iC.w; figure(p,n,uv,iB,iC); float c=cos(iA.w), s=sin(iA.w); gl_Position=projectionMatrix*viewMatrix*vec4(mat3(c,0,-s,0,1,0,s,0,c)*p+iA.xyz,1.); }`, MAN_DEPTH = HEAD + 'flat in float vF; out vec4 o; void main(){ if(vF<.5) discard; o=vec4(1.); }';

// uHeadAt: middle of the head, its size; uSex: 1 man, 0 woman, 2 child, -1 a thing, -2 an umbrella; uKnit: the top may have stripes; uWear, uLegs: what is drawn on the clothes (build.py); uArm: shoulder y, z and the direction of the arm; uJoint: elbow, cuff along the arm, hip z, ankle z; uFoot: ankle x, z, size, kind of shoe; uNeck: the plane of the neckline (x, y, slant) and how wide its band is
// uStuff, uFeel: the top, the trousers, the shirt and the extra: which picture of cloth, 1 / its size, how rough it is to the light, how much it shades; how strong the folds are, r, sp, tr. Worked out once for a figure (index.js), not for every pixel
// vL: the point on the standing figure, vM: its normal there. All drawing is done in these two, so it moves with the body
const FACE_CLOTH = `
in vec3 vP, vN, vL, vC, vM; in float vO; flat in vec4 vI; flat in vec3 vH; flat in int vK; uniform sampler2DArray uPaint; uniform vec4 uHeadAt, uNeck, uWear, uLegs, uArm, uJoint, uFoot, uStuff[4], uFeel[4]; uniform float uSex, uKnit; out vec4 o;
vec3 G; float px, ip, lp;            // G: the slopes of all that is drawn on the standing figure; px: metres of a pixel, ip: 1 / px, lp: how small the pictures are to be read
vec4 paint(vec2 p, float layer, float size){ return textureLod(uPaint,vec3(p,layer),lp-log2(size)); }      // the sharpness is worked out here: much cheaper than textureGrad
float line(float d, float w){ return clamp((w-abs(d))*ip+.5,0.,1.)*min(1.,2.*w*ip); }      // a line as wide as 2 w metres, drawn softly and paler when it is thinner than a pixel
float hill(float x){ x=max(1.-x*x*.4,0.); return x*x; }              // exp(-x*x), nearly, and cheap
float dab(vec2 p, float r){ return hill(length(p)/r*1.4); }      // a soft round spot
float wave(float x){ x=abs(fract(x)-.5)*2.; return x*x*(3.-2.*x); }      // .5 + .5 cos(2 pi x), nearly, and cheap
float box(vec2 p, vec2 b){ vec2 d=abs(p)-b; return max(d.x,d.y); }

vec3 skinOf(vec3 c, float sd, inout float r, inout float sp){
  if(uSex<0.) return c; vec3 q=(vL-uHeadAt.xyz)/uHeadAt.w; if(q.y<-.2){ r=.62; return c*(.93+.14*vn(vL.zy*vec2(90.,120.)+vL.x*70.)); }      // hands and arms
  float z=abs(q.z), sg=q.z<0.?-1.:1., front=smoothstep(.030,.048,q.x)*smoothstep(.05,.40,vM.x+.3*step(.075,q.x));
  c*=mix(vec3(1.),vec3(1.05,.86,.82),dab(vec2(z-.044,q.y+.022),.034)*.6+dab(vec2(z,q.y+.030),.020)*.5+dab(vec2(q.x+.004,q.y+.010),.022)*.9*step(.07,z));         // cheeks, nose, ears
  // a beard, or a shadow of one: below a line from the ear to the corner of the mouth, not on the lips
  float beard=0.; if(uSex==1.&&sd>.42){ float hi=mix(-.0385,.004,smoothstep(.066,.014,q.x))-.012*smoothstep(.014,.030,z)*smoothstep(.066,.080,q.x); beard=smoothstep(hi+.003,hi-.007,q.y)*smoothstep(-.006,.010,q.x)*smoothstep(-.128,-.112,q.y)*mix(.20,.74,step(.80,sd))*(.72+.56*vn(vec2(q.z*800.,q.y*500.+q.x*500.))); }
  front*=smoothstep(-.0855,-.079,q.y)*smoothstep(.0415,.0385,q.y);
  if(front>.01){ vec2 u=vec2(z/.064,(q.y+.086)/.128); u.x=clamp(u.x,.004,.996); vec4 f=paint(u,0.,.085*uHeadAt.w), m=paint(u,1.,.085*uHeadAt.w); float pm=px/uHeadAt.w*1000.;        // pm: millimetres of a pixel
    float kid=uSex>1.5?.45:1.; vec2 g=(f.xy-.5)*2.5*front*kid; G=vec3(0.,g.y,g.x*sg); c*=mix(vec3(1.),1.-(1.-f.z)*vec3(.82,1.12,1.16)*kid,front);
    if(q.y<-.040){ float ripe=uSex<.5?1.:uSex<1.5?.35:.45, lip=smoothstep(-.5,.5,(m.z-.5)*12.5/max(pm,.8))*front, ml=q.y+.0576+z*z; vec3 red=mix(vec3(.86,.55,.52),mix(vec3(.80,.40,.38),vec3(.66,.20,.22),step(.72,fract(sd*23.))),step(uSex,.5)); c=mix(c,c*red*(ml>0.?.88:1.08),lip*mix(.55,.9,ripe)); r=mix(r,.42,lip); }
    beard*=1.-smoothstep(-.12,.04,m.z-.5); c=mix(c,vH*.8+c*.25,beard); beard=0.;
    if(q.y>.016){ float thin=uSex<.5?-.75:uSex<1.5?.40:-.8, b=smoothstep(-.6,1.,((f.w-.5)*10.+thin+(vn(vec2(q.z*650.+q.y*300.,q.y*160.))-.5)*1.6*step(pm,2.))/max(pm*.7,1.)); c=mix(c,vH*.75+c*.12,b*front*.80); }
    if(q.y>-.012&&q.y<.034){ float open=smoothstep(-.5,.5,(m.x-.5)*12.5/max(pm,.8)); vec2 e=vec2(z-.0312+.0006*sg,q.y-.0088)*1000.; float d=length(e)*(uSex>1.5?.88:1.), iris=smoothstep(6.1+pm*.5,5.4-pm*.5,d), pup=smoothstep(2.7+pm*.5,2.1-pm*.5,d); float hue=fract(sd*41.); vec3 ic=hue<.62?vec3(.060,.026,.012):hue<.78?vec3(.13,.080,.030):hue<.9?vec3(.10,.15,.19):vec3(.075,.11,.065);
    float afar=clamp(pm*.45-.9,0.,1.); vec3 eye=mix(vec3(.62,.56,.52)*(.55+.45*smoothstep(.05,.45,c.g))*mix(smoothstep(6.,-2.,e.y),1.,.7*afar),mix(ic*(1.25-.10*e.y),vec3(.008),max(pup,smoothstep(4.6,5.9,d)*.7)),iris); c=mix(c,eye,open*front); c*=1.-.90*hill(d*max(.195-.010*pm,.08))*afar*front;      // from afar only the dark of the eye is left
      r=mix(r,.16,open*front); sp=mix(sp,.9,open*front); c=mix(c,mix(vH*.4,vec3(.012,.009,.008),.7),m.y*front*(uSex<.5?.95:.72)); } }
  return mix(c,vH*.8+c*.25,beard); }

void main(){ if(vI.y<.999&&h1(floor(gl_FragCoord.xy))>vI.y) discard; THING(T_PEOPLE) vec3 N=normalize(vN), c=vC, e=vec3(0.); if(vK==2||vK==3||vK==5||vK==6){ DYE(c) } bool back=!gl_FrontFacing; if(back) N=-N; float r=.88, sp=.12, tr=0., sd=vI.x, ao=vO, up=0.; G=vec3(0.);
  px=length(fwidth(vP)); ip=1./px; lp=log2(px)+7.; float near=(1.-smoothstep(.006,.020,px))*smoothstep(3.,1.5,px/(length(fwidth(vL))+1e-6)), az=abs(vL.z); bool side=abs(vM.z)>abs(vM.x);
  if(vK==0){ r=.56; sp=.28; tr=.06; c=skinOf(c,sd,r,sp); }
  else if(vK==1){ // hair: strands run down from the crown, the light breaks on them
    vec3 q=(vL-uHeadAt.xyz)/uHeadAt.w; float a=atan(q.z,q.x+.025), l=max(length(q.xz+vec2(.025,0.)),.02); vec2 p=vec2(a*.0955+.004*sin(q.y*60.),q.y+.5*l*step(0.,q.y)+.013*sd);
    vec4 t=paint(p/vec2(.060,.150),5.,.085); vec2 g=(t.xy-.5)*vec2(.162,.5)*near; G=vec3(-q.z*g.x/(l*l),g.y,(q.x+.025)*g.x/(l*l)); up=(t.w-.5)*.55*near; c*=mix(1.,.45+1.15*t.z,near); c*=mix(.62,1.,smoothstep(.25,.75,ao)); r=.50; sp=.30; }
  else if(vK==2||vK==3||vK==5||vK==6){ bool top=vK==2; int at=vK<4?vK-2:vK-3; vec4 F=uFeel[at], S=uStuff[at]; float kind=top?uWear.x:vK==3?uLegs.x+10.:20.; r=F.y; sp=F.z; tr=F.w;
    // pictures are laid from the front or from the side, whichever sees the surface better (p); g: the slopes of all that is drawn
    vec2 p=side?vL.xy:vL.zy, g=vec2(0.);
    // folds: wide ones where the cloth hangs, narrow ones across the elbow, the knee and the waist
    if(F.x>0.){ float t=dot(vec2(vL.y,az)-uArm.xy,uArm.zw), arm=top?smoothstep(.02,-.02,length(vec2(vL.x,dot(vec2(vL.y,az)-uArm.xy,vec2(-uArm.w,uArm.z))))-.062)*smoothstep(.05,.10,t):0.;
      float bend=top?mix(hill((vL.y-uLegs.y-.02)*11.1)*.8,hill((t-uJoint.x)*11.8)*1.35,arm):hill((vL.y-uLegs.z)*10.)*.95+hill((vL.y-uLegs.w)*10.)*.8+smoothstep(uLegs.y-.10,uLegs.y-.22,vL.y)*smoothstep(.10,.0,az)*.4;
      vec4 f=paint(p/.42+sd*7.,6.,.42); bend=(.40+bend)*F.x; g=(f.xy-.5)*1.55*bend; c*=1.-.18*bend*(.62-f.z);
      // what is sewn on: d is how deep a line is (dark), rib a knitted edge
      if(near>.01){ float d=0., rib=0., k=uHeadAt.w; bool fr=vM.x>.12; 
        if(kind==1.||kind==2.){ float o=az-max(vL.y-uWear.y,0.)*.27, tp=uArm.x+.05*k, yn=mix(uWear.y,tp,.66), wl=vL.y<yn?.078*k*pow(clamp((vL.y-uWear.y+.01)/(yn-uWear.y+.01),0.,1.),.8):.050*k+.10*(vL.y-yn);
          if(fr&&vL.y>uWear.y-.01&&vL.y<tp){ d=max(d,line(o-wl,.0016)); d=max(d,.45*smoothstep(.012,0.,o-wl)*step(wl,o)); d=max(d,line(vL.y-yn-.35*(o-.05*k),.0022)*step(.030*k,o)*step(o,wl+.004)); }
          if(fr&&az<.02){ float st=kind==1.?.105*k:.135*k, i=round((uWear.y-.012-vL.y)/st); if(i>=0.&&i<(kind==1.?1.5:3.5)&&abs(vL.z)<.012){ float b=length(vec2(vL.z,vL.y-uWear.y+.012+i*st))-.0085; c=mix(c,c*.30+.012,clamp(.5-b*ip,0.,1.)); d=max(d,line(b,.0010)*.6); } }
          if(fr||side){ float w=vL.x>-.02?1.:0., pz=az-.112*k; vec2 u=vec2(pz,vL.y-uWear.w+.10*(kind==2.?pz:0.)); float b=box(u,vec2(.052*k,.024*k)); d=max(d,w*line(b,.0014)); d=max(d,w*.4*smoothstep(.010,0.,-(u.y+.024*k))*step(u.y,-.024*k)*step(abs(u.x),.052*k)); }
          if(!fr&&!side&&vM.x<0.) d=max(d,line(vL.z,.0012)*.7); d=max(d,.35*line(vL.y-uWear.z-.030,.0008)); if(arm>.5) d=max(d,.4*line(t-uJoint.y+.030,.0008)); }
#ifndef PLAIN
        else if(kind==3.){ rib=max(smoothstep(.052,.050,vL.y-uWear.z),arm*smoothstep(.052,.050,uJoint.y-t)); d=max(line(vL.y-uWear.z-.051,.0014)*(1.-arm),arm*line(t-uJoint.y+.051,.0014)); }
        else if(kind==4.){ d=max(line(vL.y-uWear.z-.020,.0008)*(1.-arm),arm*line(t-uJoint.y+.020,.0008))*.6; }
#endif
        else if(kind==5.){ d=line(vL.y-uLegs.z*2.18,.0016); c*=1.-.24*near*smoothstep(uLegs.z+.55,uLegs.z,vL.y)*wave(p.x*13.+.2*sin(vL.y*6.)); }
#ifndef PLAIN
        else if(kind==6.){ d=.6*max(line(vL.y-uWear.z-.018,.0008),line(vL.x+.02+.25*(vL.y-uWear.z-.2),.0010)*step(.3,abs(vM.z))*(1.-arm)); }
#endif
        else if(kind==7.){ float sl=step(.5,arm), w=fract(mix(vL.y,t,sl)*18.3/k); G=mix(vec3(0.,1.,0.),vec3(0.,uArm.z,sign(vL.z)*uArm.w),sl)*(.42-.84*w)*near; c*=1.-.30*near*smoothstep(.07,0.,min(w,1.-w));        // a quilted jacket: soft rolls between the stitches
          if(fr) d=max(line(vL.z,.0030),line(vL.z-.012,.0010)*.6); if(side||fr) d=max(d,line(box(vec2(az-.075,vL.y-uWear.w+.35*(az-.075)),vec2(.0008,.032)),.0016)*step(-.02,vL.x)); }
        else if(kind>10.&&kind<20.){ float zc=mix(uJoint.w,uJoint.z,clamp((vL.y-.08)/(uLegs.y-.16),0.,1.)); if(kind==11.&&vL.y<uLegs.y-.16) d=-.5*line(az-zc,.0030)*step(.0,abs(vM.x)-.5); 
#ifndef PLAIN
          if(kind==12.||kind==14.){ float s=line(vL.x-.004,.0013)*step(.4,vM.z*sign(vL.z)); d=max(d,s*.8); d=max(d,.6*line(vL.y-uLegs.w-.018,.0009)); }
#endif
          if(kind==12.){ c*=1.+.35*smoothstep(.10,.0,abs(az-zc))*step(0.,vM.x)*hill((vL.y-mix(uLegs.z,uLegs.y,.35))*5.9); }
#ifndef PLAIN
          if(kind==13.) d=max(d,.7*line(vL.x+.012+.03*sin(vL.y*9.),.0010)*step(.3,vM.z*sign(vL.z))); if(kind==15.) d=max(d,.6*line(vL.y-uLegs.w-.020,.0009));
#endif
        }
#ifndef PLAIN
        if(top&&uNeck.w>0.){ float n=vL.y-uNeck.y+uNeck.z*(vL.x-uNeck.x); d=max(d,.8*line(n+uNeck.w,.0010)); if(kind==3.) rib=max(rib,step(-uNeck.w,n)); }        // the band of the neck
        c*=1.-.30*rib*smoothstep(.0052,.0022,px)*wave(p.x*147.);
#endif
        c*=1.-.62*d*near; } }
    // the cloth itself: knitted, denim, or a soft thread; some suits have a quiet check. Only blue trousers are denim
    if(near>.01){ float jean=step(3.5,S.x); if(vC.b<vC.r*1.25&&jean>0.){ S=vec4(2.,6.25,1.4,.34); jean=0.; }
#ifdef PLAIN
      const vec4 t=vec4(.5,.5,.52,.5);
#else
      vec4 t=paint(p*S.y,S.x,1./S.y); float fine=near*smoothstep(.010,.005,px); g+=(t.xy-.5)*S.z*fine; c*=1.+S.w*fine*(t.z-.52); if(kind==1.||kind==11.) c*=1.+.45*t.w*fine*step(fract(sd*13.),.30);
#endif
      c=mix(c,vec3(dot(c,vec3(.33)))*1.35+.03,.22*t.w*near*jean); }
    if(top&&uKnit>.5&&sd<.20) c=mix(c,c*.25+.36,smoothstep(-.5,.5,(abs(fract(vL.y*19.)-.5)-.25)*ip*.0526)*.8);
    G+=side?vec3(g,0.):vec3(0.,g.yx); }
  else if(vK==4||vK==7||vK==9){ vec3 q=vec3(vL.x-uFoot.x,vL.y,az-uFoot.y)/uFoot.z; r=.46; sp=.32; float w=0.;
    if(vK==4&&near>.01&&uSex>=0.){ if(uFoot.w==1.){ float a=smoothstep(.022,.018,abs(q.z-.003))*step(.022,q.x)*step(q.x,.106)*step(.3,vM.y+.2); w=a*line((fract(q.x/.0165)-.5)*.0165*uFoot.z,.0028); c*=1.-.28*a*(1.-w); c*=1.-.5*max(line(q.x-.128+2.*q.z*q.z*9.,.0011),line((q.x+.040-.25*(q.y-.05))*uFoot.z,.0011)*step(q.x,0.)); r=.70; sp=.2; }
      else if(uFoot.w==2.){ float a=smoothstep(.014,.011,abs(q.z))*step(.040,q.x)*step(q.x,.082)*step(.3,vM.y); c*=1.-.45*a*step(.5,fract(q.x/.0125)); c*=1.-.4*line((q.x-.118+4.*q.z*q.z)*uFoot.z,.0009); r=.30; sp=.55; }
      else if(uFoot.w==3.){ float a=smoothstep(.028,.024,abs(q.x+.004-.10*(q.y-.12)))*step(.075,q.y)*step(.4,abs(vM.z)); c=mix(c,c*.35*(1.-.4*step(.5,fract(q.x/.006))),a); r=.40; sp=.45; } }
    if(vK!=4){ r=.75; sp=.15; if(near>.01&&uFoot.w==1.) c*=1.-.35*line(vL.y-.017,.0011)-.25*step(vL.y,.007); } }
  else if(vK==8){ r=.3; sp=.9; }
  gSnow=uSex<-1.5?.7:uSex<0.?.05:(vK==1||vK==6||vK==2)?.16:0.; ao*=mix(.72,1.,smoothstep(0.,.35,vL.y)); 
  // the slopes bend the normal: how the height changes to the next pixel, turned as the body has turned. The engine reads the shadow a little way out along the normal: here along the smooth one, or every fold would throw a black patch
  vec3 gX=dFdx(vP), gY=dFdy(vP), a=cross(gY,N), b=cross(N,gX), M; float d=dot(gX,a); M=normalize(abs(d)*N-sign(d)*(dot(G,dFdx(vL))*a+dot(G,dFdy(vL))*b)+1e-9*N); M=normalize(M+vec3(0.,up,0.)); vec2 nl=.32-.22*clamp(vec2(dot(N,uSunDir),dot(M,uSunDir)),0.,1.);
  o=vec4(lit(vP+N*nl.x-M*nl.y,Surf(c,M,r,sp,ao,tr,e)),1.); }`;

// PLAIN: the middle level and everything farther: without what is thinner than a pixel there
export const MAN_F = HEAD + LIGHT + FACE_CLOTH, MAN_F1 = HEAD + '#define PLAIN\n' + LIGHT + FACE_CLOTH;

// a soft shade under the feet
export const SPOT_V = HEAD + 'in vec3 position; in vec4 iA; out vec3 vQ; void main(){ vQ=vec3(position.xy,iA.w); vec3 p=vec3(position.x*.42,.012,position.y*.42)+iA.xyz; p.y+=length(p-cameraPosition)*.0005; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }', SPOT_F = HEAD + 'in vec3 vQ; out vec4 o; void main(){ float d=length(vQ.xy); o=vec4(0.,0.,0.,1.-.50*vQ.z*pow(max(1.-d,0.),1.5)); }';
// the lead of the dog: from the hand iA to the collar iC, it hangs a little
export const LEAD_V = HEAD + 'in vec3 position; in vec4 iA, iC; void main(){ float t=position.x*.5+.5; vec3 p=mix(iA.xyz,iC.xyz,t); p.y-=iC.w*4.*t*(1.-t); vec3 d=normalize(iC.xyz-iA.xyz), s=normalize(cross(d,cameraPosition-p)); p+=s*position.y*max(.006,length(p-cameraPosition)*.0006); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }', LEAD_F = HEAD + 'out vec4 o; void main(){ o=vec4(vec3(.010)*(1.+2.*(1.-uNight)),1.); }';
