// The night of the part "street": the light in the flats, the far lamps as points, the shine of the lamps on the lake, the church lit from below.
import { HEAD } from '../../engine/glsl.js?v=aa56b5fa';

// the light of a flat or a house: warm bulbs from 2400 to 4000 K, most about 2900 K, some rooms with one small lamp only. t, b, v: three random numbers of the window
export const HOME = `
vec3 homeLight(float t, float b, float v){ vec3 c=t<.28?vec3(1.,.53,.25):t<.72?vec3(1.,.66,.39):t<.93?vec3(1.,.76,.52):vec3(1.,.86,.68); return c*(.22+1.10*v*v)*(.75+.5*b); }
`;

// Lamps too far away for a model and a halo: a soft point that is never smaller than about two points of the screen, so that it does not flicker, and gets fainter instead.
// iA: place and size in metres, iC: colour. Seen from above a point is drawn some 30 m nearer than it is, which lifts it over the crowns of the street: the rows of lamps show where the streets run. From the ground only 5 m, so that no lamp shines through a house
export const SPARK_V = HEAD + `in vec3 position; in vec4 iA, iC; uniform float uPx; uniform vec3 uLamp; out vec2 vQ; flat out vec3 vC; void main(){ vec4 v=viewMatrix*vec4(iA.xyz,1.); float d=length(v.xyz), s=max(iA.w*(1.+.8*uRain),1.7*uPx*d);
  vQ=position.xy; vC=iC.rgb*uLamp*uLampOn*min(1.,.30+500./d)*exp(-d*(.00006+.0012*uRain)); v.xy+=position.xy*s; v.xyz*=1.-min((5.+85.*max(cameraPosition.y-iA.y,0.)/d)/d,.2); gl_Position=uLampOn<.004?vec4(2.,2.,2.,1.):projectionMatrix*v; }`;
export const SPARK_F = HEAD + `in vec2 vQ; flat in vec3 vC; out vec4 o; void main(){ float d=dot(vQ,vQ); if(d>1.) discard; o=vec4(vC*(exp(-d*5.)-.0067),1.); }`;

// The lamps round the lake as rippled water shows them: a long narrow streak below each, broken by the small waves. It is the share of the waves that lean just so that they mirror the lamp into the eye
export const SHINES = 24;
export const SHINE = `
uniform vec4 uShineP[${SHINES}]; uniform vec3 uShineC[${SHINES}]; uniform int uShines;
vec3 shine(vec3 P, vec3 V, vec2 sl, float px){ vec3 c=vec3(0); vec2 q=P.xz*1.35, t=vec2(.31,.26)*uTime; float a=vn(q+t), b=vn(q*2.3-t.yx*1.4), k=1.-smoothstep(.5,1.6,px), dash=mix(.55,.05+1.9*smoothstep(.46,.72,a*.55+b*.45),k); sl+=vec2(a-.5,b-.5)*.07*k;      // dash: small crests that break the streak; they stand in the world, so nothing swims when the camera moves
  for(int i=0;i<uShines;i++){ vec3 L=uShineP[i].xyz-P; float l2=dot(L,L); L*=inversesqrt(l2); vec3 H=V+L; vec2 s=H.xz/max(H.y,.02)-sl; c+=uShineC[i]*exp(-dot(s,s)*105.)/(l2+uShineP[i].w); } return c*dash; }
`;
