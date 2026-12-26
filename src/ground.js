// Height field (shared by physics and GPU) and the clipmap terrain mesh.
import * as THREE from 'three'; import { U, mat, OUT, clamp } from './shared.js';
let N = 1024, H = null; const TILE = 1536; export const AZ = 24 * Math.PI / 180;
export async function loadGround(base = 'assets/', get) {
  const g = get || (f => fetch(base + f).then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.arrayBuffer(); }));
  const [h, s, a, j] = await Promise.all([g('height.bin'), g('surface.bin'), g('ao.bin'), g('dunes.json')]);
  const meta = JSON.parse(new TextDecoder().decode(j)), h16 = new Uint16Array(h), ao = new Uint8Array(a); N = meta.n;
  H = new Float32Array(N * N); let d = new Float32Array(N * N * 2);
  for (let i = 0; i < H.length; i++) { H[i] = h16[i] / 65535 * meta.hmax; d[i * 2] = H[i]; d[i * 2 + 1] = ao[i] / 255; }
  const mips = [{ data: d, width: N, height: N }];
  for (let n = N; n > 1; n >>= 1) { const m = n >> 1, e = new Float32Array(m * m * 2); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) for (let c = 0; c < 2; c++) e[(y * m + x) * 2 + c] = (d[(y * 2 * n + x * 2) * 2 + c] + d[(y * 2 * n + x * 2 + 1) * 2 + c] + d[((y * 2 + 1) * n + x * 2) * 2 + c] + d[((y * 2 + 1) * n + x * 2 + 1) * 2 + c]) / 4; mips.push({ data: e, width: m, height: m }); d = e; }
  const t = new THREE.DataTexture(mips[0].data, N, N, THREE.RGFormat, THREE.FloatType); t.mipmaps = mips; t.generateMipmaps = false;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; U.uHMap.value = t;
  const q = new THREE.DataTexture(new Uint8Array(s), N, N, THREE.RGBAFormat, THREE.UnsignedByteType); q.wrapS = q.wrapT = THREE.RepeatWrapping; q.magFilter = THREE.LinearFilter; q.minFilter = THREE.LinearMipmapLinearFilter; q.generateMipmaps = true; q.anisotropy = 4; q.needsUpdate = true; U.uSurf.value = q;
}
export function groundH(x, z) {
  const F = U.uFlat.value, fd = Math.hypot(x - F.x, z - F.y); if (fd < F.z) return F.w; const h = rawH(x, z); if (fd > F.z * 1.6) return h; let k = (fd - F.z) / (F.z * .6); k = k * k * (3 - 2 * k); return F.w + (h - F.w) * k;
}
function rawH(x, z) {
  const u = x / TILE * N - .5, v = z / TILE * N - .5; let i = Math.floor(u), j = Math.floor(v); const fx = u - i, fy = v - j; i &= N - 1; j &= N - 1; const i1 = (i + 1) & (N - 1), j1 = (j + 1) & (N - 1);
  const a = H[j * N + i], b = H[j * N + i1], c = H[j1 * N + i], d = H[j1 * N + i1];
  return (a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy) * U.uTall.value + 8 * Math.sin(x * .0017 + 1) * Math.cos(z * .0013 + .4) + 5 * Math.sin(z * .0031 + x * .0009) + 26 * Math.sin(x * .00231 + z * .00093 + .7) * Math.sin(z * .00197 - x * .0007 + 2.1);
}
export function groundN(x, z, out, e = 1.5) { return out.set(groundH(x - e, z) - groundH(x + e, z), 2 * e, groundH(x, z - e) - groundH(x, z + e)).normalize(); }

// Sand surface shading, reused by the wake banks so both blend perfectly.
export const SAND = /* glsl */`
uniform sampler2D uRipple,uGrain;uniform vec3 uSandA,uSandB;
float gRel=0.;                                                          // how far above (+) or below (-) the dunes around it this point sits
vec3 sand(vec3 wp,vec2 extra,float ao,float churn){
  vec3 V=cameraPosition-wp;float L=length(V);V/=L;
  vec2 uv=wp.xz/TILE;vec4 s=texture2D(uSurf,uv);float fk=1.-flatK(wp.xz);vec2 sl=(s.rg*2.-1.)*fk*uTall+extra;
  vec4 n=texture2D(uNoise,wp.xz*.0067);
  float wind=dot(sl,vec2(.92,.39)),steep=length(sl);                     // ripples only on the windward side
  float slip=smoothstep(.40,.60,steep)*(1.-churn);                       // lee faces standing at the angle of repose
  float rm=smoothstep(.46,.14,steep)*smoothstep(-.32,.02,wind)*(.40+.95*n.r)*(1.-churn);
  float near=1.-smoothstep(25.,170.,L),fine=1.-smoothstep(5.,48.,L),mid=1.-smoothstep(220.,900.,L);
  vec4 r1=texture2D(uRipple,wp.xz*.16+n.rg*.55),r2=texture2D(uRipple,wp.xz*.031+n.rg*.06),r3=texture2D(uRipple,wp.xz*.0068+n.gr*.10);
  vec4 g=texture2D(uGrain,wp.xz*.83);
  vec2 cw=vec2(-.39,.92);float across=dot(wp.xz,cw),along=dot(wp.xz,vec2(.92,.39));vec4 sk=vec4(.5);if(slip>.01){float lo=max(log2(L*.0045),0.);sk=mix(textureLod(uNoise,vec2(across*.043,along*.0060),lo),textureLod(uNoise,vec2(across*.171+n.r*.4,along*.0190+n.g*.3),lo+1.6),.52);} // sand sliding down the lee in tongues
  vec2 d=(r1.rg-.5)*1.05*rm*near+(r2.rg-.5)*.46*(.22+rm)*mid+(r3.rg-.5)*.44*(1.-.75*slip)*(1.-churn);
  d+=(g.rg-.5)*(.34+.85*churn)*fine+cw*(sk.r-.5)*.26*slip;
  vec3 N=normalize(vec3(-sl.x-d.x,1.,-sl.y-d.y));
  float hz=mix(s.a,s.b,uEast)*.7854*uTall*fk;
  float sh=smoothstep(-.02,.042,uSunEl-hz)*shadowAt(wp);
  vec3 alb=mix(uSandA,uSandB,clamp(n.g*1.05+sl.x*.30-.26+(1.-r3.b)*.22,0.,1.));
  float low=smoothstep(.10,-.70,gRel+(n.r-.5)*.7),high=smoothstep(.20,.85,gRel+(n.b-.5)*.3);
  alb=mix(alb,uSandB*vec3(.46,.44,.46),low*.72);alb=mix(alb,uSandA*1.14,high*.55*(1.-slip));   // coarse dark lag in the hollows, pale blown sand on the crests
  alb*=mix(1.,.50+.68*r1.b,min(rm,1.)*near)*mix(1.,.74+.36*r2.b,min(rm,1.)*mid);                // heavy minerals settle between the ripples
  alb*=mix(1.,.62+.76*g.b,fine)*(1.-slip*(.03+.16*smoothstep(.36,.66,sk.g)));alb*=1.-.22*churn;
  float nl=max(dot(N,uSunDir),0.);
  vec3 amb=mix(uBounce,uAmb,N.y*.5+.5)*ao*(.35+.65*ao)*(.70+.30*r2.b)*(1.+.75*(1.-sh)*slip);
  float fr=1.-max(dot(N,V),0.);float back=max(dot(-V,uSunDir),0.);
  vec3 c=alb*(amb+uSunCol*sh*(nl+fr*fr*fr*back*.38)+uFlash*vec3(.9,1.,1.4)*N.y);
  // quartz glitter: individual grains catching the sun
  if(near>.01){float gl=g.a*textureLod(uGrain,wp.zx*.37-V.zy*.3,max(log2(L*.165),0.)).a;c+=uSunCol*sh*smoothstep(.90,.985,gl)*(.25+1.9*back*back)*near*.9;}
  // spindrift snaking over the crests
  if(L<700.){vec2 w=wp.xz*vec2(.011,.034);float st=textureLod(uNoise,w+vec2(-uTime*.11,uTime*.012),max(log2(L*.009),0.)).r*textureLod(uNoise,w*2.3+vec2(-uTime*.31,0.),max(log2(L*.02),0.)).g;
  float drift=smoothstep(.30-.14*uStorm,.62,st)*(.16+.22*high+.75*uStorm)*(1.-smoothstep(140.,700.,L));
  c=mix(c,(uSkyHor*mix(.07,.36,sh)+uSandA*(uSunCol*.42*sh+uAmb*.8))*.9,drift*.7);}
  return c;
}`;
export class Terrain {
  constructor(scene, n = 64) { // squares across each ring: 64 in a headset, 128 on a PC
    const half = n / 2, levels = n > 64 ? 9 : 10, quads = [[], [], [], []], pos = [], map = new Map();
    const vid = (x, z, l) => { const k = l * 1e6 + (x + half) * 1000 + z + half; let i = map.get(k); if (i === undefined) { i = pos.length / 3; pos.push(x, l, z); map.set(k, i); } return i; };
    for (let l = 0; l < levels; l++) for (let z = -half; z < half; z++) for (let x = -half; x < half; x++) {
      if (l > 0 && x >= -half / 2 + 1 && x < half / 2 && z >= -half / 2 + 1 && z < half / 2) continue;
      const q = quads[(x + .5 > 0 ? 1 : 0) + (z + .5 > 0 ? 2 : 0)], a = vid(x, z, l), b = vid(x + 1, z, l), c = vid(x, z + 1, l), d = vid(x + 1, z + 1, l);
      q.push(a, c, b, b, c, d);
    }
    const attr = new THREE.Float32BufferAttribute(pos, 3);
    this.uC = { value: new THREE.Vector2() };
    this.mat = mat({ light: true, uniforms: { uCenter: this.uC, uRipple: U.uRipple, uSandA: U.uSandA, uSandB: U.uSandB },
      vs: /* glsl */`uniform vec2 uCenter;varying vec3 vW;varying float vAO,vRel;
      void main(){float s=.75*exp2(position.y);vec2 g=position.xz;vec2 snap=floor(uCenter/(2.*s))*2.*s;vec2 p=snap+g*s;
        vec2 dd=abs(p-uCenter)/(${half}.*s);float m=clamp((max(dd.x,dd.y)-.62)/.23,0.,1.);
        p-=mod(abs(g),2.)*s*m;
        vec2 t=textureLod(uHMap,p/TILE,max(position.y-1.+m,0.)).rg;
        float fk=flatK(p);vW=vec3(p.x,mix(t.r*uTall+macroH(p),uFlat.w,fk),p.y);vAO=mix(t.g,.95,fk);vRel=(t.r-textureLod(uHMap,p/TILE,6.).r)*(1.-fk)*uTall*.085;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
      fs: /* glsl */`varying vec3 vW;varying float vAO,vRel;${SAND}
      void main(){gRel=vRel;gl_FragColor=vec4(applyFog(sand(vW,vec2(0.),vAO,0.),vW),1.);${OUT}}` });
    this.group = new THREE.Group(); scene.add(this.group);
    this.parts = quads.map((idx, i) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', attr); g.setIndex(idx); const m = new THREE.Mesh(g, this.mat); m.frustumCulled = false; m.renderOrder = 5; m.userData.a = [(i & 1) ? 1 : -1, (i & 2) ? 1 : -1]; this.group.add(m); return m; });
  }
  update(p, fwd, w = 1.45) { this.uC.value.set(p.x, p.z); const l = Math.hypot(fwd.x, fwd.z) || 1, dn = clamp(-fwd.y), az = Math.atan2(w, Math.sqrt(1 - dn * dn) - 1.45 * dn), lim = Math.min(-.32, Math.cos(Math.min(Math.PI, az + .905))); // looking down, the corners of a headset's view reach round behind you
    for (const m of this.parts) { const [x, z] = m.userData.a; m.visible = l < .5 || dn > .5 || (fwd.x * x + fwd.z * z) / l / 1.4142 > lim; } }
}
