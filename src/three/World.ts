import * as THREE from "three";
import { GPUComputationRenderer } from "three/examples/jsm/misc/GPUComputationRenderer.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

/**
 * One journey, told by the camera. `progress` runs 0..1 with the scroll:
 *   0 .. SPLIT   he tumbles down a dark tunnel of steel and glass
 *   SPLIT .. 1   a swarm of small balls, close up; the camera pulls back and a night valley
 *                appears, with him standing in it; the swarm settles into a padlock of light
 */
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const ease = (a: number, b: number, n: number) => {
  const t = clamp((n - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const SPLIT = 0.36;

const NOISE = /* glsl */ `
  float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
  float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
  float ridge(vec2 p,int o){ float a=.5,s=0.,w=1.; for(int i=0;i<8;i++){ if(i>=o) break; float n=1.-abs(vn(p)*2.-1.); n*=n; s+=n*a*w; w=clamp(n*1.5,0.,1.); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.48; } return s; }
  float flatness(vec2 p){ float bend=sin(p.y*.045)*4.; float side=smoothstep(8.5,34.,abs(p.x+bend)+(vn(p*.09)-.5)*9.); float back=smoothstep(-26.,-80.,p.y); return max(side,back*.75); }
  float land(vec2 p,int o){
    float m=flatness(p); vec2 q=p+vec2(vn(p*.05)*14.,vn(p*.05+9.)*14.);
    float r=ridge(q*.026+3.1,o);
    // long streaks running down the slopes, like layered rock
    float st=0.; if(o>6){ vec2 s=mat2(.86,.5,-.5,.86)*q; st=(vn(s*vec2(2.6,.34))*.55+vn(s*vec2(6.5,.7))*.28+vn(s*vec2(15.,1.8))*.12); }
    return r*r*30.*m+m*5.+st*m*(.55+r*.9)+(vn(p*.3)*.4+vn(p*.9)*.1)*(1.-m); }
`;

const CURL = /* glsl */ `
  vec3 hash3(vec3 p){ p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))); return fract(sin(p)*43758.5453)*2.-1.; }
  float gn(vec3 p){ vec3 i=floor(p),f=fract(p),u=f*f*(3.-2.*f); 
    return mix(mix(mix(dot(hash3(i),f),dot(hash3(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),mix(dot(hash3(i+vec3(0,1,0)),f-vec3(0,1,0)),dot(hash3(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),
      mix(mix(dot(hash3(i+vec3(0,0,1)),f-vec3(0,0,1)),dot(hash3(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),mix(dot(hash3(i+vec3(0,1,1)),f-vec3(0,1,1)),dot(hash3(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z); }
  vec3 pot(vec3 p){ return vec3(gn(p),gn(p+31.4),gn(p-17.7)); }
  vec3 curl(vec3 p){ const float e=.12; vec3 x=pot(p+vec3(e,0,0))-pot(p-vec3(e,0,0)),y=pot(p+vec3(0,e,0))-pot(p-vec3(0,e,0)),z=pot(p+vec3(0,0,e))-pot(p-vec3(0,0,e));
    return vec3(y.z-z.y,z.x-x.z,x.y-y.x)/(2.*e); }
`;

/** Where each ball sits when the swarm becomes a padlock. */
function padlock(v: THREE.Vector3) {
  if (Math.random() < 0.3) {
    const b = Math.random() * Math.PI * 2;
    const ring = 1.65 + Math.cos(b) * 0.38;
    if (Math.random() < 0.35)
      return v.set(
        (Math.random() < 0.5 ? -1 : 1) * ring,
        0.7 + Math.random() * 1.3,
        Math.sin(b) * 0.38,
      );
    const a = Math.random() * Math.PI;
    return v.set(Math.cos(a) * ring, 2 + Math.sin(a) * ring, Math.sin(b) * 0.38);
  }
  for (let t = 0; t < 40; t++) {
    const f = Math.random();
    v.set(
      (Math.random() - 0.5) * 5,
      (Math.random() - 0.5) * 3.9 - 1.25,
      (Math.random() - 0.5) * 1.7,
    );
    if (f < 0.74) v.z = Math.random() < 0.72 ? 0.85 : -0.85;
    else if (f < 0.87) v.x = Math.sign(v.x) * 2.5;
    else v.y = (v.y > -1.25 ? 1.95 : -1.95) - 1.25;
    const corner = Math.hypot(
      Math.max(Math.abs(v.x) - 2, 0),
      Math.max(Math.abs(v.y + 1.25) - 1.45, 0),
    );
    const hole =
      Math.hypot(v.x, v.y + 0.85) < 0.55 ||
      (Math.abs(v.x) < 0.22 + (-0.85 - v.y) * 0.13 && v.y < -0.85 && v.y > -2.3);
    if (corner < 0.5 && !(hole && v.z > 0)) break;
  }
  return v;
}

export async function createWorld(
  canvas: HTMLCanvasElement,
  frame: (i: number) => HTMLImageElement | undefined,
  still: boolean,
) {
  const phone = innerWidth < 760;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: "high-performance",
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setClearColor(0x000000);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 400);
  const time = { value: 0 };
  const tex = await new THREE.TextureLoader().loadAsync("/me/figure.webp");
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.premultiplyAlpha = false;
  const bumps = await new THREE.TextureLoader().loadAsync("/me/figure-n.webp");

  // ================================================================== tunnel
  const tunnel = new THREE.Group();
  const LEN = 180;
  const tint = { value: 0 };
  const go = { value: 0 };
  const twist = { value: 0 };
  const rush = { value: 0 };
  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const V = new THREE.Vector3();
  const S = new THREE.Vector3();
  const E = new THREE.Euler();
  const RX = 9;
  const RY = 5.6;
  type Bar = { m: THREE.Matrix4; z: number; kind: number; r: number };
  const list: Bar[] = [];
  const add = (
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    kind: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) =>
    list.push({
      m: M.compose(V.set(x, y, 0), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz)).clone(),
      z,
      kind,
      r: Math.random(),
    });
  for (let z = 0; z < LEN; z += 9) {
    // a steel frame, with diagonal braces between frames
    for (const s of [-1, 1]) {
      add(0, s * RY, z, RX * 2.06, 0.26, 0.26, 0);
      add(s * RX, 0, z, 0.26, RY * 2.06, 0.26, 0);
      for (const t of [-1, 1]) add(s * RX, t * RY, z + 4.5, 0.22, 0.22, 9, 0);
      add(s * RX, 0, z + 4.5, 0.1, 0.1, 14.2, 0, Math.atan2(RY * 2, 9) * (z % 18 ? 1 : -1));
      add(0, s * RY, z + 4.5, 0.1, 0.1, 20, 0, 0, Math.atan2(RX * 2, 9) * (z % 18 ? 1 : -1));
    }
  }
  const shards = phone ? 900 : 2300;
  for (let i = 0; i < shards; i++) {
    // glass splinters gather along the four corners
    const g = () => Math.abs((Math.random() + Math.random() + Math.random()) / 3 - 0.5) * 2;
    const onX = Math.random() < 0.5;
    const cx = (Math.random() < 0.5 ? -1 : 1) * RX * (1 - (onX ? g() * 1.5 : g() * 0.35));
    const cy = (Math.random() < 0.5 ? -1 : 1) * RY * (1 - (onX ? g() * 0.35 : g() * 1.5));
    const s = 0.08 + Math.pow(Math.random(), 2.5) * 0.55;
    add(
      cx,
      cy,
      Math.random() * LEN,
      s,
      s * (0.12 + Math.random() * 0.6),
      s * (0.6 + Math.random() * 2.2),
      1,
      (Math.random() - 0.5) * 0.9,
      (Math.random() - 0.5) * 0.9,
      Math.random() * 3,
    );
  }
  const bars = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.ShaderMaterial({
      uniforms: { uTime: time, uGo: go, uTwist: twist, uTint: tint, uRush: rush },
      vertexShader: /* glsl */ `attribute vec3 aAt; varying vec3 vN,vP; varying float vZ,vK,vR; uniform float uGo,uTwist,uRush,uTime;
        mat2 rot(float a){ return mat2(cos(a),-sin(a),sin(a),cos(a)); }
        void main(){ vec3 p=(instanceMatrix*vec4(position,1.)).xyz; vec3 n=normalize(mat3(instanceMatrix)*normal/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz)));
          float z=mod(aAt.x+uGo,${LEN}.)-${LEN}.; float wob=aAt.y*sin(uTime*.7+aAt.z*40.); p.xy+=wob*.25; n.xy=rot(wob*1.5+uTime*aAt.y*(aAt.z-.5)*1.4)*n.xy;
          p.z*=1.+aAt.y*uRush*3.5; float a=z*uTwist; p.xy=rot(a)*p.xy; n.xy=rot(a)*n.xy; p.z+=z+8.;
          vZ=z; vK=aAt.y; vR=aAt.z; vN=n; vec4 v=modelViewMatrix*vec4(p,1.); vP=p; gl_Position=projectionMatrix*v; }`,
      fragmentShader: /* glsl */ `varying vec3 vN,vP; varying float vZ,vK,vR; uniform float uTint,uTime,uRush;
        vec3 ramp(float t,float r){ vec3 a=mix(vec3(.92,.97,1.),vec3(.45,.95,.85),step(.62,r)); vec3 b=mix(vec3(.88,.95,.22),vec3(.20,.90,.66),step(.5,r)); vec3 c=mix(vec3(.36,.52,1.),vec3(.88,.95,.25),step(.6,r)); return t<.5?mix(a,b,smoothstep(.12,.5,t)):mix(b,c,smoothstep(.5,.95,t)); }
        void main(){ vec3 n=normalize(vN),e=normalize(cameraPosition-vP); 
          vec3 c=vec3(0.); vec3 col=ramp(uTint,vR);
          // lamps that travel along the corners
          for(int i=0;i<4;i++){ vec2 s=vec2(i<2?-1.:1.,mod(float(i),2.)<.5?-1.:1.); vec3 L=vec3(s*vec2(6.6,3.9),-9.-14.*fract(uTime*.05+float(i)*.27)*2.)-vP; float d=length(L); L/=d; vec3 h=normalize(L+e);
            float f=1./(1.+d*d*.030); c+=(max(dot(n,L),0.)*.16+pow(max(dot(n,h),0.),mix(18.,46.,vK))*mix(.8,5.5,vK))*f; }
          vec3 o=c*mix(vec3(.62,.70,.74),col,mix(.25+uTint*.5,1.,vK)); o+=vK*col*step(.93,vR)*1.9; o+=vec3(.010,.013,.016);
          float fade=smoothstep(-150.,-60.,vZ)*smoothstep(7.,-6.,vZ); gl_FragColor=vec4(o*fade,1.); }`,
    }),
    list.length,
  );
  list.forEach((b, i) => bars.setMatrixAt(i, b.m));
  bars.geometry.setAttribute(
    "aAt",
    new THREE.InstancedBufferAttribute(
      new Float32Array(list.flatMap((b) => [b.z, b.kind, b.r])),
      3,
    ),
  );
  bars.frustumCulled = false;
  tunnel.add(bars);
  // him: the frames of the video, cut out
  const pic = document.createElement("canvas");
  pic.width = 760;
  pic.height = 720;
  const pen = pic.getContext("2d") as CanvasRenderingContext2D;
  const manTex = new THREE.CanvasTexture(pic);
  manTex.colorSpace = THREE.SRGBColorSpace;
  const manLit = { value: 1 };
  const man = new THREE.Mesh(
    new THREE.PlaneGeometry(7.6, 7.2),
    new THREE.ShaderMaterial({
      uniforms: { map: { value: manTex }, uLit: manLit },
      transparent: true,
      depthTest: false,
      vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform sampler2D map; uniform float uLit; varying vec2 vU; void main(){ vec4 c=texture2D(map,vU); gl_FragColor=vec4(c.rgb*uLit,c.a); }`,
    }),
  );
  man.renderOrder = 5;
  tunnel.add(man);
  scene.add(tunnel);

  // ================================================================== swarm (runs on the graphics card)
  const T = phone ? 96 : 168;
  const gpu = new GPUComputationRenderer(T, T, renderer);
  if (
    !renderer.extensions.has("EXT_color_buffer_float") &&
    !renderer.extensions.has("EXT_color_buffer_half_float")
  )
    throw new Error("no float textures");
  const p0 = gpu.createTexture();
  const v0 = gpu.createTexture();
  const goal = gpu.createTexture();
  const [pd, gd] = [
    p0.image.data as unknown as Float32Array,
    goal.image.data as unknown as Float32Array,
  ];
  for (let i = 0; i < T * T; i++) {
    V.randomDirection().multiplyScalar(Math.pow(Math.random(), 0.6) * 4.6);
    pd.set([V.x, V.y, V.z, Math.random()], i * 4);
    padlock(V);
    gd.set([V.x, V.y + 0.4, V.z, 1], i * 4);
  }
  goal.needsUpdate = true;
  const pv = gpu.addVariable(
    "tP",
    /* glsl */ `uniform float dt; void main(){ vec2 u=gl_FragCoord.xy/resolution.xy; vec4 p=texture2D(tP,u); p.xyz+=texture2D(tV,u).xyz*dt; gl_FragColor=p; }`,
    p0,
  );
  const vv = gpu.addVariable(
    "tV",
    /* glsl */ `uniform float dt,uT,uM; uniform sampler2D tG; uniform vec3 uHand; uniform vec3 uHandV; ${CURL}
      void main(){ vec2 u=gl_FragCoord.xy/resolution.xy; vec4 P=texture2D(tP,u); vec3 p=P.xyz,v=texture2D(tV,u).xyz; float r=P.w;
        float t=uT*.16; vec3 f=curl(p*.23+vec3(0.,-t*1.3,t))*7.2+curl(p*.62+vec3(t*1.7,5.,0.))*1.9;
        // three slow wells drag the swarm into streams and arms
        vec3 w1=vec3(sin(t*2.1)*2.2,cos(t*1.7)*1.4,sin(t*1.3)*1.3),w2=vec3(cos(t*1.6+2.)*2.5,sin(t*2.3)*1.7,cos(t*1.9)*1.4),w3=vec3(sin(t*1.2+4.)*1.4,sin(t*1.5+1.)*2.1,sin(t*2.)*1.1);
        vec3 w=r<.4?w1:(r<.75?w2:w3); vec3 d=w-p; float l=length(d); f+=d/(l+.35)*smoothstep(.5,3.4,l)*3.3; f+=cross(d,vec3(.2,1.,.3))/(l+.6)*1.7; f-=p*smoothstep(4.6,7.5,length(p))*3.;
        vec3 want=f*(.35+.45*fract(r*17.3)); vec3 a=(want-v)*2.4;
        float k=smoothstep(r*.5,.5+r*.5,uM); vec3 g=texture2D(tG,u).xyz-p; a=mix(a,g*26.-v*8.5+curl(p*.8+t*3.)*.9,k);
        vec3 h=p-uHand; float q=dot(h.xy,h.xy)+h.z*h.z*.12; a+=(normalize(h+.001)*26.+uHandV*5.)*exp(-q*1.5)*(1.-k*.6);
        v+=a*dt; float s=length(v); if(s>14.) v*=14./s; gl_FragColor=vec4(v,k); }`,
    v0,
  );
  gpu.setVariableDependencies(pv, [pv, vv]);
  gpu.setVariableDependencies(vv, [pv, vv]);
  const sim = vv.material.uniforms as Record<string, { value: unknown }>;
  const hand = new THREE.Vector3(99, 99, 0);
  const handV = new THREE.Vector3();
  const morph = { value: 0 };
  Object.assign(sim, {
    dt: { value: 0.016 },
    uT: time,
    uM: morph,
    tG: { value: goal },
    uHand: { value: hand },
    uHandV: { value: handV },
  });
  (pv.material.uniforms as Record<string, { value: unknown }>)["dt"] = sim["dt"] as {
    value: number;
  };
  const failed = gpu.init();
  if (failed) throw new Error(failed);
  for (let i = 0; i < 160; i++) {
    time.value += 0.02;
    gpu.compute();
  }

  const px = { value: 1 };
  const hot = { value: 0 };
  const refs = new Float32Array(T * T * 3);
  for (let i = 0; i < T * T; i++)
    refs.set([((i % T) + 0.5) / T, (Math.floor(i / T) + 0.5) / T, Math.random()], i * 3);
  const bg = new THREE.BufferGeometry();
  bg.setAttribute("position", new THREE.BufferAttribute(refs, 3));
  const ballU = {
    tP: { value: null as THREE.Texture | null },
    tV: { value: null as THREE.Texture | null },
    uPx: px,
    uHot: hot,
    uM: morph,
    uDark: { value: 1 },
  };
  const balls = new THREE.Points(
    bg,
    new THREE.ShaderMaterial({
      uniforms: ballU,
      vertexShader: /* glsl */ `uniform sampler2D tP,tV; uniform float uPx,uM; varying vec3 vC; varying float vBig,vFar; varying vec2 vDir; varying float vStr;
        void main(){ vec4 P=texture2D(tP,position.xy); vec4 U=texture2D(tV,position.xy); vec3 p=P.xyz; float r=position.z;
          float big=smoothstep(.9945,1.,r)*(1.-uM*.75); float s=mix(.022,.066,pow(fract(r*91.7),2.4))+big*.15; s=mix(s,.05,uM*step(big,.01));
          vec4 v=modelViewMatrix*vec4(p,1.); vec3 vel=(modelViewMatrix*vec4(U.xyz,0.)).xyz; float sp=length(vel.xy); vDir=sp>.001?vel.xy/sp:vec2(1.,0.); vStr=1.+clamp(sp*.11-.12,0.,1.1)*(1.-uM);
          vec4 near=v; near.z+=s*(1.+big*2.); gl_Position=projectionMatrix*near; gl_PointSize=max(uPx*s*2.*length(modelMatrix[0].xyz)*vStr/-v.z,1.3);
          // balls deep inside or on the far side get less light
          float lit=smoothstep(-3.4,3.2,dot(p,normalize(vec3(-.35,.9,.45)))); float skin=smoothstep(.4,3.4,length(p)); vBig=big;
          vC=vec3(.20,.25,.262)*(.07+lit*.95*mix(.45,1.,skin))*(.75+.5*fract(r*13.)); vFar=smoothstep(-6.,6.,p.z); }`,
      fragmentShader: /* glsl */ `varying vec3 vC; varying float vBig,vFar; varying vec2 vDir; varying float vStr; uniform float uHot,uDark;
        void main(){ vec2 q=gl_PointCoord*2.-1.; q.y=-q.y; vec2 a=vec2(dot(q,vDir),dot(q,vec2(-vDir.y,vDir.x))*vStr); float d=dot(a,a); if(d>1.) discard;
          vec3 n=vec3(q,sqrt(1.-d)); float k=max(dot(n,normalize(vec3(-.4,.75,.55))),0.); float rim=pow(1.-n.z,3.);
          vec3 c=vC*(.16+k*1.25)+vC*rim*.5+pow(max(dot(n,normalize(vec3(-.3,.62,.8))),0.),40.)*.35*vC.g*2.;
          c=mix(c,vec3(.93,1.,.98)*(.35+k*1.1)*1.1,vBig); c*=mix(.42,1.12,vFar); c=mix(c,vec3(.86,.96,.90)*(.35+k*.8)*(1.+vBig),uHot); gl_FragColor=vec4(c*uDark,1.); }`,
    }),
  );
  balls.frustumCulled = false;

  // ================================================================== valley
  const valley = new THREE.Group();
  const HOME = new THREE.Vector3(0, 15.5, -4);
  const glow = { value: 0 };
  const seg = phone ? 240 : 380;
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 210, seg, seg).rotateX(-Math.PI / 2).translate(0, 0, -35),
    new THREE.ShaderMaterial({
      uniforms: { uL: { value: HOME }, uG: glow, uTime: time },
      vertexShader: `${NOISE} varying vec3 vP; void main(){ vec3 p=position; p.y=land(p.xz,6); vP=p; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
      fragmentShader: /* glsl */ `${NOISE} varying vec3 vP; uniform vec3 uL; uniform float uG,uTime;
        void main(){ float dist=length(cameraPosition-vP); vec2 e=vec2(.05+dist*.0013,0.); float h=land(vP.xz,8);
          vec3 n=normalize(vec3(h-land(vP.xz+e.xy,8),e.x*1.15,h-land(vP.xz+e.yx,8))); float m=flatness(vP.xz);
          vec3 l=uL-vP; float d=length(l); l/=d; vec3 v=normalize(cameraPosition-vP);
          float fall=1./(1.+d*d*.0058); float dif=max(dot(n,l),0.);
          vec2 c0=vP.xz-vec2(0.,3.); float pool=exp(-dot(c0,c0)*.016)*1.7+exp(-dot(c0,c0)*.0030)*.45;
          float sand=.80+.22*fbm(vP.xz*1.7)+.16*(vn(vP.xz*7.)-.5)+.12*(vn(vP.xz*19.)-.5);
          vec3 rock=mix(vec3(.052,.062,.070),vec3(.135,.155,.165),smoothstep(.35,.95,n.y)*(.4+.6*vn(vP.xz*.7)));
          vec3 pale=vec3(.205,.24,.247)*sand; vec3 alb=mix(pale,rock,smoothstep(.02,.35,m));
          vec3 c=alb*dif*3.*fall*uG; c+=pale*pool*(.25+.75*pow(max(n.y,0.),3.))*(1.-smoothstep(.05,.5,m))*1.05*uG;
          // wet shine on the rock
          vec3 hv=normalize(l+v); c+=vec3(.60,.72,.74)*pow(max(dot(n,hv),0.),26.)*fall*uG*smoothstep(.05,.4,m)*.85;
          vec3 sky=normalize(vec3(-.55,.42,-.5)); c+=alb*max(dot(n,sky),0.)*vec3(.16,.21,.28)*.75; c+=vec3(.20,.28,.36)*pow(max(dot(n,normalize(sky+v)),0.),20.)*smoothstep(.05,.4,m)*.16;
          c=mix(c,vec3(.0035,.0055,.008),smoothstep(38.,128.,dist)); gl_FragColor=vec4(c,1.); }`,
    }),
  );
  valley.add(ground);

  // soft banks of mist where the ground meets the rock
  const mist = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      uniforms: { uTime: time, uG: glow },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec2 aR; varying vec2 vU,vR; varying float vD; void main(){ vU=uv; vR=aR; vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vD=length(w.xz-vec2(0.,-2.)); gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `${NOISE} varying vec2 vU,vR; varying float vD; uniform float uTime,uG; void main(){ vec2 p=vU*2.-1.; float e=smoothstep(1.,.1,length(p)); float n=fbm(vU*vec2(4.5,2.2)+vR*20.+vec2(uTime*.05*(vR.x-.5)*3.,uTime*.02)); float a=smoothstep(.36,.86,n)*e*e; gl_FragColor=vec4(vec3(.50,.60,.62)*a*uG*(.018+.060*exp(-vD*vD*.0035)),1.); }`,
    }),
    phone ? 14 : 26,
  );
  const mr: number[] = [];
  for (let i = 0; i < mist.count; i++) {
    const s = i % 2 ? 1 : -1;
    const w = 16 + Math.random() * 18;
    mist.setMatrixAt(
      i,
      M.compose(
        V.set(s * (6 + Math.random() * 15), 1.8 + Math.random() * 1.8, 2 - Math.random() * 34),
        Q.identity(),
        S.set(w, w * 0.3, 1),
      ),
    );
    mr.push(Math.random(), Math.random());
  }
  mist.geometry.setAttribute("aR", new THREE.InstancedBufferAttribute(new Float32Array(mr), 2));
  mist.frustumCulled = false;
  valley.add(mist);

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(1.5, 6.2, 74, 56, 1, true).translate(0, 36, 0),
    new THREE.ShaderMaterial({
      uniforms: { uG: glow, uTime: time },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: `varying vec3 vN,vV; varying vec2 vU; void main(){ vU=uv; vec4 m=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }`,
      fragmentShader: `${NOISE} varying vec3 vN,vV; varying vec2 vU; uniform float uG,uTime; void main(){ float g0=clamp(abs(dot(normalize(vN),normalize(vV))),0.,1.); float f=pow(g0,4.)+pow(g0,22.)*1.5; float s=.8+.4*vn(vec2(vU.x*22.,vU.y*4.-uTime*.2)); gl_FragColor=vec4(vec3(.74,.90,.88)*f*s*(.03+.42*pow(clamp(vU.y,0.,1.),1.7))*smoothstep(0.,.08,vU.y)*uG*uG,1.); }`,
    }),
  );
  beam.position.set(0, 0, -4);
  valley.add(beam);

  // stones on the ground, each with a shadow that points away from the light
  const G = phone ? 320 : 820;
  const stone = new THREE.IcosahedronGeometry(1, 1);
  const sp = stone.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < sp.count; i++) {
    const [x, y, z] = [sp.getX(i), sp.getY(i), sp.getZ(i)];
    const k = 0.72 + 0.4 * Math.abs(Math.sin(x * 5.1 + y * 3.7) * Math.cos(z * 4.3 + x * 2.2));
    sp.setXYZ(i, x * k, y * k * 0.78, z * k);
  }
  stone.computeVertexNormals();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: "#84929a",
    roughness: 0.8,
    flatShading: true,
  });
  const stones = new THREE.InstancedMesh(stone, stoneMat, G);
  const shades = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.42),
    new THREE.ShaderMaterial({
      uniforms: { uG: glow },
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
      vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 vU; uniform float uG; void main(){ float w=mix(.46,.30,1.-vU.y); float a=smoothstep(w,w*.35,abs(vU.x-.5))*smoothstep(0.,.75,vU.y)*smoothstep(1.,.9,vU.y); gl_FragColor=vec4(.004,.007,.009,a*.5*uG); }`,
    }),
    G,
  );
  for (let i = 0; i < G; i++) {
    // small groups of stones, thicker near the light
    const a = Math.random() * 6.283;
    const c = Math.floor(Math.random() * 26);
    const ca = c * 2.4;
    const cr = 3.5 + (c % 9) * 1.25;
    const near = Math.random() < 0.72;
    const x = near
      ? Math.cos(ca) * cr * 1.15 + (Math.random() - 0.5) * 3.2
      : Math.cos(a) * (5 + Math.random() * 9);
    const z = near
      ? Math.sin(ca) * cr + 4 + (Math.random() - 0.5) * 2.2
      : Math.sin(a) * (5 + Math.random() * 13) + 4;
    // nobody stands on a stone: the ground right around him is clear
    const free = Math.hypot(x, z - 6) > 1.5;
    const s = !free ? 0 : 0.03 + Math.pow(Math.random(), 5) * 0.13;
    const y = 0.25;
    stones.setMatrixAt(
      i,
      M.compose(
        V.set(x, y + s * 0.35, z),
        Q.setFromEuler(E.set(Math.random() * 6, Math.random() * 6, 0)),
        S.setScalar(s),
      ),
    );
    const away = Math.atan2(x - HOME.x, z - HOME.z);
    shades.setMatrixAt(
      i,
      M.compose(
        V.set(x, y + 0.03, z),
        Q.setFromEuler(E.set(0, away, 0)),
        S.set(s * 2.3, 1, s * (3 + Math.hypot(x, z + 4) * 0.22)),
      ),
    );
  }
  shades.renderOrder = 1;
  shades.frustumCulled = stones.frustumCulled = false;
  valley.add(stones, shades);

  // rocks lifted into the air by the light
  const F = phone ? 60 : 130;
  const air = new THREE.InstancedMesh(stone, stoneMat, F);
  air.frustumCulled = false;
  const fly = Array.from({ length: F }, () => {
    const a = Math.random() * 6.283;
    const r = 5 + Math.pow(Math.random(), 0.7) * 16;
    return {
      x: (Math.cos(a) < 0 ? -1 : 1) * 4 + Math.cos(a) * r, // the space in front of the swarm stays clear
      y: 0.8 + Math.random() * 27,
      z: Math.sin(a) * r * 0.75 - 1,
      s: 0.04 + Math.pow(Math.random(), 3.5) * 0.44,
      w: Math.random() * 6,
    };
  });
  valley.add(air);
  const lamp = new THREE.PointLight("#dcefeb", 0, 120, 1.35);
  lamp.position.copy(HOME);
  const back = new THREE.DirectionalLight("#6f8fb0", 0.5);
  back.position.set(-6, 4, -8);
  valley.add(lamp, back);

  const him = new THREE.Mesh(
    new THREE.PlaneGeometry(2.05, 3.45, 20, 34).translate(0, 1.68, 0),
    new THREE.ShaderMaterial({
      uniforms: { map: { value: tex }, tN: { value: bumps }, uG: glow, uTime: time },
      transparent: true,
      // he breathes, shifts his weight a little, and his arms follow
      vertexShader: `uniform float uTime; varying vec2 vU; void main(){ vU=uv; vec3 p=position; float h=uv.y; float arm=smoothstep(.17,.44,abs(uv.x-.5))*smoothstep(.36,.62,h)*smoothstep(.86,.7,h);
        p.x+=sin(uTime*.7)*.022*h*h+sin(uTime*1.1+uv.x*3.)*.035*arm*(1.-h); p.y+=sin(uTime*1.35)*.010*smoothstep(.45,.8,h)+sin(uTime*.9+uv.x*4.)*.02*arm; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
      // lit by the beam from above and by the bright ground around him
      fragmentShader: `uniform sampler2D map,tN; uniform float uG; varying vec2 vU; void main(){ vec4 t=texture2D(map,vU); if(t.a<.02) discard; vec3 n=normalize(texture2D(tN,vU).xyz*2.-1.);
        float top=max(dot(n,normalize(vec3(.12,.86,.42))),0.); float round_=.35+.65*clamp(n.z,0.,1.); float low=smoothstep(.45,0.,vU.y);
        vec3 c=mix(vec3(dot(t.rgb,vec3(.3,.6,.1))),t.rgb,.55)*vec3(.88,1.,1.02); c*=(.34+top*.80+low*.14)*round_; c+=vec3(.55,.68,.68)*pow(top,5.)*.07;
        gl_FragColor=vec4(c*(.12+.88*uG),smoothstep(.1,.9,t.a)); }`,
    }),
  );
  him.position.set(0, 0.24, 6);
  const shade = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 3.2).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: { uG: glow },
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -6,
      polygonOffsetUnits: -6,
      vertexShader: `varying vec2 vU; void main(){ vU=(uv-.5)*3.2; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      // dark where the shoes touch the ground, soft and short around them
      fragmentShader: `varying vec2 vU; uniform float uG; float el(vec2 p,vec2 r){ p/=r; return exp(-dot(p,p)); } void main(){ vec2 p=vU+vec2(0.,.02); float a=el(p-vec2(-.26,0.),vec2(.24,.20))*.75+el(p-vec2(.27,0.),vec2(.24,.20))*.75+el(p-vec2(0.,-.28),vec2(.72,.62))*.42; gl_FragColor=vec4(.012,.018,.021,min(a,.88)*uG); }`,
    }),
  );
  shade.position.set(0, 0.31, 6.02);
  shade.renderOrder = 2;
  him.renderOrder = 3;
  valley.add(him, shade);
  valley.add(balls);
  scene.add(valley);

  // ================================================================== picture
  const rt = new THREE.WebGLRenderTarget(2, 2, {
    type: THREE.HalfFloatType,
    samples: phone ? 0 : 4,
  });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(2, 2), 0.7, 0.75, 0.6);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  // lens: colours split a little at the edges, a faint ring of light, darker corners, fine grain
  const lens = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      uAsp: { value: 1 },
      uTime: time,
      uK: { value: 0.006 },
      uDim: { value: 1 },
    },
    vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader: /* glsl */ `uniform sampler2D tDiffuse; uniform float uAsp,uTime,uK,uDim; varying vec2 vU;
      void main(){ vec2 c=vU-.5; float r=dot(c,c); vec2 o=c*r*uK*8.; vec3 k=vec3(texture2D(tDiffuse,vU-o).r,texture2D(tDiffuse,vU).g,texture2D(tDiffuse,vU+o).b);
        float d=length(c*vec2(uAsp,1.)); vec3 ring=vec3(exp(-pow((d-.585)*22.,2.)),exp(-pow((d-.60)*22.,2.)),exp(-pow((d-.625)*20.,2.)))*vec3(.030,.028,.045);
        k=k*(1.-smoothstep(.35,1.25,d)*.55)+ring; k+=(fract(sin(dot(gl_FragCoord.xy+fract(uTime)*60.,vec2(12.9898,78.233)))*43758.5453)-.5)*.018; gl_FragColor=vec4(k*uDim,1.); }`,
  });
  composer.addPass(lens);
  let ratio = Math.min(devicePixelRatio, phone ? 1.4 : 1.5);
  const size = () => {
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    if (!w || !h) return;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(ratio);
    composer.setSize(w, h);
    camera.aspect = w / h;
    (lens.uniforms["uAsp"] as { value: number }).value = w / h;
  };
  const ro = new ResizeObserver(size);
  ro.observe(canvas);
  size();

  const mouse = new THREE.Vector2();
  const lean = new THREE.Vector2();
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane();
  const hit = new THREE.Vector3();
  const move = (e: PointerEvent) =>
    mouse.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
  addEventListener("pointermove", move, { passive: true });

  let last = performance.now();
  let slow = 0;
  let lastP = 0;
  let speed = 0;
  let shown: HTMLImageElement | undefined;
  const O = new THREE.Object3D();
  const [A, B] = [new THREE.Vector3(), new THREE.Vector3()];
  // camera stops: where it stands, where it looks
  const path = (tall: boolean) =>
    (
      [
        [0.0, 0, 15.4, tall ? 13 : 7.2, 0, tall ? 14.2 : 14.6, -4],
        [0.2, 0, 15.2, tall ? 14.5 : 8.2, 0, tall ? 14 : 14.4, -4],
        [0.42, 0, 3.6, tall ? 29 : 23, 0, tall ? 8.6 : 7.6, -4],
        [0.7, 0, 5.8, tall ? 40 : 31, 0, tall ? 9.8 : 8.8, -4],
        [0.88, 0, 9.5, tall ? 50 : 40, 0, tall ? 10.8 : 9.8, -4],
        [1.0, 0, 15, tall ? 74 : 66, 0, 11, -4],
      ] as const
    ).map((k) => k);
  return {
    render(p: number) {
      const now = performance.now();
      const raw = (now - last) / 1000;
      last = now;
      const dt = still ? 0 : Math.min(raw, 0.033);
      time.value += dt;
      slow = raw > 0.028 && raw < 0.3 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 40 && ratio > 0.7) {
        ratio *= 0.8;
        slow = 0;
        size();
      }
      speed += (Math.min(1, Math.abs(p - lastP) * 90) - speed) * 0.12;
      lastP = p;
      if (!still) lean.lerp(mouse, 1 - Math.exp(-dt * 3));
      const inTunnel = p < SPLIT;
      tunnel.visible = inTunnel;
      valley.visible = !inTunnel;
      const tall = camera.aspect < 0.8;
      const lensK = lens.uniforms["uK"] as { value: number };
      const valleyP = (p - SPLIT) / (1 - SPLIT);
      // the valley goes dark before the next scene lights up in the same place
      (lens.uniforms["uDim"] as { value: number }).value = 1 - ease(0.9, 0.985, valleyP);
      if (inTunnel) {
        const q = p / SPLIT;
        go.value = time.value * 4 + q * q * 380;
        twist.value = ease(0.42, 0.95, q) * 0.075;
        tint.value = q;
        rush.value = 0.15 + ease(0.3, 1, q) * 0.9 + speed;
        camera.fov = (tall ? 82 : 60) + ease(0.55, 1, q) * 48;
        camera.position.set(lean.x * 1.1, -lean.y * 0.8, 7);
        camera.rotation.set(-lean.y * 0.05, -lean.x * 0.08, q * q * 1.5 + lean.x * 0.04);
        const im = frame(Math.round(60 + 59 * Math.abs(Math.sin(time.value * 0.16 + q * 2.4))));
        if (im && im !== shown) {
          shown = im;
          pen.clearRect(0, 0, 760, 720);
          pen.drawImage(im, 0, 0, 760, 720);
          manTex.needsUpdate = true;
        }
        man.position.set(
          Math.sin(time.value * 0.5) * 0.6,
          Math.sin(time.value * 0.7) * 0.45,
          -21 - ease(0.1, 1, q) * 22,
        );
        man.rotation.z = q * 5.2 + time.value * 0.12;
        manLit.value = 0.95 - q * 0.35;
        bloom.strength = 0.5 + ease(0.8, 1, q) * 2.4;
        bloom.threshold = 0.55;
        lensK.value = 0.003 + ease(0.5, 1, q) * 0.012;
        renderer.toneMappingExposure = 0.25 + ease(0, 0.14, q) * 1.05 + ease(0.88, 1, q) * 3;
      } else {
        const q = (p - SPLIT) / (1 - SPLIT);
        const ks = path(tall);
        let i = 0;
        while (i < ks.length - 2 && q > (ks[i + 1] as (typeof ks)[0])[0]) i++;
        const [a, b] = [ks[i] as (typeof ks)[0], ks[i + 1] as (typeof ks)[0]];
        const t = ease(a[0], b[0], q);
        A.set(a[1], a[2], a[3]).lerp(B.set(b[1], b[2], b[3]), t);
        camera.position.set(
          A.x + lean.x * (0.6 + A.z * 0.045),
          Math.max(1.6, A.y - lean.y * (0.3 + A.z * 0.02)),
          A.z,
        );
        A.set(a[4], a[5], a[6]).lerp(B.set(b[4], b[5], b[6]), t);
        camera.fov = tall ? 58 : 44;
        camera.lookAt(A);
        const reveal = ease(0.16, 0.44, q);
        const out = ease(0.9, 1, q);
        glow.value = (0.02 + reveal * 0.98) * (1 - out * 0.75);
        morph.value = still ? 1 : ease(0.56, 0.84, q);
        hot.value = reveal * 0.12 + morph.value * 0.28;
        ballU.uDark.value = 1 - out * 0.6;
        lamp.intensity = glow.value * 210;
        balls.position.copy(HOME);
        balls.scale.setScalar(1.06 - reveal * 0.36 + morph.value * 0.18);
        balls.rotation.y = Math.sin(time.value * 0.3) * 0.3;
        // the hand of the visitor, as a point in the swarm
        balls.updateMatrixWorld();
        camera.updateMatrixWorld();
        plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(B).negate(), HOME);
        ray.setFromCamera(new THREE.Vector2(mouse.x, -mouse.y), camera);
        if (!still && ray.ray.intersectPlane(plane, hit)) {
          balls.worldToLocal(hit);
          B.copy(hit).sub(hand).clampLength(0, 1.2);
          handV.lerp(B.multiplyScalar(6), 0.25);
          hand.copy(hit);
        }
        (sim["dt"] as { value: number }).value = dt;
        if (dt > 0) gpu.compute();
        ballU.tP.value = gpu.getCurrentRenderTarget(pv).texture;
        ballU.tV.value = gpu.getCurrentRenderTarget(vv).texture;
        px.value = (canvas.clientHeight * ratio) / (2 * Math.tan((camera.fov * Math.PI) / 360));
        bloom.strength = 0.32 + reveal * 0.1 + (1 - ease(0, 0.09, q)) * 2.2;
        bloom.threshold = 0.7;
        lensK.value = 0.0006;
        renderer.toneMappingExposure = 1.05 + (1 - ease(0, 0.08, q)) * 3 - out * 0.9;
        fly.forEach((r, j) => {
          O.position.set(r.x, r.y + Math.sin(time.value * 0.35 + r.w) * 0.6, r.z);
          O.rotation.set(time.value * 0.25 + r.w, time.value * 0.17 + r.w * 2, 0);
          O.scale.setScalar(r.s * reveal);
          O.updateMatrix();
          air.setMatrixAt(j, O.matrix);
        });
        air.instanceMatrix.needsUpdate = true;
        him.rotation.y = Math.atan2(camera.position.x, camera.position.z - 6);
      }
      camera.updateProjectionMatrix();
      composer.render(dt);
    },
    wake() {
      last = performance.now();
    },
    stop() {
      ro.disconnect();
      removeEventListener("pointermove", move);
      gpu.dispose();
      composer.dispose();
      rt.dispose();
      renderer.dispose();
    },
  };
}
