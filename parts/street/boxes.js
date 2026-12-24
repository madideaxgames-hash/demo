// The rows of houses of the suburb: a box with a roof is two houses side by side, copied some two thousand times. The outline has a chimney on the wall between them and a dormer now and then; frames, sills, shutters, gutters, tiles and lamps are drawn here by formula.
// What a pair looks like follows from its size and its random number. Every line fades into its mean colour when it gets thinner than a point of the screen, so nothing flickers.
import { HEAD, LIGHT, WINDOW, HAZE } from '../../engine/glsl.js?v=aa56b5fa';
import { LINES } from './houses.js?v=aa56b5fa';

// aW, what a corner belongs to: 0 wall front and back, 1 wall at the ends, 2 roof, 3 and 4 sides of the chimney, 5 its top, 6 front of a dormer, 7 its cheeks, 8 its top. iA: x, z, turn, y; iS: width, depth, height, rise of the roof; iC: colour of the wall, roof (1 dark, 2 red) + random number
const place = `
in vec3 position; in float aW; in vec4 iA, iS, iC;
vec3 corner(out vec3 n, out vec2 u, out vec4 w){ vec3 q=position; int k=int(aW+.5); float seed=fract(iC.w); n=vec3(0.,1.,0.);
  if(k<3){ float up=max(q.y-1.,0.); vec3 p=vec3(q.x*iS.x,(q.y-up)*iS.z+up*iS.w,q.z*iS.y); u=p.xz; w=vec4(iS.w,iS.y,iS.x,2.); if(k==0){ n=vec3(0.,0.,q.z*2.); u=vec2(p.x*sign(q.z)+iS.x*.5,p.y); w=vec4(iS.x,iS.z,iS.w,0.); } else if(k==1){ n=vec3(q.x*2.,0.,0.); u=vec2(p.z+iS.y*.5,p.y); w=vec4(iS.y,iS.z,iS.w,1.); } else { p.x+=q.x*.10; p.z+=q.z*.7; p.y+=.12-abs(q.z)*1.4*iS.w/iS.y; } return p; }
  if(k<6){ vec3 s=vec3(1.15,1.0,.70)*step(.2,fract(seed*3.3)); float y0=iS.z+iS.w*.45, y1=iS.z+iS.w+.85; if(k==3) n=vec3(q.x*2.,0.,0.); if(k==4) n=vec3(0.,0.,q.z*2.); u=vec2(k==3?q.z*s.z:q.x*s.x,mix(y0,y1,q.y)-y1); w=vec4(s.xz,0.,3.); return vec3(q.x*s.x,mix(y0,y1,q.y),(fract(seed*9.1)-.5)*iS.y*.24+q.z*s.z)*step(.01,s.x); }
  float z=sign(q.z), back=abs(q.z)-1., on=step(.62,fract(seed*5.9+z*.21)), wide=(2.2+fract(seed*13.)*1.2)*on, f=.66, t=(k==6||q.y>.5)?1.:0.; float y0=iS.z+iS.w*(1.-f), far=f-1.55/max(iS.w,.1);      // a dormer: its front stands on the slope, its top runs back into the roof
  if(k==6) n=vec3(0.,0.,z); if(k==7) n=vec3(sign(q.x),0.,0.); u=vec2(q.x*wide,q.y*1.55); w=vec4(wide,1.55,0.,k==6?4.:6.); return vec3((step(.5,fract(seed*2.3+z*.13))-.5)*iS.x*.5+q.x*(wide+(k==8?.3:0.)),y0+q.y*1.55,z*iS.y*.5*mix(f,far,back)+(k==8&&back<.5?z*.25:0.))*on; }
vec3 stand(vec3 p){ float c=cos(iA.z), s=sin(iA.z); return vec3(iA.x+c*p.x+s*p.z,iA.w+p.y,iA.y-s*p.x+c*p.z); }
`;
export const BOX_V = HEAD + place + `out vec3 vP; flat out vec3 vN; out vec2 vU; flat out vec4 vC; flat out vec4 vD;
void main(){ vec3 n; vec2 u; vec4 w; vP=stand(corner(n,u,w)); float c=cos(iA.z), s=sin(iA.z); vN=vec3(c*n.x+s*n.z,n.y,c*n.z-s*n.x); vU=u; vC=vec4(iC.xyz*iC.xyz,iC.w); vD=w; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
export const BOX_SHADOW_V = HEAD + place + `void main(){ vec3 n; vec2 u; vec4 w; gl_Position=projectionMatrix*viewMatrix*vec4(stand(corner(n,u,w)),1.); }`;

export const BOX_F = HEAD + LIGHT + WINDOW + LINES + HAZE + `
in vec3 vP; flat in vec3 vN; in vec2 vU; flat in vec4 vC, vD; out vec4 o; const vec3 WARM=vec3(1.,.66,.34);
float box(vec2 p, vec2 h, float px){ vec2 d=h-abs(p); return clamp(min(d.x,d.y)/px+.5,0.,1.)*min(1.,2.*min(h.x,h.y)/px); }      // a rectangle with soft edges
// the glass of a far window: sky in it, pale curtains at its sides, in the evening a lamp behind some of them
vec3 glass(vec3 N, float side, float r, out float lamp){ vec3 V=normalize(cameraPosition-vP), R=reflect(-V,N); float F=.09+.9*pow(1.-max(dot(N,V),0.),5.); vec3 sky=uSunCol*.2+uZenith, c=mix(vec3(.030,.032,.036),vec3(.17,.16,.145),side*step(.35,fract(r*7.7)))*sky+mix(vec3(dot(uZenith,vec3(.3,.5,.2))),skyCol(vec3(R.x,abs(R.y)+.12,R.z)),.7)*F*.5; lamp=0.;
  if(uLampOn>.001){ lamp=step(r,uLit*1.05); c+=homeLight(fract(r*91.),fract(r*17.),fract(r*37.))*lamp*uWinGlow*uLampOn*.62*(1.-.35*side); } return c; }
void main(){ vec3 N=vN, c=vC.rgb, e=vec3(0); float seed=fract(vC.a), red=step(2.,vC.a), a1=fract(seed*7.13), a2=fract(seed*23.7), a3=fract(seed*51.3), r=.85, sp=.2, ao=1., px=max(length(dFdx(vP)),length(dFdy(vP))), fine=1.-smoothstep(.10,.30,px), sun=max(dot(N,uSunDir),0.); int k=int(vD.w+.5); THING(k==2||k>3?T_ROOF:T_HOUSE)
  vec3 frame=a2<.55?vec3(.62,.61,.58):vec3(.055,.055,.06), trim=mix(c,vec3(.66,.64,.60),.75);
  if(k<2){                                                  // a wall: bays along it, two storeys; q: metres from the middle of the bay, v: height in the storey
    float L=vD.x, H=vD.y, y=vU.y; bool end_=k==1; float n=end_?3.:4., b=L/n, y0=.22, st=(H-.32)*.5, fl=max(floor((y-y0)/st),0.), i=floor(vU.x/b), q=vU.x-(i+.5)*b, v=y-y0-fl*st, h=h1(vec2(i+seed*97.,fl+vD.w*31.)); bool low=fl<.5;
    float top=end_?H+vD.z*(1.-abs((i+.5)*b-L*.5)/(L*.5))-1.0:H-.35, hw=.50+.26*a1, wb=.92, wt=min(2.42,st-.34); bool door=low&&!end_&&abs(abs(i-1.5)-(a3<.5?.5:1.5))<.1, wide=low&&!door&&h<.42;
    if(wide){ hw=min(b*.5-.28,1.25); wb=.05; } if(door){ hw=.52; wb=-.2; wt=2.10; } bool has=y0+fl*st+wt<top+.01&&!(end_&&!low&&h>.80);
    PIC(c,vU) DYE(c) c=c*(.95+.09*fbm3(vU*vec2(.5,.9)+seed*31.))*(1.+(vn(vU*vec2(1.7,6.)+seed*9.)-.5)*(vC.r>vC.b*1.6?.22:.03)*fine); c*=mix(.62,1.,smoothstep(.1,.55,y));
    if(has){ vec2 mid=vec2(0.,(wb+wt)*.5), s=vec2(hw,(wt-wb)*.5), p=vec2(q,v)-mid; float hole=box(p,s,px), in_=box(p,s-.085,px)*(1.-line(abs(p.x),.035,px)*step(.55,hw)), out_=box(p,s+.13,px); c=mix(c,trim,max(out_-hole,0.)*(a3>.55?.75:.15)); c=mix(c,trim*1.1,box(vec2(p.x,v-wb+.06),vec2(hw+.12,.06),px)); c*=1.-.35*box(vec2(p.x,v-wb+.22),vec2(hw+.12,.10),px);
      if(!wide&&!door&&a3<.22){ float f=box(vec2(abs(p.x)-hw*1.5-.06,p.y),vec2(hw*.46,s.y),px); c=mix(c,(a1<.5?vec3(.13,.15,.16):vec3(.30,.31,.30))*(1.-.30*every(v,.16,.03,px)),f); }      // shutters
      float deep=line(wt-v,.10+.16*min(uSunDir.y/max(sun,.15),1.5),px)*hole, m=in_; c=mix(c,frame,hole); if(door){ c=mix(c,a1<.4?vec3(.16,.09,.05):a1<.7?vec3(.05,.075,.075):vec3(.075,.08,.09),in_); e+=c*WARM*uLampOn*.25*in_; m=0.; }
      if(m>.004){ float lamp; e+=glass(N,smoothstep(hw*.45,hw*.62,abs(p.x)),h,lamp)*m*(1.-.45*deep*(1.-lamp*uLampOn)); } c*=(1.-m)*(1.-.4*deep); }
    if(door){ float roof=box(vec2(q,v-2.42),vec2(1.0,.07),px); c=mix(c*(1.-.35*box(vec2(q,v-1.9),vec2(1.0,.5),px)),vec3(.07),roof); e+=vC.rgb*WARM*uLamp*uLampOn*.38*exp(-dot(vec2(q-.85,v-1.8),vec2(q-.85,v-1.8))*1.3); }
    if(!end_){ float d=H-y-.25; c*=1.-.45*clamp(1.-d/.75,0.,1.); c=mix(c,vec3(.10),box(vec2(0.,y-H+.22),vec2(1e3,.07),px)); c=mix(c,vec3(.12),line(abs(vU.x-L*.5),.05,px)*.8); } }      // the shadow of the eaves, the gutter, the pipe between the two houses
  else if(k==2){                                            // the roof: rows of tiles or seams of metal, ridge, edges, windows, solar panels
    N=normalize(cross(dFdx(vP),dFdy(vP))); if(N.y<0.) N=-N; float half_=vD.y*.5, slope=length(vec2(vD.x,half_))/half_, z=abs(vU.y), s=z*slope, side=vU.y>0.?1.:-1.; bool metal=red<.5&&a3>.80; c=red>.5?mix(vec3(.185,.080,.050),vec3(.150,.072,.050),a1):mix(vec3(.066,.069,.077),vec3(.115,.115,.120),a1);
    float near=1.-smoothstep(.08,.26,px); if(metal) c*=1.-.40*every(vU.x,.62,.03,px)+.22*every(vU.x+.05,.62,.02,px); else { float row=s/.36, t=floor(row); c*=mix(.93,.70+.46*fract(row),near)*(1.+(h1(vec2(floor(vU.x/.32+mod(t,2.)*.5),t+seed*50.))-.5)*.34*near); } c*=.80+.42*fbm3(vec2(vU.x*.5,s*.35)+seed*40.); r=metal?.5:.75; sp=metal?.6:.3; DYE(c) GLOSS(r,sp)
    c=mix(c,c*1.5+.02,line(z,.14,px)); c=mix(c,vec3(.09),line(half_-z,.13,px)); float u=vU.x-(vU.x>0.?.25:-.25)*vD.z; 
#ifdef LITE
    bool free=true;
#else
    bool free=fract(seed*5.9+side*.21)<.62;
#endif
    if(free&&fract(seed*7.7+side*.23)>.72){ vec2 p=vec2(vU.x-sign(fract(seed*13.)-.5)*vD.z*.25,s-half_*slope*.45), h=vec2(2.4,half_*slope*.26); float a=box(p,h,px); vec3 f=mix(vec3(.012,.018,.040),vec3(.16,.17,.19),max(every(p.x+h.x,1.03,.022,px),every(p.y+h.y,1.7,.022,px))); c=mix(c,f,a); r=mix(r,.15,a); sp=mix(sp,.9,a); }
    else if(free){ vec2 p=vec2(u,s-half_*slope*.5); float id=h1(vec2(step(0.,vU.x)+seed*70.,side)), on=step(id,.45), a=box(p,vec2(.42,.62),px)*on, g=box(p,vec2(.34,.54),px)*on; c=mix(c,vec3(.05),a-g); if(g>.004){ float lamp; e=glass(N,0.,fract(id*31.),lamp)*g; c*=1.-g; } } }
  else if(k==3){ c=vC.rgb*.80; PIC(c,vU) DYE(c) c=mix(c,vec3(.09),line(-vU.y,.14,px)); if(N.y>.5) c=vec3(.03); }
  else if(k==4){ float n=max(floor(vD.x/1.5+.5),1.), b=vD.x/n, i=floor(vU.x/b+n*.5), q=vU.x-(i+.5-n*.5)*b; c=vec3(.10,.10,.105); vec2 p=vec2(q,vU.y-.78), s=vec2(b*.5-.10,.56); float hole=box(p,s,px), g=box(p,s-.07,px); c=mix(c,frame,hole); if(g>.004){ float lamp; e=glass(N,0.,h1(vec2(i,seed*60.)),lamp)*g; c*=1.-g; } }
  else c=vec3(.085,.085,.09);
  c*=1.-.5*uNight*smoothstep(850.,1200.,length(vP.xz));      // hamlets by night: their windows are seen first, not their white walls
  o=vec4(haze(lit(vP,Surf(c,N,r,sp,ao,0.,e)),vP),1.); }`;

// the shape, once: walls, roof, chimney, a dormer at the front and at the back (not in lite mode: roof windows are painted instead)
export function boxShape({ T, lite }) {
  const P = [], h = .5, q = (w, ...a) => a.forEach(p => P.push(...p, w)), quad = (w, a, b, c, d) => q(w, a, b, c, a, c, d);
  for (const s of [1, -1]) { quad(0, [-h * s, 0, h * s], [h * s, 0, h * s], [h * s, 1, h * s], [-h * s, 1, h * s]); quad(1, [h * s, 0, h * s], [h * s, 0, -h * s], [h * s, 1, -h * s], [h * s, 1, h * s]); q(1, [h * s, 1, h * s], [h * s, 1, -h * s], [h * s, 2, 0]); quad(2, [-h * s, 1, h * s], [h * s, 1, h * s], [h * s, 2, 0], [-h * s, 2, 0]); }
  for (const s of [1, -1]) { quad(3, [h * s, 0, h * s], [h * s, 0, -h * s], [h * s, 1, -h * s], [h * s, 1, h * s]); quad(4, [-h * s, 0, h * s], [h * s, 0, h * s], [h * s, 1, h * s], [-h * s, 1, h * s]); } quad(5, [-h, 1, h], [h, 1, h], [h, 1, -h], [-h, 1, -h]);
  if (!lite) for (const s of [1, -1]) { quad(6, [-h * s, 0, s], [h * s, 0, s], [h * s, 1, s], [-h * s, 1, s]); quad(8, [-h * s, 1, s], [h * s, 1, s], [h * s, 1, 2 * s], [-h * s, 1, 2 * s]); q(7, [h * s, 0, s], [h * s, 1, 2 * s], [h * s, 1, s]); q(7, [-h * s, 0, s], [-h * s, 1, s], [-h * s, 1, 2 * s]); }
  const g = new T.BufferGeometry(), n = P.length / 4; g.setAttribute('position', new T.Float32BufferAttribute(P.filter((_, i) => i % 4 < 3), 3)); g.setAttribute('aW', new T.Float32BufferAttribute(P.filter((_, i) => i % 4 === 3), 1)); return g; }
