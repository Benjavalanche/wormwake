// Uniforms and GLSL shared by every material, so sand, worm, rocks and sky always agree on light and haze.
import * as THREE from 'three';
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const wrapPi = a => { a = (a + Math.PI) % (2 * Math.PI); return a < 0 ? a + Math.PI : a - Math.PI; };
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const u = v => ({ value: v });
export const U = {
  uTime: u(0), uFog: u(.0006), uStorm: u(0), uNight: u(0), uFlash: u(0), uSunEl: u(.3), uEast: u(1), uShadowOn: u(1), uExposure: u(1), uCave: u(0), uTall: u(1), uFlat: u(new THREE.Vector4(1e6, 1e6, 1, 0)),
  uSunDir: u(V3(0, 1, 0)), uSunCol: u(new THREE.Color()), uSkyZen: u(new THREE.Color()), uSkyHor: u(new THREE.Color()), uGlow: u(new THREE.Color()),
  uAmb: u(new THREE.Color()), uBounce: u(new THREE.Color()), uSandA: u(new THREE.Color(.66, .47, .30)), uSandB: u(new THREE.Color(.34, .21, .125)),
  uNoise: u(null), uHMap: u(null), uSurf: u(null), uRipple: u(null), uGrain: u(null), uScale: u(null), uShadowMap: u(null), uShadowMat: u(new THREE.Matrix4()),
};
export const GLSL = /* glsl */`
uniform float uTime,uFog,uStorm,uNight,uFlash,uSunEl,uEast,uShadowOn,uExposure,uCave;
uniform vec3 uSunDir,uSunCol,uSkyZen,uSkyHor,uGlow,uAmb,uBounce;
uniform sampler2D uNoise,uHMap,uSurf;uniform vec4 uFlat;uniform float uTall;
const float TILE=1536.;
float macroH(vec2 p){return 8.*sin(p.x*.0017+1.)*cos(p.y*.0013+.4)+5.*sin(p.y*.0031+p.x*.0009)+26.*sin(p.x*.00231+p.y*.00093+.7)*sin(p.y*.00197-p.x*.0007+2.1);}
float flatK(vec2 p){return 1.-smoothstep(uFlat.z,uFlat.z*1.6,distance(p,uFlat.xy));}
float groundH(vec2 p){return mix(textureLod(uHMap,p/TILE,0.).r*uTall+macroH(p),uFlat.w,flatK(p));}
vec3 skyBase(vec3 d){
  float y=max(d.y,0.),mu=max(dot(d,uSunDir),0.);
  float g=1.-exp(-y*3.6);
  vec3 c=mix(uSkyHor,uSkyZen,g);
  float m2=mu*mu,m4=m2*m2,m8=m4*m4,m32=m8*m8*m8*m8;
  c+=uGlow*(m4*.22+m8*.25+m32*.55)*(1.-g*.55);
  return c+uFlash*vec3(.35,.4,.6);
}
vec3 applyFog(vec3 c,vec3 wp){
  vec3 v=wp-cameraPosition;float L=length(v);vec3 d=v/L;
  float x=L*uFog;float f=1.-exp(-x*(.3+.7*min(x*1.4,1.)));
  return mix(c,skyBase(vec3(d.x,max(d.y,.012),d.z)),f);
}
vec3 finish(vec3 c){c*=uExposure;c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);float l=dot(c,vec3(.32,.56,.12));c=mix(vec3(l),c,.84);return c*mix(vec3(.88,.83,.80),vec3(1.01,.985,.935),smoothstep(0.,.6,l));}
vec3 toLin(vec3 c){return c*(c*(c*.305306011+.682171111)+.012522878);}
`;
// finish() yields display-referred values; toLin undoes the framebuffer encode that colorspace_fragment applies.
export const OUT = /* glsl */`gl_FragColor.rgb=finish(gl_FragColor.rgb);
#include <colorspace_fragment>`;
export const LIGHT = /* glsl */`
uniform highp sampler2DShadow uShadowMap;uniform mat4 uShadowMat;
float shadowAt(vec3 wp){
  vec3 q=(uShadowMat*vec4(wp,1.)).xyz;vec2 e=abs(q.xy-.5)*2.;float k=1.-smoothstep(.8,.98,max(e.x,e.y));
  if(k<=0.||q.z>1.)return 1.;
  float z=q.z-.0022;const float o=.0009;
  float s=texture(uShadowMap,vec3(q.xy+vec2(o,o*.4),z))+texture(uShadowMap,vec3(q.xy+vec2(-o*.4,o),z))+texture(uShadowMap,vec3(q.xy+vec2(-o*.6,-o),z));
  return mix(1.,s*.3333,k*uShadowOn);
}
float duneShade(vec2 p,float above){vec4 s=texture2D(uSurf,p/TILE);float h=mix(s.a,s.b,uEast)*.7854*uTall*(1.-flatK(p));return smoothstep(-.03,.05,uSunEl-h+above*.022);}
vec3 shade(vec3 alb,vec3 N,vec3 V,float sh,float ao,float gloss,float spec){
  float nl=max(dot(N,uSunDir),0.);
  vec3 amb=mix(uBounce,uAmb,N.y*.5+.5)*ao;
  vec3 H=normalize(V+uSunDir);float nh=max(dot(N,H),0.);
  float s=pow(nh,gloss)*spec*(gloss*.045+.35);
  return alb*(amb+uSunCol*nl*sh+uFlash*vec3(.9,1.,1.4)*(N.y*.5+.5))+uSunCol*s*sh*nl;
}
`;
export function mat(o) {
  const m = new THREE.ShaderMaterial({ uniforms: { ...U, ...(o.uniforms || {}) }, vertexShader: GLSL + (o.light ? LIGHT : '') + o.vs, fragmentShader: GLSL + (o.light ? LIGHT : '') + o.fs,
    side: o.side ?? THREE.FrontSide, transparent: !!o.transparent, depthWrite: o.depthWrite ?? !o.transparent, depthTest: o.depthTest ?? true, defines: o.defines || {} });
  m.toneMapped = false;
  if (o.blend === 'add') { m.blending = THREE.AdditiveBlending; }
  if (o.blend === 'pre') { m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendEquation = THREE.AddEquation; }
  return m;
}
// Vertex-coloured solid used for the saddle, rocks, skiffs, ruins. rgb = colour, aEm = emissive strength.
export function solid(o = {}) {
  return mat({ light: true, side: o.side, uniforms: o.uniforms, defines: { ...(o.inst ? { INST: 1 } : {}), ...(o.rock ? { ROCK: 1 } : {}), ...(o.tint ? { TINT: 1 } : {}), ...(o.hue ? { HUE: 1 } : {}), ...(o.wear ? { WEAR: o.wear.toFixed(3) } : {}), ...(o.bricks ? { BRICKS: 1 } : {}) },
    vs: /* glsl */`attribute vec3 color;attribute float aEm;varying vec3 vC,vN,vW,vL;varying float vE,vS,vB;
    #if defined(TINT)||defined(HUE)
    attribute vec4 aTint;varying vec4 vT;
    #endif
    void main(){vC=color;vE=aEm;vL=position;
    #ifdef INST
      mat4 M=modelMatrix*instanceMatrix;
    #else
      mat4 M=modelMatrix;
    #endif
    #if defined(TINT)||defined(HUE)
      vT=aTint;
    #endif
    vec4 w=M*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(M)*normal);
    vB=uCave>.5?99.:w.y-groundH(w.xz);vS=uCave>.5?1.:duneShade(w.xz,max(vB,0.));
    #ifdef INST
      gl_Position=projectionMatrix*viewMatrix*w;
    #else
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    #endif
    }`,
    fs: /* glsl */`varying vec3 vC,vN,vW,vL;varying float vE,vS,vB;uniform vec3 uSandA,uSandB;uniform sampler2D uGrain;
    #if defined(TINT)||defined(HUE)
    varying vec4 vT;
    #endif
    void main(){vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 V=normalize(cameraPosition-vW);vec3 a=vC;float ao=1.;
    #ifdef HUE
      vec3 gn=texture2D(uNoise,vec2(vW.x+vW.z,vW.y*1.7)*.043).rgb;a*=vT.rgb*(.62+.65*gn.g);ao=.6+.5*gn.b;
    #endif
    #ifdef ROCK
      vec3 n1=texture2D(uNoise,vW.xz*.021+vW.y*.013).rgb,n2=texture2D(uNoise,vec2(vW.x+vW.z,vW.y*2.2)*.047).rgb;
      float band=sin(vW.y*1.1+n1.r*7.)*.5+.5;a*=.55+.55*band*n2.g+.45*n1.b;ao=.55+.6*n2.r;
      N=normalize(N+(n2-.5)*vec3(.9,.5,.9));
      vec4 rg=texture2D(uGrain,vW.xz*.45);float cap=smoothstep(.55,.85,N.y+n1.g*.25)*.88;a=mix(a*(.72+.56*rg.b),mix(uSandA,uSandB,clamp(n2.g*1.3-.25,0.,.8))*(.62+.76*rg.b),cap);N=normalize(N+vec3(rg.r-.5,0.,rg.g-.5)*.5);
    #endif
    #ifdef BRICKS
      float bn=1.-smoothstep(50.,260.,distance(cameraPosition,vW));vec2 bq=vec2((vL.x+vL.z)*.34,vL.y*.85);bq.x+=floor(bq.y)*.5;vec2 bf=abs(fract(bq)-.5);
      a*=1.-(.46*max(smoothstep(.45,.49,bf.x),smoothstep(.40,.47,bf.y))-(fract(sin(dot(floor(bq),vec2(12.9,78.2)))*437.5)-.5)*.42)*bn*(1.-clamp(vE*4.,0.,1.));
    #endif
    #ifdef WEAR
      vec2 wq=(vL.xy+vL.zx*vec2(.83,.57))*WEAR;vec4 wn=texture2D(uNoise,wq*.23),wg=texture2D(uGrain,wq*1.1);float lit=clamp(vE*4.,0.,1.);
      a*=mix((.48+.80*wn.g)*(.66+.68*wg.b),1.,lit);a=mix(a,a*1.7+.02,smoothstep(.60,.85,wn.b)*.40*(1.-lit));
      float st=smoothstep(.20,1.,N.y*.85+(wn.r-.5)*1.2)*.55+(1.-smoothstep(-.2,2.2,vB+(wn.g-.5)*2.))*.55;
      a=mix(a,uSandA*(.50+.45*wg.b),clamp(st,0.,.85)*(1.-lit)*(1.-uCave));N=normalize(N+vec3(wg.r-.5,(wg.r-wg.g)*.5,wg.g-.5)*.55);
    #endif
      float sh=vS*shadowAt(vW+N*.12);
      vec3 c=shade(a,N,V,sh,ao,30.,.12);
      float fr=1.-max(dot(N,V),0.);c+=uAmb*a*fr*fr*fr*.7;
    #ifdef TINT
      c=mix(c,vT.rgb*2.4,vT.a);c+=vT.rgb*vE*1.25;
    #else
      c+=vC*vE*1.7;
    #endif
    #ifdef HUE
      c+=vec3(1.5,.42,.10)*vT.a*(.4+gn.r);
    #endif
      gl_FragColor=vec4(applyFog(c,vW),1.);${OUT}}` });
}
