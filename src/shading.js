// Draws the scene, then darkens corners and contact points (screen-space ambient occlusion from the depth buffer).
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const vertexShader = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }';

export class SoftShading {
  constructor(renderer) {
    this.r = renderer;
    this.sizes = new Map(); this.k = 1; this.w = this.h = 1; Object.assign(this, this.make());
    this.aoQuad = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: { tDepth: { value: this.color.depthTexture }, P: { value: new THREE.Matrix4() }, PI: { value: new THREE.Matrix4() }, res: { value: new THREE.Vector2() } }, vertexShader, depthTest: false, depthWrite: false,
      fragmentShader: `
        varying vec2 vUv; uniform sampler2D tDepth; uniform mat4 P, PI; uniform vec2 res;
        vec3 pos(vec2 uv){ vec4 q=PI*vec4(vec3(uv,textureLod(tDepth,uv,0.0).x)*2.0-1.0,1.0); return q.xyz/q.w; }
        void main(){
          if(texture2D(tDepth,vUv).x>=0.99999){ gl_FragColor=vec4(1.0); return; }
          vec3 p=pos(vUv); vec2 t=1.0/res;
          vec3 l=p-pos(vUv-vec2(t.x,0.0)), r=pos(vUv+vec2(t.x,0.0))-p, d=p-pos(vUv-vec2(0.0,t.y)), u=pos(vUv+vec2(0.0,t.y))-p;
          vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r, abs(d.z)<abs(u.z)?d:u));
          const float R=0.75; bool flat_=PI[2][3]==0.0; float D=flat_?2.9*PI[1][1]:-p.z;   // a parallel camera has no distance: use the one that gives the same scale
          float px=min(0.5*res.y*P[1][1]*R/(flat_?1.0:max(D,0.1)), res.y*0.16);
          if(px<2.0){ gl_FragColor=vec4(1.0); return; }
          vec2 c=mod(gl_FragCoord.xy,4.0); float a0=(c.x+c.y*4.0)*0.3927, s=0.0;
          for(int i=0;i<10;i++){ float f=(float(i)+0.5)/10.0, a=a0+float(i)*2.3999; vec3 v=pos(vUv+vec2(cos(a),sin(a))*f*px*t)-p; float vv=dot(v,v), w=max(0.0,1.0-vv/(R*R)); s+=w*w*max(0.0,dot(v,n)-0.012-D*0.0006)/(vv+0.01)*0.36; }
          gl_FragColor=vec4(vec3(clamp(1.0-s*0.4,0.25,1.0)),1.0);
        }` }));
    this.outQuad = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: { tColor: { value: this.color.texture }, tAo: { value: this.ao.texture }, tDepth: { value: this.color.depthTexture }, PI: this.aoQuad.material.uniforms.PI, res: this.aoQuad.material.uniforms.res }, vertexShader, depthTest: false, depthWrite: false,
      fragmentShader: `
        varying vec2 vUv; uniform sampler2D tColor, tAo, tDepth; uniform mat4 PI; uniform vec2 res;
        float z(vec2 uv){ vec4 q=PI*vec4(vec3(uv,textureLod(tDepth,uv,0.0).x)*2.0-1.0,1.0); return q.z/q.w; }
        void main(){
          float z0=z(vUv), D=PI[2][3]==0.0?2.9*PI[1][1]:-z0, s=0.0, w=0.0;
          for(int x=0;x<4;x++) for(int y=0;y<4;y++){ vec2 uv=vUv+(vec2(float(x),float(y))-1.5)/res; float k=max(0.02,1.0-abs(z(uv)-z0)*2.2/(1.0+D*0.12)); s+=textureLod(tAo,uv,0.0).r*k; w+=k; }
          gl_FragColor=vec4(texture2D(tColor,vUv).rgb*(s/w),1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` }));
  }
  make() { return { color: new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 2, depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) }), ao: new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }) }; }
  setSize(w, h) { const p = this.r.getPixelRatio(); w = Math.floor(w * p); h = Math.floor(h * p); if (w === this.w && h === this.h) return; this.w = w; this.h = h; for (const s of this.sizes.values()) { s.color.dispose(); s.ao.dispose(); } this.sizes.clear(); this.use(this.k); }
  use(k) {                                     // k: share of the full resolution. Each size is kept, so changing between them costs nothing
    let s = this.sizes.get(k); this.k = k;
    if (!s) { const w = Math.max(1, Math.round(this.w * k)), h = Math.max(1, Math.round(this.h * k)); s = this.make(); s.color.setSize(w, h); s.ao.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); this.sizes.set(k, s); }
    this.color = s.color; this.ao = s.ao; const a = this.aoQuad.material.uniforms, o = this.outQuad.material.uniforms; a.tDepth.value = o.tDepth.value = s.color.depthTexture; o.tColor.value = s.color.texture; o.tAo.value = s.ao.texture; a.res.value.set(s.ao.width, s.ao.height);
  }
  render(scene, cam) {
    const { r } = this, u = this.aoQuad.material.uniforms; r.setRenderTarget(this.color); r.render(scene, cam);
    u.P.value.copy(cam.projectionMatrix); u.PI.value.copy(cam.projectionMatrixInverse); const planes = r.clippingPlanes; r.clippingPlanes = [];
    r.setRenderTarget(this.ao); this.aoQuad.render(r); r.setRenderTarget(null); this.outQuad.render(r); r.clippingPlanes = planes;
  }
}
