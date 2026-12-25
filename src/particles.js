// Stateless GPU particles: each one is written once at birth, then animated entirely in the vertex shader.
import * as THREE from 'three'; import { U, mat, OUT, rand } from './shared.js';
export class Particles {
  constructor(scene, puff, cap = 3600) {
    this.cap = cap; this.i = 0; this.lo = 1e9; this.hi = -1; this.scale = 1;
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.at = ['aP', 'aV', 'aC', 'aM'].map(n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; });
    for (let i = 0; i < cap; i++) this.at[0].array[i * 4 + 3] = -99; g.instanceCount = cap;
    this.m = new THREE.Mesh(g, mat({ transparent: true, blend: 'pre', uniforms: { uPuff: { value: puff } },
      vs: /* glsl */`attribute vec4 aP,aV,aC,aM;varying vec2 vU;varying vec4 vC;varying vec2 vK;varying vec3 vW;varying float vL;
      void main(){float age=uTime-aP.w,k=age/aV.w;vU=position.xy;if(k<0.||k>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
        float dr=aM.z,e=(1.-exp(-dr*age))/max(dr,.01);vec3 w=aP.xyz+aV.xyz*e+vec3(-uStorm*14.,0.,0.)*age*age*.2;w.y-=aM.y*age*age*.5;
        float sz=aC.w*(1.+aM.x*sqrt(k));float add=aM.w;
        float gh=uCave>.5?-1e5:groundH(w.xz);if(add<.5)w.y=max(w.y,gh+sz*.25);
        vec3 toC=cameraPosition-w;float d=length(toC);
        float fade=add>.5?1.-k*k:min(k*9.,1.)*pow(1.-k,1.35);fade*=smoothstep(.6+sz*.35,2.+sz*1.3,d);
        float r=(add>.5?0.:1.)*(aP.w*37.+aP.x+age*.35*sign(aV.x));vec2 q=mat2(cos(r),-sin(r),sin(r),cos(r))*position.xy;
        vec3 vp=(viewMatrix*vec4(w,1.)).xyz;vec3 vel=mat3(viewMatrix)*(aV.xyz*exp(-dr*age)-vec3(0.,aM.y*age,0.));
        if(add>1.5){vec2 a=normalize(vel.xy+1e-4);vec2 b=vec2(-a.y,a.x);q=position.x*a*min(1.+length(vel)*.05,5.)+position.y*b*.55;}
        vp.xy+=q*sz;vec3 off=(vec4(q,0.,0.)*viewMatrix).xyz;vW=w+off*sz;vL=.62+.38*dot(normalize(off+toC/d*.6),uSunDir);
        vK=vec2(add,(vW.y-gh)/(sz*.8+.2));vC=vec4(aC.rgb,fade);gl_Position=projectionMatrix*vec4(vp,1.);}`,
      fs: /* glsl */`uniform sampler2D uPuff;varying vec2 vU;varying vec4 vC;varying vec2 vK;varying vec3 vW;varying float vL;
      void main(){vec3 t=texture2D(uPuff,vU*.5+.5).rgb;
        if(vK.x>.5){float a=t.b*vC.a;gl_FragColor=vec4(finish(vC.rgb*a),0.);
          #include <colorspace_fragment>
          return;}
        float a=t.r*vC.a*clamp(vK.y,0.,1.)*.72;if(a<.004)discard;
        vec3 V=normalize(vW-cameraPosition);float back=max(dot(V,uSunDir),0.);
        vec3 c=vC.rgb*(uAmb*1.05+uBounce*.4+uSunCol*(.34*vL*t.g+.42*back*back*back*(1.-t.r*.5))+uFlash);
        c=applyFog(c,vW);gl_FragColor=vec4(c,a);${OUT}
        gl_FragColor.rgb*=a;}` }));
    this.m.frustumCulled = false; this.m.renderOrder = 30; scene.add(this.m);
  }
  // o: size, life, grow, grav, drag, add(0 dust,1 glow,2 streak), r,g,b
  emit(x, y, z, vx, vy, vz, o) {
    const i = this.i; this.i = (i + 1) % this.cap; const j = i * 4, [p, v, c, m] = this.at; p.array[j] = x; p.array[j + 1] = y; p.array[j + 2] = z; p.array[j + 3] = U.uTime.value;
    v.array[j] = vx; v.array[j + 1] = vy; v.array[j + 2] = vz; v.array[j + 3] = o.life; c.array[j] = o.r; c.array[j + 1] = o.g; c.array[j + 2] = o.b; c.array[j + 3] = o.size; m.array[j] = o.grow ?? 1; m.array[j + 1] = o.grav ?? 0; m.array[j + 2] = o.drag ?? 1; m.array[j + 3] = o.add ?? 0;
    if (i < this.lo) this.lo = i; if (i > this.hi) this.hi = i;
  }
  sand(x, y, z, vx, vy, vz, size, life, grow = 1.8) { if (Math.random() > this.scale) return; const s = rand(.78, 1.12), S = U.uSandA.value; this.emit(x, y, z, vx, vy, vz, { size, life, grow, grav: 5.5, drag: .8, r: S.r * s, g: S.g * s, b: S.b * s }); }
  burst(p, n, speed, col, o = {}) { n = Math.ceil(n * (.4 + .6 * this.scale)); for (let i = 0; i < n; i++) { const a = rand(6.283), u = rand(-1, 1), q = Math.sqrt(1 - u * u), s = speed * rand(.3, 1); this.emit(p.x, p.y, p.z, Math.cos(a) * q * s + (o.vx || 0), u * s + (o.up || 0), Math.sin(a) * q * s + (o.vz || 0), { size: rand(.5, 1) * (o.size || .3), life: rand(.5, 1) * (o.life || 1), grow: o.grow ?? 0, grav: o.grav ?? 6, drag: o.drag ?? 1.2, add: o.add ?? 2, r: col[0], g: col[1], b: col[2] }); } }
  plume(x, y, z, n, r, up, size, life) { n = Math.ceil(n * (.35 + .65 * this.scale)); for (let i = 0; i < n; i++) { const a = rand(6.283), q = Math.sqrt(Math.random()); this.sand(x + Math.cos(a) * r * q, y, z + Math.sin(a) * r * q, Math.cos(a) * r * rand(.3, 1.3), up * rand(.35, 1.1), Math.sin(a) * r * rand(.3, 1.3), size * rand(.5, 1.1), life * rand(.6, 1.1)); } }
  flush() { if (this.hi < 0) return; for (const a of this.at) { a.clearUpdateRanges(); a.addUpdateRange(this.lo * 4, (this.hi - this.lo + 1) * 4); a.needsUpdate = true; } this.lo = 1e9; this.hi = -1; }
}
