// The worm: a body that follows the exact path its head carved, bent on the GPU from a small "spine" texture.
import * as THREE from 'three'; import { U, V3, mat, OUT, LIGHT, GLSL, clamp, lerp, damp, smooth, wrapPi, rand } from './shared.js'; import { groundH, SAND } from './ground.js'; import { Geo } from './geo.js';
export const MAXW = 5, SP = 128; const STEP = 1, CAP = 900, WK = 4, TRAILS = 2, ROWS = MAXW * 2 + TRAILS * 2;
const ss = smooth;
function curve(k) { return v => { for (let i = 1; i < k.length; i++) if (v <= k[i][0]) { const a = k[i - 1], b = k[i], t = (v - a[0]) / (b[0] - a[0]); return lerp(a[1], b[1], t * t * (3 - 2 * t)); } return k[k.length - 1][1]; }; }
export function hideShape(th, z) { const gz = (x, c, w) => Math.exp(-(((x - c) / w) ** 2)), d = Math.abs(th) * 57.2958, lift = Math.pow(clamp(z / .9), 1.6) * (z > .9 ? clamp((1 - z) / .1) : 1), armor = 1 - ss(84, 104, d); let r = .93 + armor * (.080 * lift) + (1 - armor) * .035 * Math.sin(z * Math.PI * 2); r += armor * (.030 * (1 - ss(7, 13, d)) + .055 * gz(d, 38, 6) * (.4 + .6 * lift) + .16 * gz(d, 84, 9) * (.55 + .45 * lift)) - .03 * gz(d, 19, 5) - .03 * gz(d, 60, 6); return r; }
function segmentGeo() {
  const g = new Geo(), gz = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
  const shape = hideShape; void gz;
  g.grid(30, 6, (u, v) => { const th = (u * 2 - 1) * Math.PI, z = v < .85 ? v / .85 * .9 : .9 + (v - .85) / .15 * .1, r = shape(th, z); return [Math.sin(th) * r * 1.13, Math.cos(th) * r * .90, z]; }, (u, v) => ({ aU: [u, v < .85 ? v / .85 * .9 : .9 + (v - .85) / .15 * .1], aK: [Math.abs(u * 2 - 1) < .54 ? 0 : 1, 0] }), false);
  for (const s of [-1, 1]) {
    g.grid(6, 3, (u, v) => { const sp = u, ch = (v - .5) * (1 - .62 * u * u) * 1.05; return [s * (1.10 + sp * 1.15), -.05 - sp * .28 + .10 * Math.sin(sp * 3.1), .5 + ch + sp * sp * .55]; }, (u, v) => ({ aU: [u, v], aK: [2, u * s] }), s > 0);
  }
  return g.build();
}
function farGeo() { // the same ring of hide with a fifth of the triangles, for anything beyond about seventy metres
  const g = new Geo(), Z = v => v < .75 ? v / .5 * .9 : 1; g.grid(14, 2, (u, v) => { const th = (u * 2 - 1) * Math.PI, z = Z(v), r = hideShape(th, z); return [Math.sin(th) * r * 1.13, Math.cos(th) * r * .90, z]; }, (u, v) => ({ aU: [u, Z(v)], aK: [Math.abs(u * 2 - 1) < .54 ? 0 : 1, 0] }), false);
  for (const s of [-1, 1]) g.grid(2, 1, (u, v) => { const ch = (v - .5) * (1 - .62 * u * u) * 1.05; return [s * (1.10 + u * 1.15), -.05 - u * .28 + .10 * Math.sin(u * 3.1), .5 + ch + u * u * .55]; }, (u, v) => ({ aU: [u, v], aK: [2, u * s] }), s > 0); return g.build();
}
function headGeo() {
  const g = new Geo(), W = curve([[0, 1.02], [.16, 1.48], [.42, 1.30], [.72, .86], [.92, .40], [1, .10]]), T = curve([[0, .94], [.2, 1.06], [.5, .84], [.8, .44], [1, .06]]), B = curve([[0, -.02], [.4, .04], [.75, -.04], [1, -.30]]), Z = v => -.35 + v * 3.15;
  const gz = (x, c, w) => Math.exp(-(((x - c) / w) ** 2)), A = 98 * Math.PI / 180;
  const top = (u, v) => { const th = (u * 2 - 1) * A, d = Math.abs(th) * 57.2958, w = W(v), saw = ((v * 4.2) % 1), lip = Math.pow(saw, 2) * .045 * (v < .95 ? 1 : 0); let r = 1 + lip + .10 * gz(d, 0, 6) * (1 - v * .4) + .055 * gz(d, 36, 6) - .05 * gz(d, 18, 6) - .07 * gz(d, 62, 7) + .13 * ss(70, 90, d) * ss(0, .12, v); return [Math.sin(th) * w * r, B(v) + Math.cos(th) * T(v) * r, Z(v)]; };
  g.grid(28, 22, top, (u, v) => ({ aU: [u, v * 3.2], aK: [0, v], aH: [0] }), true);
  g.grid(12, 14, (u, v) => { const th = (u * 2 - 1) * A * .97, w = W(v) * .97; return [Math.sin(th) * w, B(v) + .02 + Math.max(0, Math.cos(th)) * T(v) * .55, Z(v)]; }, (u, v) => ({ aU: [u, v], aK: [4, v], aH: [0] }), false);
  g.grid(24, 2, (u, v) => { const p = top(u, 0), k = 1 - v * .16; return [p[0] * k, p[1] * k, p[2] + v * .10]; }, (u, v) => ({ aU: [u, 3 + v], aK: [8, v], aH: [0] }), true);
  const jw = v => W(v) * .84, jd = curve([[0, .86], [.3, .78], [.65, .46], [.9, .20], [1, .04]]), jz = v => -.35 + v * 2.72;
  g.grid(18, 12, (u, v) => { const th = (u * 2 - 1) * 1.62, d = Math.abs(th) * 57.3; const r = 1 + .05 * gz(d, 0, 8) + .04 * Math.pow((v * 5) % 1, 2); return [Math.sin(th) * jw(v) * r, B(v) - .05 - Math.cos(th) * jd(v) * r, jz(v)]; }, (u, v) => ({ aU: [u, v * 2.6], aK: [1, v], aH: [1] }), false);
  g.grid(10, 12, (u, v) => { const th = (u * 2 - 1) * 1.6; return [Math.sin(th) * jw(v) * .96, B(v) - .06 - Math.max(0, Math.cos(th)) * jd(v) * .5, jz(v)]; }, (u, v) => ({ aU: [u, v], aK: [4, v], aH: [1] }), true);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) { const v = .30 + i * .115, u = .5 + s * .5 * (64 / 98), p = top(u, v); g.ball(p[0] * 1.01, p[1] + .03, p[2], .098 - i * .012, 8, 5, () => ({ aU: [0, 0], aK: [6, 0], aH: [0] })); }
    for (let i = 0; i < 15; i++) { const v = .22 + i * .046, x = s * W(v) * .86, y = B(v), z = Z(v), l = .62 * (1 - v * .55); g.grid(1, 2, (a, b) => [x - s * (.18 * a + b * .10), y - b * l, z + .05 * b], (a, b) => ({ aU: [a, b], aK: [7, b], aH: [0] }), false); }
  }
  return g.build();
}
const FRAME = /* glsl */`
uniform highp sampler2D uSpine;uniform vec4 uInfo[${MAXW}];uniform float uSeat;
vec4 sp(float u,int row){float x=clamp(u,0.,1.)*${SP - 1}.;float i=floor(x);return mix(texelFetch(uSpine,ivec2(int(i),row),0),texelFetch(uSpine,ivec2(int(min(i+1.,${SP - 1}.)),row),0),x-i);}
void frame(int w,float u,out vec4 P,out vec3 T,out vec3 Q,out vec3 R,out vec4 X){P=sp(u,w*2);X=sp(u,w*2+1);float d=1.3/${SP - 1}.;T=normalize(sp(u-d,w*2).xyz-sp(u+d,w*2).xyz);Q=normalize(X.xyz-T*dot(X.xyz,T));R=cross(T,Q);}
`;
const BODYV = /* glsl */`${FRAME}attribute vec2 aU,aK,aI;varying vec3 vN,vW;varying vec2 vU,vK;varying float vS,vG,vSeg;flat varying int vI;
void main(){int w=int(aI.x+.5);vI=w;vec4 inf=uInfo[w];float seg=aI.y,s=(seg+position.z)/inf.y;vec3 q=position,n=normal;float k=aK.x;
  vec4 P,X;vec3 T,Q,R;
  if(k>1.5&&k<2.5){float side=sign(aK.y),e=abs(aK.y);float a=sin(uTime*3.4-seg*.62+side*.5)*.42*e;q.x-=side*abs(a)*.25*e;q.y+=a*1.05*e;q.z+=cos(uTime*3.4-seg*.62+side*.5)*.38*e;float l=smoothstep(2.,5.,seg);q.x=side*mix(1.,abs(q.x),l);}
  if(k>2.5){float vis=smoothstep(inf.z,inf.z+3.,seg)*(1.-.55*smoothstep(.55,1.,s));if(w==0)vis*=.06+.94*smoothstep(2.,7.,abs(seg-uSeat));q.x+=sin(uTime*1.7-seg*.5)*.10*aK.y*aK.y;q.y=mix(.7,q.y,vis);}
  s=(seg+q.z)/inf.y;frame(w,s,P,T,Q,R,X);
  float r=P.w;vec3 loc=P.xyz+(R*q.x+Q*q.y)*r;vec4 W=modelMatrix*vec4(loc,1.);vW=W.xyz;vN=normalize(R*n.x+Q*n.y-T*n.z*1.35);
  vU=aU;vK=aK;vSeg=seg+q.z;vG=uCave>.5?-1e4:groundH(W.xz);vS=uCave>.5?1.:duneShade(W.xz,max(W.y-vG,0.));`;
const HEADV = /* glsl */`${FRAME}uniform float uJaw[${MAXW}];attribute vec2 aU,aK;attribute float aH,aI;varying vec3 vN,vW;varying vec2 vU,vK;varying float vS,vG,vSeg;flat varying int vI;
void main(){int w=int(aI+.5);vI=w;vec4 P,X;vec3 T,Q,R;frame(w,0.,P,T,Q,R,X);vec3 q=position,n=normal;float j=uJaw[w];
  if(aH>.5&&aH<1.5){float a=j*.62,c=cos(a),s=sin(a);vec3 o=vec3(0.,-.05,.1);q-=o;q=vec3(q.x,q.y*c-q.z*s,q.y*s+q.z*c)+o;n=vec3(n.x,n.y*c-n.z*s,n.y*s+n.z*c);}
  if(aH>1.5){float sd=aH>2.5?1.:-1.,a=(j*.5-.06)*sd,c=cos(a),s=sin(a);vec3 o=vec3(1.12*sd,-.12,.85);q-=o;q=vec3(q.x*c+q.z*s,q.y,-q.x*s+q.z*c)+o;n=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);}
  float r=P.w/.97;vec3 loc=P.xyz+(R*q.x+Q*q.y+T*q.z)*r;vec4 W=modelMatrix*vec4(loc,1.);vW=W.xyz;vN=-normalize(R*n.x+Q*n.y+T*n.z);
  vU=aU;vK=aK;vSeg=-position.z;vG=uCave>.5?-1e4:groundH(W.xz);vS=uCave>.5?1.:duneShade(W.xz,max(W.y-vG,0.));`;
const HIDE = /* glsl */`uniform sampler2D uScale,uGrain;uniform vec4 uInfo[${MAXW}];uniform vec3 uPA[${MAXW}],uPB[${MAXW}],uPG[${MAXW}];uniform vec3 uSandA;varying vec3 vN,vW;varying vec2 vU,vK;varying float vS,vG,vSeg;flat varying int vI;
void main(){vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 V=cameraPosition-vW;float L=length(V);V/=L;vec4 inf=uInfo[vI];vec3 A=uPA[vI],B=uPB[vI],G=uPG[vI];float k=vK.x;
  vec2 suv=vec2(vU.x*6.,vSeg*.95);vec4 t=texture2D(uScale,suv);vec4 t2=texture2D(uScale,suv*3.7);vec4 nz=texture2D(uNoise,vec2(vU.x*2.,vSeg*.083));
  float pulse=pow(.5+.5*sin(vSeg*.42+uTime*2.6),4.)*(.55+inf.x)+.16+inf.x*.55;
  vec3 alb,em=vec3(0.);float gloss=42.,spec=.55,ao=1.;float fr=1.-max(dot(N,V),0.);
  if(k<1.5){                                                       // armour and belly
    float bel=k>.5?1.:0.;vec2 sl=(t.rg-.5)*1.7+(t2.rg-.5)*.65;
    vec3 tx=normalize(cross(N,vec3(.13,.2,1.)));vec3 ty=cross(N,tx);N=normalize(N-(tx*sl.x+ty*sl.y)*(.75-.4*bel));
    float av=abs(vU.x*2.-1.);vec4 cr=texture2D(uNoise,vec2(vU.x*7.,vSeg*.62)),gr=texture2D(uGrain,suv*2.3);
    alb=mix(A,B,clamp(t.a*.45+nz.r*.8-.32,0.,1.));
    float cv=fract(vSeg*.5+av*1.15+(nz.r-.5)*.35);float chev=smoothstep(.06,.16,cv)*smoothstep(.52,.40,cv);alb=mix(alb,B*1.45,chev*(.30+.45*nz.g)*(1.-bel));   // pale chevrons swept back over the spine
    alb*=(.34+.80*t.b)*(.70+.60*gr.b);alb*=1.-.55*smoothstep(.70,.92,cr.b);                                                        // grit in the scales, and dry cracks between them
    alb=mix(alb,B*.7+vec3(.06,.045,.032),bel*.6);
    float z=fract(vSeg);float lip=k<.5?smoothstep(.80,.93,z)*(1.-smoothstep(.965,.99,z)):0.;alb=mix(alb,vec3(.46,.33,.20),lip*.6*smoothstep(.25,.6,nz.g+.2));
    ao=mix(.32,1.,smoothstep(.0,.20,z));
    float seam=(1.-smoothstep(.0,.13,z))*(.35+.65*nz.b);float dots=0.;float a=abs(vU.x*2.-1.);
    dots=smoothstep(.030,.012,abs(a-.355))*smoothstep(.17,.07,abs(z-.45))+smoothstep(.016,.006,abs(a-.12))*smoothstep(.10,.04,abs(z-.55))*.8;
    float crev=pow(1.-t.b,3.)*.14;
    em=G*((seam*.62+dots*2.2)*pulse+crev*pulse*.5)*(1.-bel*.7);
    vec3 ir=.5+.5*cos(6.283*(fr*.95+t.a*.22+vec3(.02,.36,.66)));alb+=ir*(A+B)*fr*fr*.18*(1.-bel);spec=.10*(.25+t.b)*(.3+gr.b);gloss=20.;
  }else if(k<3.5){                                                 // paddles and sails: lit membrane with ribs
    float e=abs(vK.y);float ribs=smoothstep(.30,.05,abs(fract(vU.y*4.)-.5)*2.-.55*(1.-e));alb=mix(A*1.25,B*.9+G*.06,e*.75);alb*=.65+.35*ribs;
    float thru=max(dot(-N,uSunDir),0.);em=(G*.06+B*.8)*uSunCol*thru*.42*vS+G*(pow(e,5.)*.9+ribs*.05)*pulse;spec=.3;gloss=20.;
  }else if(k<4.5){alb=G*.16+.02;float y=vU.y;float th=smoothstep(.10,.30,y);em=G*th*(.12+1.5*pow(1.-y,2.4)*(.7+.3*sin(uTime*5.+y*18.)))*(.8+inf.x);alb*=th;}
  else if(k<5.5){float v=vK.y;alb=mix(vec3(.13,.09,.065),vec3(.70,.60,.45),smoothstep(.0,.75,v));alb*=.75+.35*texture2D(uNoise,vec2(vU.x*.7,v*2.4)).r;gloss=60.;spec=.8;em=G*pow(1.-v,9.)*.5;}
  else if(k<6.5){alb=vec3(.25,.10,.02);em=vec3(2.9,1.25,.22)*(.55+.45*max(dot(N,V),0.))*(1.+inf.x);spec=2.;gloss=90.;}
  else if(k>7.5){alb=mix(B,A,vK.y)*.9;ao=1.-vK.y*.6;spec=.3;}
  else{alb=vec3(.50,.39,.26);em=G*(.12+.35*vK.y);}
  float cr0=texture2D(uNoise,vec2(vU.x*11.,vSeg*.9)).r;float up=smoothstep(.55,.95,N.y+nz.r*.55-.25);float near=1.-smoothstep(.0,1.5,vW.y-vG+nz.g*1.6-.8);
  float dust=k<1.5?clamp(up*smoothstep(.42,.78,nz.g+.16*cr0)*(1.15-.9*t.b)*.75+near,0.,.80):near*.8;dust*=1.-uCave;alb=mix(alb,uSandA*(.30+.42*t.b)*(.62+.76*texture2D(uGrain,suv*2.3).b),dust);em*=1.-dust*.85;spec*=1.-dust;
  float sh=vS*shadowAt(vW+N*.35);vec3 c=shade(alb,N,V,sh,ao,gloss,spec);
  c+=(uAmb*.9+uGlow*.10)*fr*fr*fr*(1.-dust)*.55*ao;c+=em*(1.15+uNight*.8+uCave*.6);
  c+=G*inf.w*fr*1.6;
  gl_FragColor=vec4(applyFog(c,vW),1.);
  #ifdef GHOST
  gl_FragColor=vec4(G*(fr*fr*1.3+.08),1.);
  #endif
  ${OUT}}`;
export const PALETTES = {
  indigo: { name: 'Umber', a: [.024, .017, .013], b: [.112, .070, .041], g: [.24, .58, .48], cost: 0 },
  ember: { name: 'Cinder', a: [.040, .020, .016], b: [.200, .070, .036], g: [1.10, .36, .08], cost: 250 },
  jade: { name: 'Verdigris', a: [.034, .044, .034], b: [.150, .165, .110], g: [.42, .72, .30], cost: 450 },
  pearl: { name: 'Drybone', a: [.250, .205, .155], b: [.480, .400, .300], g: [.95, .62, .28], cost: 800 },
  void: { name: 'Eventide', a: [.012, .010, .010], b: [.066, .046, .040], g: [.95, .30, .22], cost: 1400 },
  sun: { name: 'Suncrown', a: [.170, .095, .032], b: [.500, .315, .120], g: [.45, .80, .75], cost: 2400 },
  boss: { a: [.100, .080, .068], b: [.330, .250, .185], g: [1.60, .34, .07] }, calf: { a: [.10, .080, .062], b: [.27, .205, .145], g: [.42, .70, .55] }, ghost: { a: [.1, .1, .1], b: [.1, .1, .1], g: [.35, .72, .68] },
};
const prof = u => u < .10 ? lerp(.97, 1, ss(0, .10, u)) : u < .42 ? 1 : lerp(1, .10, Math.pow((u - .42) / .58, 1.35));

// Height of the top of the head, x metres ahead of the neck (R-relative), matching headGeo.
const HT = curve([[0, .94], [.2, 1.06], [.5, .84], [.8, .44], [1, .06]]), HB = curve([[0, -.02], [.4, .04], [.75, -.04], [1, -.30]]);
export const headTop = (R, x) => { const v = clamp((x / (R / .97) + .35) / 3.15); return (HB(v) + HT(v) * (1.10 - .04 * v)) * R / .97; };
export class Body {
  constructor(row, R, len, segs, bare = -1) { Object.assign(this, { row, R, len, segs, bare, on: false, jaw: 0, glow: 0, flash: 0, wave: 1, calm: 14, whip: 0, spin: 0, spinS: 60 }); this.path = new Float32Array(CAP * 5); this.n = 0; this.count = 0; this.rem = 0; this.head = V3(); this.roll = 0; this.contact = 1; this.dir = V3(0, 0, -1); this.S = V3(); }
  reset(x, y, z, yaw, follow = true) { const dx = Math.sin(yaw), dz = Math.cos(yaw); this.head.set(x, y, z); this.n = 0; this.count = 0; this.rem = 0; for (let i = CAP - 1; i >= 0; i--) { const X = x + dx * i, Z = z + dz * i, Y = follow ? groundH(X, Z) - 1 : y; this.push(X, i ? Y : y, Z, 0, 1); } this.dir.set(-dx, 0, -dz); this.roll = 0; }
  shiftY(d) { for (let i = 0; i < CAP; i++) this.path[i * 5 + 1] += d; this.head.y += d; }
  push(x, y, z, r, c) { const j = (this.count % CAP) * 5; this.path[j] = x; this.path[j + 1] = y; this.path[j + 2] = z; this.path[j + 3] = r; this.path[j + 4] = c; this.count++; }
  move(p, roll, contact) { const l = ((this.count - 1) % CAP) * 5, P = this.path; let lx = P[l], ly = P[l + 1], lz = P[l + 2], lr = P[l + 3], lc = P[l + 4]; let d = Math.hypot(p.x - lx, p.y - ly, p.z - lz), g = 0; while (d >= STEP && g++ < 40) { const t = STEP / d; lx += (p.x - lx) * t; ly += (p.y - ly) * t; lz += (p.z - lz) * t; lr += (roll - lr) * t; lc += (contact - lc) * t; this.push(lx, ly, lz, lr, lc); d = Math.hypot(p.x - lx, p.y - ly, p.z - lz); } this.rem = d; this.dir.subVectors(p, this.head); this.head.copy(p); this.roll = roll; this.contact = contact; }
  at(s, o) { // o: [x,y,z,roll,contact]
    const P = this.path, h = this.head; if (s <= this.rem || this.rem === 0 && s === 0) { const j = ((this.count - 1) % CAP) * 5, t = this.rem > 1e-5 ? s / this.rem : 0; if (s < 0) { this.at(16, W2); let dx = h.x - W2[0], dy = h.y - W2[1], dz = h.z - W2[2]; const l = Math.hypot(dx, dy, dz) || 1; o[0] = h.x - dx / l * s; o[1] = h.y - dy / l * s; o[2] = h.z - dz / l * s; o[3] = this.roll; o[4] = this.contact; return o; } o[0] = lerp(h.x, P[j], t); o[1] = lerp(h.y, P[j + 1], t); o[2] = lerp(h.z, P[j + 2], t); o[3] = lerp(this.roll, P[j + 3], t); o[4] = lerp(this.contact, P[j + 4], t); return o; }
    const q = Math.min((s - this.rem) / STEP, CAP - 3), i = Math.floor(q), f = q - i, a = ((this.count - 1 - i + CAP * 2) % CAP) * 5, b = ((this.count - 2 - i + CAP * 2) % CAP) * 5; for (let c = 0; c < 5; c++) o[c] = P[a + c] + (P[b + c] - P[a + c]) * f; return o; }
  // Body centre including the swimming wave.
  pos(s, o, t = U.uTime.value) { this.at(s, o); const k = (s - this.calm) / (this.R * 5.5), a = ss(this.R * 3, this.R * 12, s) * (1 - Math.exp(-k * k)) * this.wave * this.R * .40 * clamp(o[4] * 1.3); o[1] += a * (Math.sin(s * .44 / this.R - t * 1.5) - .25); if (this.whip && s > this.len * .5) { const u = (s - this.len * .5) / (this.len * .5); this.at(s + 3, W); const dx = o[0] - W[0], dz = o[2] - W[2], l = Math.hypot(dx, dz) || 1, q = this.whip * u * u * (1 - Math.exp(-k * k)) * this.R * 4.5; o[0] += -dz / l * q; o[2] += dx / l * q; o[1] += Math.abs(this.whip) * u * u * this.R * .9; } if (this.spin) o[3] += this.spin * Math.exp(-(((s - this.spinS) / 85) ** 2)); return o; }
  // Frame of the hide at distance s behind the neck: centre, axes, and height of the walkable back.
  frame(s) { this.pos(s + 2.5, A); const bx = A[0], by = A[1], bz = A[2]; this.pos(s - 2.5, A); let tx = A[0] - bx, ty = A[1] - by, tz = A[2] - bz; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; this.pos(s, A); const h = Math.hypot(tx, tz) || 1, rx = -tz / h, rz = tx / h, c = Math.cos(A[3]), n = Math.sin(A[3]), up = V3(-rz * ty * c + rx * n, (rz * tx - rx * tz) * c, rx * ty * c + rz * n), z = (s / this.len * this.segs) % 1, back = this.R * prof(clamp(s / this.len)) * hideShape(0, z < 0 ? 0 : z) * .90, r = s < 3 ? lerp(headTop(this.R, Math.max(0, -s)), back, ss(-1, 3, s)) : back; return { p: V3(A[0], A[1], A[2]), f: V3(tx, ty, tz), r: V3(rx, 0, rz), up, h: r, yaw: Math.atan2(-tx, -tz), pitch: Math.asin(clamp(ty, -1, 1)), roll: A[3], contact: A[4] }; }
  top(s, side = 0, lift = 0) { const F = this.frame(s); return F.p.addScaledVector(F.up, F.h + lift).addScaledVector(F.r, side); }
}
const A = [0, 0, 0, 0, 0], B = [0, 0, 0, 0, 0], W = [0, 0, 0, 0, 0], W2 = [0, 0, 0, 0, 0];
export class WormSystem {
  constructor(scene, sm = 1024) {
    this.data = new Float32Array(SP * ROWS * 4); this.tex = new THREE.DataTexture(this.data, SP, ROWS, THREE.RGBAFormat, THREE.FloatType); this.tex.minFilter = this.tex.magFilter = THREE.NearestFilter; this.tex.needsUpdate = true;
    const v4 = () => Array.from({ length: MAXW }, () => new THREE.Vector4()), v3 = () => Array.from({ length: MAXW }, () => V3());
    this.u = { uSpine: { value: this.tex }, uInfo: { value: v4() }, uJaw: { value: new Array(MAXW).fill(0) }, uSeat: { value: 2 }, uPA: { value: v3() }, uPB: { value: v3() }, uPG: { value: v3() }, uScale: U.uScale, uGrain: U.uGrain, uSandA: U.uSandA };
    this.bodies = []; const seg = segmentGeo(), head = headGeo();
    const far = farGeo(); this.sg = this.inst(seg, 'aI', 2, 260); this.sf = this.inst(far, 'aI', 2, 260); this.ss = this.inst(far, 'aI', 2, 260); this.lod = 72; this.hg = this.inst(head, 'aI', 1, MAXW); this.gsg = this.inst(seg, 'aI', 2, 80); this.ghg = this.inst(head, 'aI', 1, 1);
    const mk = (g, v, extra = {}) => { const m = new THREE.Mesh(g, mat({ light: true, side: THREE.DoubleSide, uniforms: this.u, vs: v + 'gl_Position=projectionMatrix*modelViewMatrix*vec4(loc,1.);}', fs: HIDE, ...extra })); m.frustumCulled = false; scene.add(m); return m; };
    this.meshes = [mk(this.sg, BODYV), mk(this.hg, HEADV), mk(this.gsg, BODYV, { transparent: true, blend: 'add', defines: { GHOST: 1 } }), mk(this.ghg, HEADV, { transparent: true, blend: 'add', defines: { GHOST: 1 } })]; this.meshes[0].renderOrder = 2; this.meshes[1].renderOrder = 2; this.meshes[2].renderOrder = this.meshes[3].renderOrder = 28; this.meshes.push(mk(this.sf, BODYV)); this.meshes[4].renderOrder = 2;
    // Sun shadow of the worms (depth only, one map, rendered once per frame for both eyes)
    this.shadowScene = new THREE.Scene(); this.uVP = { value: new THREE.Matrix4() };
    const dm = (g, v) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, ...this.u, uVP: this.uVP }, vertexShader: GLSL + LIGHT.replace('uniform highp sampler2DShadow uShadowMap;', '').replace(/float shadowAt[\s\S]*?\n}\n/, '') + 'uniform mat4 uVP;' + v + 'gl_Position=uVP*vec4(W.xyz,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(1.);}', side: THREE.DoubleSide })); m.material.colorWrite = false; m.frustumCulled = false; this.shadowScene.add(m); return m; };
    this.smeshes = [dm(this.ss, BODYV), dm(this.hg, HEADV)];
    const rt = this.rt = new THREE.WebGLRenderTarget(sm, sm, { depthBuffer: true, generateMipmaps: false }); rt.depthTexture = new THREE.DepthTexture(sm, sm, THREE.UnsignedIntType); rt.depthTexture.compareFunction = THREE.LessEqualCompare; rt.depthTexture.minFilter = rt.depthTexture.magFilter = THREE.LinearFilter; U.uShadowMap.value = rt.depthTexture;
    this.cam = new THREE.OrthographicCamera(-155, 155, 155, -155, 1, 700);
    this.wakes = [0, 1].map(i => this.wake(scene, i)); this.origin = V3(); this.sig = '';
  }
  inst(g, n, size, cap) { const q = new THREE.InstancedBufferGeometry(); q.index = g.index; for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(cap * size), size)); q.instanceCount = 0; return q; }
  add(b, pal) { this.bodies.push(b); this.paint(b, pal); return b; }
  paint(b, pal) { const p = PALETTES[pal]; this.u.uPA.value[b.row].set(...p.a); this.u.uPB.value[b.row].set(...p.b); this.u.uPG.value[b.row].set(...p.g); }
  wake(scene, i) {
    const xs = [.45, .72, .92, 1.08, 1.25, 1.5, 1.9, 2.5, 3.3], p = [], idx = []; for (let k = 0; k < SP; k++) for (const s of [-1, 1]) for (const x of xs) p.push(x * s, k, 0); const w = xs.length;
    for (let k = 0; k < SP - 1; k++) for (let s = 0; s < 2; s++) for (let x = 0; x < w - 1; x++) { const a = (k * 2 + s) * w + x, b = a + 1, c = a + w * 2, d = c + 1; s ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, mat({ light: true, transparent: true, side: THREE.DoubleSide, uniforms: { uSpine: this.u.uSpine, uRipple: U.uRipple, uSandA: U.uSandA, uSandB: U.uSandB, uRow: { value: MAXW * 2 + i * 2 } },
      vs: /* glsl */`uniform highp sampler2D uSpine;uniform int uRow;varying vec3 vW;varying vec2 vSl;varying float vA;
      float pf(float x){return exp(-pow((x-1.12)/(x<1.12?.24:.62),2.))*smoothstep(.45,.75,x);}
      void main(){int k=int(position.y+.5);vec4 a=texelFetch(uSpine,ivec2(k,uRow),0),b=texelFetch(uSpine,ivec2(k,uRow+1),0);vec2 dir=a.zw,rt=vec2(-dir.y,dir.x);float R=b.y,x=abs(position.x),sg=sign(position.x);
        vec2 c=a.xy+modelMatrix[3].xz;vec2 p=c+rt*position.x*R;float n=texture2D(uNoise,p*.021).r;float amp=b.x*R*.48*(.55+n*.9);
        float h=pf(x)*amp;float s=(pf(x+.05)-pf(x-.05))/.1*b.x*.48*(.55+n*.9)*sg;vSl=rt*s;float d=distance(p,cameraPosition.xz);
        vW=vec3(p.x,groundH(p)+h+.04+d*.0035,p.y);vA=b.x*smoothstep(3.3,2.0,x)*b.z;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
      fs: /* glsl */`varying vec3 vW;varying vec2 vSl;varying float vA;${SAND}void main(){if(vA<.01)discard;gRel=(textureLod(uHMap,vW.xz/TILE,1.).r-textureLod(uHMap,vW.xz/TILE,6.).r)*(1.-flatK(vW.xz))*uTall*.085;vec3 c=sand(vW,vSl,.92,clamp(vA*1.2,0.,1.));gl_FragColor=vec4(applyFog(c,vW),clamp(vA*1.6,0.,1.));${OUT}}` }));
    m.frustumCulled = false; m.renderOrder = 6; scene.add(m); return m;
  }
  update(origin, dt, eye = origin) {
    const o = this.origin.set(Math.round(origin.x), Math.round(origin.y), Math.round(origin.z)), D = this.data; let sig = '';
    for (const b of this.bodies) {
      if (!b.on) continue; sig += b.row + (b.ghost ? 'g' : '') + ','; b.flash = Math.max(0, b.flash - dt * 4);
      this.u.uInfo.value[b.row].set(b.glow, b.segs, b.bare, b.flash); this.u.uJaw.value[b.row] = b.jaw;
      const r0 = b.row * 2 * SP * 4, r1 = r0 + SP * 4; let px = 0, py = 0, pz = 0;
      for (let i = 0; i < SP; i++) { const u = i / (SP - 1), s = u * b.len; b.pos(s, A); const j = i * 4; D[r0 + j] = A[0] - o.x; D[r0 + j + 1] = A[1] - o.y; D[r0 + j + 2] = A[2] - o.z; D[r0 + j + 3] = b.R * prof(u); let tx, ty, tz; if (i) { tx = px - A[0]; ty = py - A[1]; tz = pz - A[2]; } else { b.pos(1.2, B); tx = A[0] - B[0]; ty = A[1] - B[1]; tz = A[2] - B[2]; } px = A[0]; py = A[1]; pz = A[2]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; let rx = -tz, rz = tx; const rl = Math.hypot(rx, rz) || 1; rx /= rl; rz /= rl; const ux = -rz * ty, uy = rz * tx - rx * tz, uz = rx * ty; const c = Math.cos(A[3]), sn = Math.sin(A[3]); D[r1 + j] = ux * c + rx * sn; D[r1 + j + 1] = uy * c; D[r1 + j + 2] = uz * c + rz * sn; D[r1 + j + 3] = A[4]; }
      if (b.row < TRAILS) { const q0 = (MAXW * 2 + b.row * 2) * SP * 4, q1 = q0 + SP * 4, ph = b.rem + (b.count % WK); for (let i = 0; i < SP; i++) { const s = ph + (i - 7) * WK; b.at(s, A); b.at(s + 1.5, B); let dx = A[0] - B[0], dz = A[2] - B[2]; const l = Math.hypot(dx, dz) || 1, j = i * 4; D[q0 + j] = A[0] - o.x; D[q0 + j + 1] = A[2] - o.z; D[q0 + j + 2] = dx / l; D[q0 + j + 3] = dz / l; const u = clamp(s / b.len), taper = s < b.len ? Math.max(prof(u), .42) : .42; const settle = s < b.len * .6 ? 1 : 1 - ss(b.len * .6, 470, s); D[q1 + j] = clamp(A[4]) * ss(-26, -4, s) * (s < b.len ? 1 : .8) * (.25 + .75 * settle); D[q1 + j + 1] = b.R * taper; D[q1 + j + 2] = (1 - ss(385, 470, s)); } }
    }
    this.wakes.forEach((w, i) => { const b = this.bodies.find(q => q.row === i); w.visible = !!(b && b.on) && !U.uCave.value; w.position.copy(o); w.updateMatrixWorld(); });
    for (const m of [...this.meshes, ...this.smeshes]) { m.position.copy(o); m.updateMatrixWorld(); }
    this.tex.needsUpdate = true;
    { let n = 0, f = 0; const g = this.sg.attributes.aI, l = this.sf.attributes.aI, L2 = this.lod * this.lod; for (const b of this.bodies) { if (!b.on || b.ghost) continue; const r0 = b.row * 2 * SP * 4; for (let i = 0; i < b.segs; i++) { const j = r0 + Math.min(SP - 1, Math.round((i + .5) / b.segs * (SP - 1))) * 4, dx = D[j] + o.x - eye.x, dy = D[j + 1] + o.y - eye.y, dz = D[j + 2] + o.z - eye.z; if (dx * dx + dy * dy + dz * dz < L2) g.setXY(n++, b.row, i); else l.setXY(f++, b.row, i); } } this.sg.instanceCount = n; this.sf.instanceCount = f; g.needsUpdate = l.needsUpdate = true; }
    if (sig !== this.sig) { this.sig = sig; let n = 0, h = 0, gn = 0, gh = 0; for (const b of this.bodies) { if (!b.on) continue; for (let i = 0; i < b.segs; i++) b.ghost ? this.gsg.attributes.aI.setXY(gn++, b.row, i) : this.ss.attributes.aI.setXY(n++, b.row, i); (b.ghost ? this.ghg : this.hg).attributes.aI.setX(b.ghost ? gh++ : h++, b.row); } this.ss.instanceCount = n; this.hg.instanceCount = h; this.gsg.instanceCount = gn; this.ghg.instanceCount = gh; for (const g of [this.ss, this.hg, this.gsg, this.ghg]) g.attributes.aI.needsUpdate = true; }
  }
  cast(mesh) { const m = new THREE.InstancedMesh(mesh.geometry, this.castMat || (this.castMat = (() => { const q = new THREE.ShaderMaterial({ uniforms: { uVP: this.uVP }, vertexShader: 'uniform mat4 uVP;void main(){gl_Position=uVP*modelMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(1.);}', side: THREE.DoubleSide }); q.colorWrite = false; return q; })()), 1); m.instanceMatrix = mesh.instanceMatrix; m.frustumCulled = false; m.onSync = () => { m.count = mesh.count; m.visible = mesh.visible && mesh.count > 0; }; (this.casters || (this.casters = [])).push(m); this.shadowScene.add(m); return mesh; }
  renderShadow(r, center) {
    for (const m of this.casters || []) m.onSync();
    const c = this.cam, d = U.uSunDir.value, t = 310 / this.rt.width, L = V3(-d.z, 0, d.x).normalize(), Up = V3().crossVectors(d, L); // snap to texels so the shadow never crawls
    const a = Math.round(center.dot(L) / t) * t, b = Math.round(center.dot(Up) / t) * t, w = center.dot(d); const p = V3().addScaledVector(L, a).addScaledVector(Up, b).addScaledVector(d, w);
    c.position.copy(p).addScaledVector(d, 340); c.up.copy(Up); c.lookAt(p); c.updateMatrixWorld(); c.updateProjectionMatrix();
    this.uVP.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); U.uShadowMat.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(this.uVP.value);
    const xr = r.xr.enabled, prev = r.getRenderTarget(), sm = U.uShadowMap.value; r.xr.enabled = false; U.uShadowMap.value = null; r.setRenderTarget(this.rt); r.clear(true, true, false); r.render(this.shadowScene, c); r.setRenderTarget(prev); r.xr.enabled = xr; U.uShadowMap.value = sm;
  }
}

// Player-controlled worm: buoyant on sand, ballistic off crests.
// Something this big cuts through crests and bridges hollows rather than tracing every dune.
const PLOUGH = (() => { const L = []; let t = 0; for (let d = -75; d <= 105; d += 15) { const w = Math.exp(-(((d - 14) / 48) ** 2)); L.push([d, w]); t += w; } return L.map(([d, w]) => [d, w / t]); })();
export class Mount {
  constructor(sys) { this.b = sys.add(new Body(0, 8.6, 300, 60, 6), 'indigo'); this.sys = sys; this.p = V3(); this.v = 0; this.vy = 0; this.yaw = 0; this.steer = 0; this.air = 0; this.airT = 0; this.sink = 0; this.dive = 0; this.boost = 1; this.boosting = false; this.max = 36; this.turn = .50; this.agile = 1; this.lt = 0; this.jaw = 0; this.landed = 0; this.launched = false; this.surge = 0; }
  place(x, z, yaw) { this.p.set(x, groundH(x, z) + 3, z); this.kick = 0; this.yaw = yaw; this.v = 20; this.vy = 0; this.lt = this.p.y; this.b.reset(x, this.p.y, z, yaw); this.b.on = true; }
  target() { const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw); const k = 1 + clamp((this.v - 36) / 44) * .35; let h = 0; for (const [d, w] of PLOUGH) h += groundH(this.p.x + fx * d * k, this.p.z + fz * d * k) * w; const g = groundH(this.p.x, this.p.z), q = h - g; return g + (q > 0 ? 6.5 * Math.tanh(q / 6.5) : 7.5 * Math.tanh(q / 7.5)) + 4.2 - this.dive * 6.6; }
  leap(power = 1, T = .26) { if (this.air > .2 || this.cave) return false; this.kick = this.kT = T; this.kv = Math.max(this.vy, 0) * .4 + (23 + this.v * .14) * power; this.k0 = this.vy; this.launched = true; this.air = .21; return true; }
  update(dt, c) { // c: steer, dive, boost
    this.steer = damp(this.steer, clamp(c.steer, -1, 1), 4.5, dt); this.dive = damp(this.dive, this.air ? 0 : c.dive, 3.5, dt);
    this.boosting = c.boost && this.boost > .02 && !this.locked; this.boost = clamp(this.boost + dt * (this.boosting ? -.24 / (this.tank || 1) : .085)); this.surge = Math.max(0, this.surge - dt);
    const top = this.max * (this.boosting || this.surge > 0 ? 1.62 : 1) * (1 + this.dive * .16) * (c.slow || 1); this.v = damp(this.v, top, this.boosting ? 1.5 : .8, dt);
    this.yaw -= this.steer * this.turn * this.agile * dt * (this.air ? .55 : 1) * (this.boosting ? .82 : 1);
    if (this.cave) { this.cave(dt); return; }
    const run = this.v * dt / Math.sqrt(1 + Math.min(1, (this.vy / Math.max(this.v, 8)) ** 2)); this.p.x -= Math.sin(this.yaw) * run; this.p.z -= Math.cos(this.yaw) * run;
    const t = this.target(), tv = clamp((t - this.lt) / Math.max(dt, .001), -30, 30); this.lt = t; const sink = this.sink = t - this.p.y; this.landed = 0;
    if (this.kick > 0) { this.kick -= dt; const u = clamp(1 - this.kick / this.kT); this.vy = lerp(this.k0, this.kv, u * u * (3 - 2 * u)); this.air += dt; this.flew = true; } // heave off the sand over a quarter second
    else if (sink > (this.launched ? -1.0 : -4.2) && !(this.launched && this.vy > 0)) { if (this.air > .35) { this.landed = Math.min(1.5, -(this.vy - tv) / 16); this.airT = this.air; } if (this.launched || this.air) { this.launched = false; } this.air = 0; this.flew = false; const a = 34 * sink + (tv - this.vy) * 7.5; this.vy += clamp(a, -30, 60) * dt; }
    else { this.air += dt; this.vy -= (this.launched || this.flew ? 17 : 34) * dt; if (this.launched) this.flew = true; }
    this.p.y += this.vy * dt; const floor = t - 5.6; if (this.p.y < floor) { this.p.y = floor; this.vy = Math.max(this.vy, tv); }
    this.b.move(this.p, this.steer * .24, clamp(1.15 + (sink + .6) * .22)); this.b.jaw = this.jaw;
  }
}
