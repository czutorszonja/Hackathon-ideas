// SZUGAR editorial studio for the 3D preview: the reflections (a small softbox room rendered
// to a PMREM environment), the seamless backdrop (a lathe-turned cyclorama, unlit, in calm
// neutral tones with a soft fall-off) and the contact shadow catcher. Browser only.
//
// The room is what every glossy face mirrors, so it decides whether silver reads as silver:
// a bright warm-white room with one big key softbox, a broad overhead scrim, a gentle fill, two
// narrow rim strips behind and two dark flags at the sides (the dark edges give polished metal
// and satin their shape). Nothing in it is black except the flags.

/**
 * The softbox room as a PMREM environment texture (a render target: dispose it with the stage).
 * opts.warmth 0..1 tints the key a little warmer (default 0.35).
 */
export function softboxEnvironment(THREE, renderer, { warmth = 0.35 } = {}) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = new THREE.Scene();
  const geos = []; const mats = [];
  const add = (geo, mat, setup) => { geos.push(geo); mats.push(mat); const m = new THREE.Mesh(geo, mat); setup(m); env.add(m); return m; };
  // the room: a sphere with a vertical gradient (bright ceiling, mid walls, a darker floor)
  const roomGeo = new THREE.SphereGeometry(30, 48, 24);
  const cols = []; const p = roomGeo.attributes.position;
  const top = new THREE.Color('#f4f1ec').multiplyScalar(1.05);
  const mid = new THREE.Color('#cfcac3').multiplyScalar(0.72);
  const low = new THREE.Color('#8f8a84').multiplyScalar(0.42);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / 30; // -1..1
    if (y > 0) c.copy(mid).lerp(top, Math.pow(y, 0.8)); else c.copy(mid).lerp(low, Math.min(1, -y * 1.6));
    cols.push(c.r, c.g, c.b);
  }
  roomGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  add(roomGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }), () => {});
  const keyTint = new THREE.Color('#fff8f0').lerp(new THREE.Color('#ffe9d2'), warmth);
  const panel = (w, h, intensity, tint, pos, look = [0, 2, 0]) => add(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(tint).multiplyScalar(intensity), side: THREE.DoubleSide }),
    (m) => { m.position.set(...pos); m.lookAt(...look); },
  );
  panel(7, 9, 7.5, keyTint, [-11, 7, 11]);                 // key: a big softbox, front left, high
  panel(9, 7, 1.8, '#f7f5f2', [13, 3, 9]);                   // fill: broad and dim, front right
  panel(14, 14, 2.6, '#fbfaf8', [0, 18, 0], [0, 0, 0]);      // overhead scrim
  panel(1.6, 12, 6.0, '#f3f6fa', [-12, 6, -10]);             // rim strip, back left
  panel(1.6, 12, 5.0, '#f3f6fa', [12, 6, -10]);              // rim strip, back right
  panel(16, 3, 1.4, '#f4f1ec', [0, 0.5, 16]);                // a low white sweep behind the camera: hems and undersides
  // dark flags at the sides: polished metal and satin need a dark edge to show their form
  for (const x of [-16, 16]) {
    add(new THREE.PlaneGeometry(6, 14), new THREE.MeshBasicMaterial({ color: 0x1a1918, side: THREE.DoubleSide }),
      (m) => { m.position.set(x, 4, 2); m.lookAt(0, 4, 2); });
  }
  const rt = pmrem.fromScene(env, 0.02);
  for (const g of geos) g.dispose();
  for (const m of mats) m.dispose();
  pmrem.dispose();
  return rt;
}

/**
 * The seamless backdrop: a floor that curves up into a round wall (a cyclorama all the way
 * round, so every camera yaw sees the same studio), shaded without lights: the floor colour near
 * the figure, rising into the wall colour through the curve, darker towards the top and the far
 * floor, and a soft vignette in screen space. Drawn first, never writes depth.
 * Returns { mesh, setColours(wallHex, floorHex), setResolution(w, h), dispose }.
 */
export function makeBackdrop(THREE, { floorRadius = 760, curveRadius = 420, height = 1600 } = {}) {
  const pts = [];
  pts.push(new THREE.Vector2(0.01, 0));
  for (let i = 0; i <= 8; i++) pts.push(new THREE.Vector2((floorRadius * i) / 8, 0));
  for (let i = 1; i <= 16; i++) {
    const a = (i / 16) * (Math.PI / 2);
    pts.push(new THREE.Vector2(floorRadius + curveRadius * Math.sin(a), curveRadius - curveRadius * Math.cos(a)));
  }
  for (let i = 1; i <= 6; i++) pts.push(new THREE.Vector2(floorRadius + curveRadius, curveRadius + ((height - curveRadius) * i) / 6));
  const geo = new THREE.LatheGeometry(pts, 96);
  const uniforms = {
    wallCol: { value: new THREE.Color('#E3DED7') },
    floorCol: { value: new THREE.Color('#D3CCC2') },
    res: { value: new THREE.Vector2(800, 1200) },
    vignette: { value: 0.06 },
    flat_: { value: 0 },
    curveTop: { value: curveRadius * 1.1 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
    vertexShader: `
      varying vec3 vW;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `
      uniform vec3 wallCol; uniform vec3 floorCol; uniform vec2 res; uniform float vignette; uniform float curveTop; uniform float flat_;
      varying vec3 vW;
      void main() {
        float r = length(vW.xz);
        // floor -> wall through the curve; the wall darkens gently with height
        float t = smoothstep(0.0, curveTop, vW.y);
        vec3 col = mix(floorCol, wallCol, t);
        col *= 1.0 - 0.03 * smoothstep(curveTop, curveTop * 4.0, vW.y);
        // a pool of light on the floor round the figure, the far floor a little deeper
        col *= mix(1.04, 0.9, smoothstep(80.0, 700.0, r) * (1.0 - t));
        vec2 q = gl_FragCoord.xy / res - 0.5;
        col *= 1.0 - vignette * smoothstep(0.18, 0.75, dot(q, q) * 2.0);
        gl_FragColor = vec4(mix(col, wallCol, flat_), 1.0); // flat_: one even colour, for a picture set on a page of that colour
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'backdrop';
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;
  return {
    mesh,
    setColours(wallHex, floorHex) { uniforms.wallCol.value.set(wallHex); uniforms.floorCol.value.set(floorHex); },
    getColours() { return [`#${uniforms.wallCol.value.getHexString()}`, `#${uniforms.floorCol.value.getHexString()}`]; },
    setFlat(on) { uniforms.flat_.value = on ? 1 : 0; },
    setResolution(w, h) { uniforms.res.value.set(w, h); },
    dispose() { geo.dispose(); mat.dispose(); },
  };
}

/** The calm studio tones: [wall, floor] per name. 'stone' is the default stage. */
export const BACKDROPS = Object.freeze({
  stone: Object.freeze(['#EFE7DA', '#DED2BF']),   // warm cream: dark and mid cloth
  greige: Object.freeze(['#E0D4C1', '#CBBBA2']),  // a deeper parchment: ivory, bone and champagne read on it
  fog: Object.freeze(['#E6DFD4', '#D3C9BA']),     // the palest linen: silver and black
  taupe: Object.freeze(['#CDBDA6', '#B5A48B']),   // a mid sand: pale cloth and metal accents
});
