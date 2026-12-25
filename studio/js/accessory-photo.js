// The photograph of one accessory (accessories.js) on warm paper, taken on a table of its own: its own scene, lights and camera
// with the stage's renderer, so nothing on the stage moves. A real studio lamp is wide, so its shadows are soft: the picture is
// taken several times with the lamp a little further along, and the shots are laid over each other.

const { PI, cos, sin, sqrt, tan, max, min, round } = Math;
/** The paper: its middle and its edge, the stage's own ground. */
export const GROUND = Object.freeze(["#F8F0E2", "#EDE1CE"]);
const SHADE = "#7c5c40"; // the shadow on the paper: a warm brown, never grey

function ground(T, paper) {
  if (typeof paper === "string") return new T.Color(paper);
  const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d"), r = g.createRadialGradient(256, 236, 60, 256, 236, 400); r.addColorStop(0, paper[0]); r.addColorStop(1, paper[1]); g.fillStyle = r; g.fillRect(0, 0, 512, 512);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
/** The way the camera looks: yaw degrees round to the right, pitch degrees down. */
const from = (yaw, pitch) => { const a = (yaw * PI) / 180, b = (pitch * PI) / 180; return [sin(a) * cos(b), sin(b), cos(a) * cos(b)]; };

/**
 * group: the meshes, standing on y = 0 (or hanging on the wall z = 0); view: { yaw, pitch, roll, fov, fill, wall, aim, span }: fill is how much of
 * the picture it takes, aim and span (cm) frame a part of it instead. renderer, env: the stage's. Gives { url }.
 */
export function photograph(THREE, { renderer, env, group, view = {}, size = 600, supersample = 2, paper = GROUND, type = "image/webp", quality = 0.9, shots = 0 }) {
  const T = THREE, scene = new T.Scene(), { yaw = 0, pitch = 40, roll = 0, fov = 20, fill = 0.86, wall = false, exposure = 1 } = view; scene.background = ground(T, paper); scene.environment = env; scene.environmentIntensity = 0.72;
  scene.add(group); group.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(group), mid = box.getCenter(new T.Vector3()), R = max(4, box.getSize(new T.Vector3()).length() / 2);
  const sheet = new T.Mesh(new T.PlaneGeometry(R * 40, R * 40), new T.ShadowMaterial({ color: SHADE, opacity: 0.4, depthWrite: false })); if (wall) sheet.position.set(0, 0, 0); else sheet.rotation.x = -PI / 2; sheet.receiveShadow = true; sheet.renderOrder = -1; scene.add(sheet);
  // the lamp, high on the left, and the light of the room from all round: both throw shadows; a cool edge from behind does not
  const lamp = new T.DirectionalLight(0xfff6ea, 1.12), room = new T.DirectionalLight(0xfbf7f0, 0.68), edge = new T.DirectionalLight(0xf3f5f8, 0.5);
  for (const l of [lamp, room]) { l.castShadow = true; l.shadow.mapSize.setScalar(l === lamp ? 768 : 384); const c = l.shadow.camera; c.left = c.bottom = -R * 1.15; c.right = c.top = R * 1.15; c.near = R; c.far = R * 7; l.shadow.bias = -0.0006; l.shadow.normalBias = R * 0.004; l.shadow.radius = l === lamp ? 5 : 8; l.target.position.copy(mid); scene.add(l, l.target); }
  edge.position.copy(mid).add(new T.Vector3(1.2, 1.1, -1.4).multiplyScalar(R)); edge.target.position.copy(mid); scene.add(edge, edge.target);
  const cam = new T.PerspectiveCamera(fov, 1, 1, 4000), dir = new T.Vector3(...from(yaw, pitch)), up = new T.Vector3(0, 1, 0); if (pitch > 80) up.set(-sin((yaw * PI) / 180), 0, -cos((yaw * PI) / 180)); up.applyAxisAngle(dir, (roll * PI) / 180); cam.up.copy(up);
  const look = (at, d) => { cam.position.copy(at).addScaledVector(dir, d); cam.lookAt(at); cam.near = max(0.5, d - R * 4); cam.far = d + R * 30; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); };
  const k = tan((fov * PI) / 360); let at = mid.clone(), d;
  if (view.span) { at = new T.Vector3(...view.aim); d = view.span / 2 / k; look(at, d); } else {
    // fit: the outline of what is there, in the middle of the picture
    const pts = []; group.traverse((m) => { if (!m.isMesh) return; const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i += max(1, Math.floor(P.count / 4000))) pts.push(new T.Vector3().fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld)); });
    d = R / k; const v = new T.Vector3(); for (let i = 0; i < 5; i++) { look(at, d); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of pts) { v.copy(p).project(cam); x0 = min(x0, v.x); x1 = max(x1, v.x); y0 = min(y0, v.y); y1 = max(y1, v.y); } const e = cam.matrixWorld.elements, half = d * k; at.addScaledVector(new T.Vector3(e[0], e[1], e[2]), ((x0 + x1) / 2) * half).addScaledVector(new T.Vector3(e[4], e[5], e[6]), ((y0 + y1) / 2) * half); d *= max(x1 - x0, y1 - y0) / 2 / fill; } look(at, d);
  }
  const was = { pr: renderer.getPixelRatio(), size: renderer.getSize(new T.Vector2()), exposure: renderer.toneMappingExposure, target: renderer.getRenderTarget() }, px = round(size * supersample), sum = new Float32Array(px * px * 3);
  const read = document.createElement("canvas"); read.width = read.height = px; const g = read.getContext("2d", { willReadFrequently: true });
  try {
    renderer.setRenderTarget(null); renderer.setPixelRatio(1); renderer.setSize(px, px, false); renderer.toneMappingExposure = exposure * (wall ? 1.12 : 1.04);
    const base = wall ? [-0.42, 0.72, 0.95] : [-0.62, 1.05, 0.42], a = new T.Vector3(...base).normalize(), s1 = new T.Vector3().crossVectors(a, new T.Vector3(0, 1, 0)).normalize(), s2 = new T.Vector3().crossVectors(a, s1), out = wall ? new T.Vector3(0, 0, 1) : new T.Vector3(0, 1, 0), o1 = wall ? new T.Vector3(1, 0, 0) : new T.Vector3(1, 0, 0), o2 = new T.Vector3().crossVectors(out, o1), p = new T.Vector3();
    let N = shots || 24, first = 0;
    for (let n = 0; n < N; n++) {
      const t = n * 2.399963, r = sqrt((n + 0.5) / N); p.copy(a).addScaledVector(s1, cos(t) * r * 0.24).addScaledVector(s2, sin(t) * r * 0.24).normalize(); lamp.position.copy(mid).addScaledVector(p, R * 4);
      const z = 1 - 0.5 * ((n + 0.5) / N), q = sqrt(1 - z * z), b = t * 1.7; p.set(0, 0, 0).addScaledVector(out, z).addScaledVector(o1, cos(b) * q).addScaledVector(o2, sin(b) * q); room.position.copy(mid).addScaledVector(p, R * 4);
      cam.setViewOffset(px, px, ((n * 0.754877) % 1) - 0.5, ((n * 0.569840) % 1) - 0.5, px, px); renderer.render(scene, cam); // (moved by part of a pixel each time: clean edges)
      g.drawImage(renderer.domElement, 0, 0); const D = g.getImageData(0, 0, px, px).data; for (let i = 0, j = 0; i < D.length; i += 4) { sum[j++] += D[i]; sum[j++] += D[i + 1]; sum[j++] += D[i + 2]; }
      // (no graphics card: as many shots as fit in about a second, not a frozen page)
      if (!shots && n === 1) N = max(6, min(24, round(1100 / (performance.now() - first)))); if (n === 0) first = performance.now();
    }
    const img = g.createImageData(px, px); for (let i = 0, j = 0; i < img.data.length; i += 4) { for (let c = 0; c < 3; c++) img.data[i + c] = round(sum[j++] / N); img.data[i + 3] = 255; } g.putImageData(img, 0, 0);
    let c = read; while (c.width > size) { const w = max(size, round(c.width / 2)), h = document.createElement("canvas"); h.width = h.height = w; const q = h.getContext("2d"); q.imageSmoothingQuality = "high"; q.drawImage(c, 0, 0, w, w); c = h; }
    const url = c.toDataURL(type, quality); return { url: type === "image/webp" && !url.startsWith("data:image/webp") ? c.toDataURL("image/jpeg", quality) : url };
  } finally {
    renderer.setRenderTarget(was.target); renderer.setPixelRatio(was.pr); renderer.setSize(was.size.x, was.size.y, false); renderer.toneMappingExposure = was.exposure;
    scene.remove(group); if (scene.background.isTexture) scene.background.dispose(); sheet.geometry.dispose(); sheet.material.dispose(); for (const l of [lamp, room]) l.shadow.dispose?.(), l.dispose?.();
  }
}
