import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';

const V = (a) => new THREE.Vector3(...a);
const rad = THREE.MathUtils.degToRad;
const toShape = ({ outline, holes = [] }) => {
  const s = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  s.holes = holes.map((h) => new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  return s;
};
const PLANES = {
  xy: new THREE.Matrix4(),
  xz: new THREE.Matrix4().makeBasis(V([1, 0, 0]), V([0, 0, 1]), V([0, -1, 0])),
  yz: new THREE.Matrix4().makeBasis(V([0, 1, 0]), V([0, 0, 1]), V([1, 0, 0])),
};
const frameMatrix = ({ origin, z, x }) => {
  const Z = V(z), X = V(x);
  return new THREE.Matrix4().makeBasis(X, Z.clone().cross(X), Z).setPosition(V(origin));
};

// The wavy layer you see on a cut edge of cardboard
let flutes;
const fluteTexture = () => {
  if (flutes) return flutes;
  const c = document.createElement('canvas');
  c.width = 64; c.height = 32;
  const g = c.getContext('2d');
  g.fillStyle = '#8d6a42'; g.fillRect(0, 0, 64, 32);
  g.strokeStyle = '#e6c698'; g.lineWidth = 5;
  g.beginPath();
  for (let x = -4; x <= 68; x += 2) g.lineTo(x, 16 + 11 * Math.cos((x / 64) * Math.PI * 2));
  g.stroke();
  g.fillStyle = '#d8b27f'; g.fillRect(0, 0, 64, 4); g.fillRect(0, 28, 64, 4);
  flutes = new THREE.CanvasTexture(c);
  flutes.wrapS = flutes.wrapT = THREE.RepeatWrapping;
  flutes.repeat.set(1 / 7, 1 / 3);
  flutes.colorSpace = THREE.SRGBColorSpace;
  return flutes;
};

function buildPart(p) {
  const group = new THREE.Group();
  const surface = new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.9, side: p.paper || p.lathe || p.tube ? THREE.DoubleSide : THREE.FrontSide });
  const add = (geometry, material = surface) => {
    const m = new THREE.Mesh(geometry, material);
    m.castShadow = !p.glass; m.receiveShadow = true;
    group.add(m);
    return m;
  };
  if (p.glass) Object.assign(surface, { transparent: true, opacity: 0.38, roughness: 0.15, depthWrite: false });

  if (p.rod) {
    const a = V(p.rod.from), b = V(p.rod.to);
    if (p.rod.dome) {
      b.lerp(a, p.rod.r / a.distanceTo(b));
      add(new THREE.SphereGeometry(p.rod.r, 20, 14)).position.copy(b);
    }
    const long = a.distanceTo(b);
    const place = (m, at) => { m.quaternion.setFromUnitVectors(V([0, 1, 0]), b.clone().sub(a).normalize()); m.position.copy(at); };
    place(add(new THREE.CylinderGeometry(p.rod.r, p.rod.r, long, 20)), a.clone().lerp(b, 0.5));
  } else if (p.tube) {
    const { r, inner, length } = p.tube;
    const pts = [[inner, 0], [r, 0], [r, length], [inner, length], [inner, 0]].map((q) => new THREE.Vector2(...q));
    add(new THREE.LatheGeometry(pts, 32).rotateX(Math.PI / 2));
  } else if (p.lathe) {
    const x = p.lathe.axis === 'x';
    let g = new THREE.LatheGeometry(p.lathe.points.map(([a, b]) => (x ? new THREE.Vector2(b, a) : new THREE.Vector2(a, b))), 48);
    g = x ? g.rotateZ(-Math.PI / 2) : g.rotateX(Math.PI / 2);
    if (p.lathe.sharp) { g = g.toNonIndexed(); g.computeVertexNormals(); }
    add(g);
  } else if (p.pieces) {
    for (const outline of p.pieces) {
      const g = new THREE.ExtrudeGeometry(toShape({ outline }), { depth: p.thick, bevelEnabled: false });
      const at = g.attributes.position;
      for (let i = 0; i < at.count; i++) at.setZ(i, at.getZ(i) + p.lift(at.getY(i)));
      g.computeVertexNormals();
      add(g);
    }
  } else {
    const from = p.from ?? 0, turn = PLANES[p.plane ?? 'xy'];
    const edge = p.paper || p.wood ? surface : new THREE.MeshStandardMaterial({ map: fluteTexture(), roughness: 1 });
    add(new THREE.ExtrudeGeometry(toShape(p), { depth: p.thick, bevelEnabled: false }).translate(0, 0, from).applyMatrix4(turn), [surface, edge]);
    for (const e of p.extra ?? []) {
      add(new THREE.ExtrudeGeometry(toShape(e), { depth: e.thick, bevelEnabled: false }).translate(0, 0, e.from ?? 0).applyMatrix4(PLANES[e.plane ?? 'xy']), [surface, edge]);
    }
    const back = p.face === 'back';
    (p.decals ?? []).forEach((d, i) => {
      const ink = new THREE.MeshStandardMaterial({ color: d.color, roughness: 0.9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 - i / 4, polygonOffsetUnits: -2 - i });
      const lift = 0.04 + Math.min(i, 5) * 0.03;
      const m = add(new THREE.ShapeGeometry(toShape(d)).translate(0, 0, back ? from - lift : from + p.thick + lift).applyMatrix4(turn), ink);
      m.castShadow = false; m.renderOrder = i + 1;
    });
  }
  return group;
}

export class Viewer {
  constructor(el, craft, { fov = 26 } = {}) {
    this.el = el; this.craft = craft;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    el.prepend(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#cdbb9f', 2.3));
    const sun = new THREE.DirectionalLight('#fff3de', 2.6);
    sun.position.set(-120, -230, 440); sun.target.position.set(30, 0, 40);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -260, right: 260, top: 260, bottom: -260, near: 50, far: 900 });
    sun.shadow.normalBias = 0.8; sun.shadow.radius = 4;
    this.scene.add(sun, sun.target);
    this.ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.ShadowMaterial({ opacity: 0.22 }));
    this.ground.receiveShadow = true; this.ground.position.z = -0.1;
    this.scene.add(this.ground);

    this.camera = new THREE.PerspectiveCamera(fov, 1, 20, 4000);
    this.camera.up.set(0, 0, 1);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    Object.assign(this.controls, { enableZoom: false, enablePan: false, enableDamping: false, minPolarAngle: 0.15, maxPolarAngle: 2.1 });
    // Sideways drags turn the model, and up or down still scrolls the page
    this.renderer.domElement.style.touchAction = 'pan-y';
    this.controls.addEventListener('change', () => this.draw());

    this.parts = {};
    for (const [id, name] of Object.entries(craft.uses)) {
      const holder = new THREE.Group();
      holder.matrixAutoUpdate = false;
      holder.add(buildPart(craft.parts[name]));
      this.parts[id] = holder;
      this.scene.add(holder);
    }
    this.water = Object.values(craft.water ?? {}).map((w) => {
      const g = new THREE.CylinderGeometry(w.r(w.to), w.r(w.from), w.to - w.from, 40).rotateX(Math.PI / 2).translate(0, 0, (w.from + w.to) / 2);
      const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#2f95c2', transparent: true, opacity: 0.72, roughness: 0.1, depthWrite: false }));
      this.parts[w.in].add(mesh);
      return { mesh, when: w.when };
    });
    this.wet = true;
    this.offsets = {};
    this.pose = { ...craft.rest };
    this.setPose(this.pose);
    this.look(craft.view, true);

    this.resizer = new ResizeObserver(() => this.resize());
    this.resizer.observe(el);
    this.resize();
  }

  setPose(pose) {
    Object.assign(this.pose, pose);
    const world = {}, { craft } = this;
    const frames = (id) => craft.parts[craft.uses[id]].frames;
    for (const [parent, at, child, on, motion] of craft.joints) {
      const m = parent
        ? (world[parent] ??= new THREE.Matrix4()).clone().multiply(frameMatrix(frames(parent)[at]))
        : frameMatrix(at);
      if (motion?.turn) m.multiply(new THREE.Matrix4().makeRotationZ(rad(motion.turn(this.pose))));
      if (motion?.slide) m.multiply(new THREE.Matrix4().makeTranslation(0, 0, motion.slide(this.pose)));
      world[child] = m.multiply(frameMatrix(frames(child)[on]).invert());
    }
    this.world = world;
    this.place();
  }

  place() {
    for (const [id, holder] of Object.entries(this.parts)) {
      holder.matrix.copy(this.world[id] ?? new THREE.Matrix4());
      const o = this.offsets[id];
      if (o) holder.matrix.premultiply(new THREE.Matrix4().makeTranslation(...o));
      holder.matrixWorldNeedsUpdate = true;
    }
    for (const w of this.water) w.mesh.visible = this.wet && (!w.when || !!w.when(this.pose));
    this.draw();
  }

  show(ids) {
    for (const [id, holder] of Object.entries(this.parts)) holder.visible = ids === 'all' || ids.includes(id);
    this.draw();
  }

  // The ball around the visible parts, in their finished places
  fit(from, room = 1.06) {
    const kept = this.offsets;
    this.offsets = {}; this.place();
    this.scene.updateMatrixWorld(true);
    const box = new THREE.Box3();
    for (const holder of Object.values(this.parts)) if (holder.visible) box.expandByObject(holder, true);
    this.offsets = kept; this.place();
    const size = box.getSize(new THREE.Vector3());
    return { from, at: box.getCenter(new THREE.Vector3()).toArray(), radius: Math.max(24, (size.length() / 2) * room), floor: box.min.z };
  }

  look(view, now = false) {
    this.ground.position.z = (view.floor ?? 0) - 0.1;
    this.ground.visible = view.from[1] > 0;
    this.goal = { az: view.from[0], el: view.from[1], at: V(view.at), radius: view.radius };
    const c = this.current;
    if (!c || now) this.current = { ...this.goal, at: this.goal.at.clone() };
    else {
      // Start from wherever the person has turned the model to
      const d = this.camera.position.clone().sub(this.controls.target);
      c.el = 90 - THREE.MathUtils.radToDeg(d.angleTo(V([0, 0, 1])));
      c.az = THREE.MathUtils.radToDeg(Math.atan2(d.x, -d.y));
      c.radius = d.length() * this.reach;
      c.az += Math.round((this.goal.az - c.az) / 360) * 360;
    }
    this.applyLook();
  }

  get reach() {
    const half = Math.tan(rad(this.camera.fov / 2));
    return Math.sin(Math.atan(half * Math.min(1, this.camera.aspect)));
  }

  applyLook() {
    const { az, el, at, radius } = this.current, d = radius / this.reach;
    this.controls.target.copy(at);
    this.camera.position.set(
      at.x + d * Math.sin(rad(az)) * Math.cos(rad(el)),
      at.y - d * Math.cos(rad(az)) * Math.cos(rad(el)),
      at.z + d * Math.sin(rad(el)));
    this.controls.update();
    this.draw();
  }

  // Move part of the way to the new view. k runs from 0 to 1
  blend(k) {
    const { current: c, goal: g } = this;
    const start = (this.start ??= { ...c, at: c.at.clone() });
    for (const key of ['az', 'el', 'radius']) c[key] = start[key] + (g[key] - start[key]) * k;
    c.at.lerpVectors(start.at, g.at, k);
    if (k >= 1) this.start = null;
    this.applyLook();
  }

  // Slide the view sideways, to keep up with something that moves
  shift(dx) {
    this.goal.at.x += dx;
    if (this.start) return;
    this.current.at.x += dx;
    this.controls.target.x += dx;
    this.camera.position.x += dx;
    this.controls.update();
    this.draw();
  }

  zoom(by) {
    const t = this.controls.target, d = this.camera.position.clone().sub(t);
    const r = THREE.MathUtils.clamp((d.length() * by * this.reach), 20, 320);
    this.current.radius = this.goal.radius = r;
    this.camera.position.copy(t).add(d.setLength(r / this.reach));
    this.controls.update();
    this.draw();
  }

  resize() {
    const { clientWidth: w, clientHeight: h } = this.el;
    if (!w || !h) return;
    const before = this.sized ? this.camera.position.distanceTo(this.controls.target) * this.reach : null;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (before) {
      const d = this.camera.position.clone().sub(this.controls.target).setLength(before / this.reach);
      this.camera.position.copy(this.controls.target).add(d);
      this.controls.update();
    } else this.applyLook();
    this.sized = true;
    this.draw();
  }

  draw() {
    if (this.queued) return;
    this.queued = requestAnimationFrame(() => { this.queued = 0; this.renderer.render(this.scene, this.camera); });
  }
}

export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const ease = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);

// Calls step(seconds since last frame) while the element is on screen
export function whileVisible(el, step) {
  let on = false, last = 0;
  const tick = (t) => {
    if (!on) return;
    step(Math.min(0.05, (t - last) / 1000)); last = t;
    requestAnimationFrame(tick);
  };
  new IntersectionObserver(([e]) => {
    const was = on; on = e.isIntersecting;
    if (on && !was) requestAnimationFrame((t) => { last = t; tick(t); });
  }).observe(el);
}
