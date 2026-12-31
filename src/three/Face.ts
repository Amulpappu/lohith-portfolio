import * as THREE from "three";

/** Lohith's portrait as one dark surface shaped by a moving light, with lines of light over the shoulders. The mouse turns the head and carries the light. */
export async function createFace(canvas: HTMLCanvasElement, still: boolean) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  const load = new THREE.TextureLoader();
  const [photo, normals, deep] = await Promise.all([
    load.loadAsync("/me/face.webp"),
    load.loadAsync("/me/face-n.webp"),
    load.loadAsync("/me/face-z.png"),
  ]);
  photo.premultiplyAlpha = false;
  // the depth is stored in two channels, high and low, so the relief has no steps
  const zi = deep.image as HTMLImageElement;
  const c = document.createElement("canvas");
  c.width = zi.naturalWidth;
  c.height = zi.naturalHeight;
  const g = c.getContext("2d", { willReadFrequently: true }) as CanvasRenderingContext2D;
  g.drawImage(zi, 0, 0);
  const px = g.getImageData(0, 0, c.width, c.height).data;
  const zs = new Float32Array(c.width * c.height);
  for (let i = 0; i < zs.length; i++) {
    const from = (c.height - 1 - Math.floor(i / c.width)) * c.width + (i % c.width);
    zs[i] = (((px[from * 4] ?? 0) * 256 + (px[from * 4 + 1] ?? 0)) / 65535) * 1.6 - 0.3;
  }
  const relief = new THREE.DataTexture(
    new Uint16Array(Array.from(zs, (z) => THREE.DataUtils.toHalfFloat(z))),
    c.width,
    c.height,
    THREE.RedFormat,
    THREE.HalfFloatType,
  );
  relief.magFilter = relief.minFilter = THREE.LinearFilter;
  relief.needsUpdate = true;
  const u = {
    uTime: { value: 0 },
    uIn: { value: 0 },
    uOut: { value: 0 },
    uPx: { value: 1 },
    uL: { value: new THREE.Vector2(0.4, 0.3) },
    uSide: { value: 2.2 },
  };
  const [W, H] = [7.9, 9.48];
  const head = new THREE.Mesh(
    new THREE.PlaneGeometry(W, H, 180, 216),
    new THREE.ShaderMaterial({
      uniforms: { ...u, tP: { value: photo }, tN: { value: normals }, tZ: { value: relief } },
      transparent: true,
      vertexShader: /* glsl */ `uniform sampler2D tZ; varying vec2 vU; varying vec3 vW; varying mat3 vR;
        void main(){ vU=uv; vec3 p=position; float z=texture2D(tZ,uv).r; p.z+=(z-.35)*2.1-smoothstep(.58,.1,uv.y)*.9;
          vR=mat3(modelMatrix); vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: /* glsl */ `uniform sampler2D tP,tN,tZ; uniform float uTime,uIn,uOut,uSide; uniform vec2 uL; varying vec2 vU; varying vec3 vW; varying mat3 vR;
        float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
        float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
        void main(){ vec4 t=texture2D(tP,vU); if(t.a<.03) discard; float L=t.r;
          vec3 n=texture2D(tN,vU).xyz*2.-1.; n=normalize(vR*n); float y=1.-vU.y;
          // one strong light that travels, a cool edge light from behind, and very little else
          vec3 key=normalize(vec3(uL.x*1.5,uL.y*.9+.25,.62)); float d=max(dot(n,key),0.); d=mix(d,d*d*(3.-2.*d),.6);
          float edge=pow(1.-clamp(n.z,0.,1.),1.6); float rim=edge*smoothstep(-.1,.8,dot(n.xy,normalize(vec2(-uL.x,.55))));
          vec3 hv=normalize(key+vec3(0.,0.,1.)); float shine=pow(max(dot(n,hv),0.),30.);
          float alb=pow(L,1.12)*1.12+.022; float lit=alb*(.13+d*.80)+shine*.05*smoothstep(.1,.5,L)+rim*(.10+L*.42);
          // the surface is woven from fine dots that grow with the light
          vec2 q=vU*vec2(1.,1.2)*250.; q.y/=.866; float r0=floor(q.y); q.x+=mod(r0,2.)*.5; vec2 e=(fract(q)-.5)*vec2(1.,.866); float aa=max(fwidth(q.y),.001);
          float rad=.16+.42*sqrt(clamp(lit,0.,1.)); float dots=smoothstep(rad+aa*.6,rad-aa*.6,length(e)); lit*=mix(1.,.40+dots*.95,smoothstep(1.1,.35,aa));
          float on=smoothstep(.45,1.,uIn+(.5-abs(y-.24))*.25-.1);
          vec3 skin=mix(vec3(.30,.52,.60),vec3(.86,.98,.96),smoothstep(.05,.75,lit))*lit*on;
          // shoulders: height lines with current running through them
          float body=smoothstep(.405,.50,y); float z=texture2D(tZ,vU).r; vec2 m=vU*vec2(5.,6.);
          float f=z*5.+vn(m+3.)*4.6+vn(m*2.3+uTime*.05)*2.0+vn(m*6.)*.75+vn(m*15.)*.16-uTime*.05; float w=max(fwidth(f),.0001); float k=abs(fract(f)-.5);
          float calmly=smoothstep(.34,.16,w); float thin=smoothstep(1.35,.25,(.5-k)/w)*calmly; float halo=exp(-(.5-k)*9.)*calmly;
          float cur=pow(vn(m*.9+vec2(uTime*.12,-uTime*.09)),2.2)*2.4+pow(vn(m*2.1-uTime*.16),4.)*3.;
          float side=smoothstep(uSide+1.2,uSide-.4,abs(vW.x+.25)); float up=smoothstep(.16,.62,uIn);
          vec3 lines=(vec3(.80,.97,1.)*thin*(.10+cur*.95)+vec3(.24,.52,.62)*halo*cur*.34+vec3(.42,.40,.72)*halo*cur*cur*.07)*up*(.15+.85*side);
          vec3 cloth=vec3(.10,.17,.19)*(lit*.35)*on;
          vec3 col=mix(skin,lines*smoothstep(.40,.56,y)+cloth*side+skin*.0,body); col*=1.-uOut; float a=t.a*mix(on,1.,body)*(1.-uOut);
          gl_FragColor=vec4(pow(col,vec3(.80)),a*mix(1.,up,body)); }`,
    }),
  );
  head.renderOrder = 2;
  scene.add(head);

  // code rain
  const atlas = document.createElement("canvas");
  atlas.width = atlas.height = 512;
  const a = atlas.getContext("2d") as CanvasRenderingContext2D;
  a.fillStyle = "#fff";
  a.font = '600 46px "Hanken Grotesk Variable", sans-serif';
  a.textAlign = "center";
  a.textBaseline = "middle";
  const chars = "0123456789ABCDEF{}[]<>/=;:#$%&*+LOHITHKதமிழ்01லோகித்|~^!?".split("");
  for (let i = 0; i < 64; i++)
    a.fillText(chars[i % chars.length] ?? "0", (i % 8) * 64 + 32, Math.floor(i / 8) * 64 + 34);
  const glyphs = new THREE.CanvasTexture(atlas);
  const rp: number[] = [];
  const rv: number[] = [];
  const colsN = innerWidth < 760 ? 34 : 86;
  for (let i = 0; i < colsN; i++) {
    let x = (Math.random() - 0.5) * 15;
    const z = -4.5 + Math.random() * 4;
    if (Math.abs(x) < 2.3) x += Math.sign(x || 1) * 2.3;
    const seed = Math.random();
    for (let k = 0; k < 44; k++) {
      rp.push(x, 5.2 - k * 0.235, z);
      rv.push(seed, k / 44, Math.random());
    }
  }
  const rg = new THREE.BufferGeometry();
  rg.setAttribute("position", new THREE.Float32BufferAttribute(rp, 3));
  rg.setAttribute("aV", new THREE.Float32BufferAttribute(rv, 3));
  scene.add(
    new THREE.Points(
      rg,
      new THREE.ShaderMaterial({
        uniforms: { ...u, map: { value: glyphs } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: /* glsl */ `attribute vec3 aV; uniform float uTime,uPx,uIn,uOut; varying float vA; varying vec2 vG;
          void main(){ float t=fract(uTime*(.05+aV.x*.10)+aV.x*7.); float d=t*1.5-aV.y; float tail=step(0.,d)*exp(-d*5.5); float tip=smoothstep(.03,.0,abs(d));
            float n=floor(fract(aV.z*13.+floor(uTime*(1.+aV.z*5.))*.37)*64.); vG=vec2(mod(n,8.),floor(n/8.));
            vA=(tail*.62+tip*1.3)*smoothstep(.4,.95,uIn)*(1.-uOut)*mix(.35,1.,smoothstep(-4.5,-.6,position.z)); vec4 v=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; gl_PointSize=uPx*.105/-v.z; }`,
        fragmentShader: `uniform sampler2D map; varying float vA; varying vec2 vG; void main(){ vec2 p=(vG+gl_PointCoord)/8.; float a=texture2D(map,vec2(p.x,1.-p.y)).a; gl_FragColor=vec4(mix(vec3(.35,.72,.66),vec3(.92,1.,.85),smoothstep(.4,.9,vA)),a*clamp(vA,0.,1.)); }`,
      }),
    ),
  );

  const mouse = new THREE.Vector2();
  const lean = new THREE.Vector2();
  const move = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    // kept between -1 and 1: outside the picture the head must not keep turning
    const keep = (n: number) => Math.min(1, Math.max(-1, n));
    mouse.set(
      keep(((e.clientX - r.left) / r.width) * 2 - 1),
      keep(-((e.clientY - r.top) / r.height) * 2 + 1),
    );
  };
  addEventListener("pointermove", move, { passive: true });
  let ratio = Math.min(devicePixelRatio, 1.75);
  const size = () => {
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    if (!w || !h) return;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const tall = w / h < 0.85;
    camera.position.set(0, 0, tall ? 15 : 11.4);
    camera.updateProjectionMatrix();
    u.uPx.value = (h * ratio) / Math.tan((16 * Math.PI) / 180) / 2 / (tall ? 0.8 : 1);
    head.position.set(tall ? 0 : -0.35, tall ? -0.6 : -1.55, 0);
    u.uSide.value = tall ? 9 : Math.min(2, (w / h) * 3.27 - 3.7);
  };
  const ro = new ResizeObserver(size);
  ro.observe(canvas);
  size();
  let last = performance.now();
  let slow = 0;
  return {
    render(p: number, out: number) {
      const now = performance.now();
      const raw = (now - last) / 1000;
      last = now;
      const dt = still ? 0 : Math.min(raw, 0.05);
      slow = raw > 0.028 && raw < 0.3 ? slow + 1 : 0;
      if (slow > 40 && ratio > 0.8) {
        ratio *= 0.8;
        slow = 0;
        size();
      }
      u.uTime.value += dt;
      u.uIn.value = still ? 1 : p;
      u.uOut.value = out;
      lean.lerp(mouse, 1 - Math.exp(-dt * 3.2));
      const t = u.uTime.value;
      head.rotation.set(-lean.y * 0.09, lean.x * 0.3 + Math.sin(t * 0.35) * 0.08, 0);
      u.uL.value.set(-0.62 + Math.sin(t * 0.28) * 0.35 + lean.x * 1.1, 0.35 + lean.y * 0.7);
      renderer.render(scene, camera);
    },
    wake: () => void (last = performance.now()),
    stop() {
      ro.disconnect();
      removeEventListener("pointermove", move);
      renderer.dispose();
    },
  };
}
