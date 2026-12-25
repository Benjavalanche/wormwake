// Sky, sun, ringed planet, stars, aurora and the time-of-day palette.
import * as THREE from 'three'; import { U, mat, OUT, clamp, lerp, smooth, rng, V3 } from './shared.js'; import { AZ } from './ground.js';
const C = (r, g, b) => new THREE.Color(r, g, b);
const P = (t, zen, hor, glow, sun, amb, bounce, fog, exp) => ({ t, zen, hor, glow, sun, amb, bounce, fog, exp });
const KEYS = [ // smoke, umber and sand: a dusty sun over deep shade
  P(.00, C(.115, .105, .115), C(.62, .36, .21), C(1.4, .66, .28), C(3.5, 1.85, .95), C(.165, .145, .155), C(.150, .092, .058), .00074, 1.05),
  P(.14, C(.125, .140, .160), C(.58, .445, .310), C(1.0, .70, .42), C(4.5, 3.25, 2.10), C(.205, .210, .220), C(.215, .145, .092), .00056, .72),
  P(.30, C(.125, .160, .195), C(.560, .470, .355), C(.70, .58, .42), C(5.3, 4.25, 3.10), C(.225, .250, .265), C(.255, .175, .110), .00046, .58),
  P(.48, C(.105, .100, .110), C(.600, .385, .225), C(1.5, .78, .32), C(4.7, 2.75, 1.45), C(.165, .155, .170), C(.205, .125, .075), .00060, .86),
  P(.585, C(.055, .042, .046), C(.520, .205, .090), C(2.1, .68, .20), C(4.2, 1.60, .62), C(.135, .100, .110), C(.145, .072, .044), .00072, 1.05),
  P(.66, C(.012, .012, .017), C(.098, .054, .040), C(.26, .115, .070), C(.34, .30, .28), C(.050, .047, .055), C(.032, .024, .022), .00060, 1.35),
  P(.80, C(.0045, .0070, .0140), C(.024, .028, .036), C(.05, .055, .065), C(.36, .345, .345), C(.034, .036, .046), C(.017, .016, .020), .00050, 1.6),
  P(.93, C(.014, .015, .024), C(.125, .078, .062), C(.32, .165, .10), C(.33, .30, .29), C(.054, .050, .060), C(.036, .028, .025), .00060, 1.35),
];
export class Sky {
  constructor(scene) {
    this.t = .47; this.speed = 1 / 560; this.storm = 0; this.cave = null;
    this.g = new THREE.Group(); scene.add(this.g);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI * .56), mat({ side: THREE.BackSide, depthWrite: false,
      vs: /* glsl */`varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position*3000.,1.);gl_Position=p.xyww;}`,
      fs: /* glsl */`varying vec3 vD;void main(){vec3 d=normalize(vD);vec3 c=skyBase(d);float mu=max(dot(d,uSunDir),0.);
        vec2 q=d.xz/(max(d.y,0.)+.16);
        float a=texture2D(uNoise,q*vec2(.045,.13)+vec2(uTime*.0007,0.)).r,b=texture2D(uNoise,q*vec2(.16,.34)+a*.25-vec2(uTime*.0016,0.)).g;
        float cl=smoothstep(.40,.95,a*.72+b*.52)*smoothstep(.02,.20,d.y)*(1.-uStorm);
        vec3 cc=uSkyHor*(.42+.30*b)+uSunCol*(.035+.34*mu*mu*mu)+uGlow*.06;c=mix(c,cc,cl*.72);float veil=texture2D(uNoise,vec2(q.x*.02+uTime*.0011,d.y*1.9)).b;c*=1.-.20*veil*smoothstep(.34,.03,d.y)*(1.-uNight);
        c+=uSunCol*(smoothstep(.99915,.99945,mu)*7.+pow(mu,900.)*1.6)*(1.-uNight)*(1.-uStorm*.9);
        c+=(texture2D(uNoise,gl_FragCoord.xy/256.).a-.5)*.006;
        gl_FragColor=vec4(c,1.);${OUT}}` }));
    dome.frustumCulled = false; dome.renderOrder = 10; this.g.add(dome);
    // Ringed giant: one quad, sphere and ring resolved analytically.
    this.planetDir = V3(-Math.cos(AZ + .5), .62, -Math.sin(AZ + .5)).normalize();
    this.planet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat({ transparent: true, blend: 'pre', uniforms: { uL: { value: V3() } },
      vs: `varying vec2 vP;void main(){vP=position.xy;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*(modelMatrix*vec4(position,1.)).xyz,1.);gl_Position=p.xyww;}`,
      fs: /* glsl */`varying vec2 vP;uniform vec3 uL;void main(){vec2 p=vP*2.6;float r2=dot(p,p);vec4 o=vec4(0.);
        float t=.42;mat2 R=mat2(cos(t),-sin(t),sin(t),cos(t));vec2 q=R*p;vec2 e=vec2(q.x,q.y/.23);float rr=length(e);
        vec3 lit=vec3(.95,.80,.72);float night=uNight;
        if(r2<1.){vec3 n=vec3(p,sqrt(1.-r2));vec2 b=R*n.xy;float bands=texture2D(uNoise,vec2(b.x*.10+.3,b.y*.85)).r;float sw=texture2D(uNoise,vec2(b.x*.3,b.y*1.4)+bands*.18).g;
          vec3 a=mix(vec3(.20,.165,.14),vec3(.70,.50,.33),smoothstep(.25,.8,bands));a=mix(a,vec3(.80,.68,.52),sw*.35);
          float l=smoothstep(-.12,.75,dot(n,uL));float rs=1.-.55*smoothstep(.10,.0,abs(b.y+.12-b.x*b.x*.1)-.02);
          float al=smoothstep(1.,.985,r2);o=vec4(a*(l*1.15*rs+.012)+vec3(.50,.36,.24)*pow(1.-n.z,3.)*l*.8,1.)*al;}
        float ring=smoothstep(1.28,1.34,rr)*smoothstep(2.35,2.2,rr);if(ring>0.){float g=texture2D(uNoise,vec2(rr*.62,.37)).r*texture2D(uNoise,vec2(rr*1.9,.71)).g*2.;ring*=clamp(g*1.5,.05,1.)*(1.-.9*smoothstep(.02,.0,abs(rr-1.86)-.03));
          bool front=q.y<0.;float a=ring*.82*((r2<1.&&!front)?0.:1.);vec2 lx=normalize(uL.xy+1e-4);float sh=1.-.8*smoothstep(-.2,-.9,dot(p,lx))*smoothstep(1.05,.80,abs(dot(p,vec2(-lx.y,lx.x))));vec3 rc=vec3(.78,.61,.43)*.58*sh;o=mix(o,vec4(rc,1.),a);}
        float day=1.-night;vec3 v=normalize(vec3(0.,1.,0.));o.rgb=o.rgb*mix(.85,1.0,night);
        // daylight haze eats the dark side, so the planet sits behind the air
        o.a*=mix(clamp(dot(o.rgb,vec3(.5))*1.25,0.,1.),1.,night);o.rgb*=mix(.8,1.,night);o*=1.-uStorm;
        gl_FragColor=vec4(finish(o.rgb),o.a);
        #include <colorspace_fragment>
        gl_FragColor.rgb*=1.;}` }));
    this.planet.frustumCulled = false; this.planet.renderOrder = 11; this.g.add(this.planet);
    const r = rng(5), n = 1700, sp = new Float32Array(n * 3), sa = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const band = r() < .55; let y = r() * 1.05 - .02, a = r() * 6.283; if (band) { const s = (r() + r() + r() - 1.5) * .34, u = r() * 6.283; const v = V3(Math.cos(u), Math.sin(u), s).normalize().applyAxisAngle(V3(1, .2, 0).normalize(), .75); if (v.y < 0) v.multiplyScalar(-1); sp.set([v.x, v.y, v.z], i * 3); } else { const q = Math.sqrt(Math.max(0, 1 - y * y)); sp.set([Math.cos(a) * q, y, Math.sin(a) * q], i * 3); } sa.set([Math.pow(r(), 5) * 1.8 + .45, r() * 6.28, r()], i * 3); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('aS', new THREE.BufferAttribute(sa, 3));
    this.stars = new THREE.Points(sg, mat({ transparent: true, blend: 'add', vs: `attribute vec3 aS;varying vec3 vC;void main(){vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position*3000.,1.);gl_Position=p.xyww;float tw=.75+.25*sin(uTime*(1.5+aS.z*3.)+aS.y);vC=mix(vec3(.80,.86,.95),vec3(1.,.80,.58),aS.z)*aS.x*tw*smoothstep(0.,.16,position.y);gl_PointSize=2.2+aS.x*2.2;}`,
      fs: `varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*smoothstep(1.,.1,r)*uNight*(1.-uStorm),1.);}` }));
    this.stars.frustumCulled = false; this.stars.renderOrder = 10.5; this.g.add(this.stars);
    const ag = new THREE.PlaneGeometry(1, 1, 90, 1);
    this.aurora = new THREE.Mesh(ag, mat({ transparent: true, blend: 'add', side: THREE.DoubleSide, vs: `varying vec2 vU;void main(){vU=uv;float a=uv.x*4.2+2.4;float w=sin(uv.x*17.+uTime*.10)*.16+sin(uv.x*41.-uTime*.16)*.05;float R=1.7+w*2.4;vec3 p=vec3(cos(a)*R,.42+uv.y*(.75+.3*sin(uv.x*9.+uTime*.07)),sin(a)*R);vec4 q=projectionMatrix*vec4(mat3(viewMatrix)*p*1500.,1.);gl_Position=q.xyww;}`,
      fs: `varying vec2 vU;void main(){float r=texture2D(uNoise,vec2(vU.x*5.+uTime*.006,vU.y*.05+uTime*.004)).r*texture2D(uNoise,vec2(vU.x*17.-uTime*.012,.3)).g*2.;float y=vU.y;float a=smoothstep(0.,.10,y)*pow(1.-y,2.2)*smoothstep(0.,.12,vU.x)*smoothstep(1.,.88,vU.x);vec3 c=mix(vec3(.34,.165,.055),vec3(.115,.080,.095),smoothstep(.1,.75,y));gl_FragColor=vec4(c*a*r*r*.95*uNight*(1.-uStorm),1.);}` }));
    this.aurora.frustumCulled = false; this.aurora.renderOrder = 10.6; this.g.add(this.aurora);
    this.tmp = { zen: C(0, 0, 0), hor: C(0, 0, 0), glow: C(0, 0, 0), sun: C(0, 0, 0), amb: C(0, 0, 0), bounce: C(0, 0, 0) };
  }
  update(dt, cam) {
    if (!this.cave) this.t = (this.t + dt * this.speed) % 1;
    const t = this.t; let i = KEYS.length - 1; while (i > 0 && KEYS[i].t > t) i--; const a = KEYS[i], b = KEYS[(i + 1) % KEYS.length], k = smooth(0, 1, (t - a.t) / (((b.t - a.t) + 1) % 1 || 1));
    const T = this.tmp; for (const q in T) T[q].lerpColors(a[q], b[q], k);
    let fog = lerp(a.fog, b.fog, k) * .62, exp = lerp(a.exp, b.exp, k) * .60;
    const day = .635, el = Math.sin(Math.PI * clamp(t / day)) * .98, isDay = t < day; let side = 1, e;
    // Light always travels along the baked azimuth so dune shadows stay exact.
    if (isDay) { side = t < day / 2 ? 1 : -1; e = Math.max(el, .035); } else { side = 1; e = .68; }
    if (isDay && Math.abs(t - day / 2) < .012) T.sun.multiplyScalar(1);
    const edge = smooth(0, .02, Math.abs(t - day)) * smooth(0, .02, Math.min(t, 1 - t)); T.sun.multiplyScalar(edge);
    U.uSunEl.value = e; U.uEast.value = side > 0 ? 0 : 1; // east horizon lives in b, west in a
    U.uEast.value = side > 0 ? 1 : 0;
    U.uSunDir.value.set(Math.cos(e) * Math.cos(AZ) * side, Math.sin(e), Math.cos(e) * Math.sin(AZ) * side);
    U.uNight.value = this.cave ? 0 : smooth(.60, .70, t) * (1 - smooth(.92, .99, t));
    const s = this.storm; if (s > 0) { const l = (T.hor.r + T.hor.g + T.hor.b) / 3 * .30 + .012; const dust = C(l * 1.45, l * .70, l * .36); T.zen.lerp(dust.clone().multiplyScalar(.34), s); T.amb.lerp(C(l * .9, l * .62, l * .52), s * .7); T.bounce.lerp(C(l * .5, l * .25, l * .16), s * .7); T.hor.lerp(dust, s); T.glow.multiplyScalar(1 - s * .75); T.sun.multiplyScalar(1 - s * .8); fog = lerp(fog, .0078, s * s); }
    if (this.cave) { const c = this.cave; T.zen.copy(c.zen); T.hor.copy(c.hor); T.glow.setRGB(0, 0, 0); T.sun.copy(c.sun); T.amb.copy(c.amb); T.bounce.copy(c.bounce); fog = c.fog; exp = .95; U.uSunDir.value.set(.2, .95, .25).normalize(); U.uSunEl.value = 1.4; }
    this.g.visible = !this.cave;
    U.uStorm.value = this.cave ? 0 : s; U.uFog.value = fog; U.uExposure.value = exp; U.uSkyZen.value.copy(T.zen); U.uSkyHor.value.copy(T.hor); U.uGlow.value.copy(T.glow); U.uSunCol.value.copy(T.sun); U.uAmb.value.copy(T.amb); U.uBounce.value.copy(T.bounce);
    this.stars.visible = this.aurora.visible = U.uNight.value > .01;
    this.planet.position.copy(this.planetDir).multiplyScalar(2000); this.planet.lookAt(0, 0, 0); this.planet.scale.setScalar(1350); this.planet.updateMatrixWorld();
    const L = this.planet.material.uniforms.uL.value.copy(isDay ? U.uSunDir.value : V3(Math.cos(AZ) * .9, .25, Math.sin(AZ) * .1).normalize()); L.applyQuaternion(this.planet.quaternion.clone().invert()); if (L.z < .15) { L.z = .15; L.normalize(); }
  }
}
