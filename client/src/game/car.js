import * as THREE from "three";
import { paint, standard } from "./draw.js";
import { NUMBERS, PAINT, TRIM } from "./livery.js";

// One race car, about 5.5 metres long, nose towards +z. Made of simple shapes: "loft" pulls a skin
// over a row of slices, like the frames of a boat.
// rows: [z, width, height, centre height, squareness]
const loft = (rows, x = 0) => {
  const n = 28,
    p = [],
    ix = [];
  rows.forEach(([z, w, h, y, e = 2.6, dx = 0]) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * Math.PI,
        c = Math.cos(a),
        s = Math.sin(a);
      p.push(
        x + dx + (Math.sign(c) * Math.abs(c) ** (2 / e) * w) / 2,
        y + (Math.sign(s) * Math.abs(s) ** (2 / e) * h) / 2,
        z,
      );
    }
  });
  for (let r = 0; r < rows.length - 1; r++)
    for (let i = 0; i < n; i++) {
      const a = r * n + i,
        b = r * n + ((i + 1) % n);
      ix.push(a, b, a + n, b, b + n, a + n);
    }
  for (const r of [0, rows.length - 1]) {
    const c = p.length / 3;
    p.push(x + (rows[r][5] || 0), rows[r][3], rows[r][0]);
    for (let i = 0; i < n; i++) {
      const a = r * n + i,
        b = r * n + ((i + 1) % n);
      r ? ix.push(a, b, c) : ix.push(b, a, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
};
const carbon = standard({ color: "#15181c", roughness: 0.45, metalness: 0.3 }),
  rubber = standard({ color: "#101113", roughness: 0.85 });
const tyreSide = paint(256, 256, (g, w) => {
  g.fillStyle = "#111214";
  g.fillRect(0, 0, w, w);
  g.translate(w / 2, w / 2);
  g.strokeStyle = "#ffc812";
  g.lineWidth = 9;
  for (const a of [0.3, Math.PI + 0.3]) {
    g.beginPath();
    g.arc(0, 0, 100, a, a + 2.2);
    g.stroke();
  }
  g.fillStyle = "#23272c";
  g.beginPath();
  g.arc(0, 0, 78, 0, 7);
  g.fill();
  g.fillStyle = "#6f7881";
  for (let i = 0; i < 9; i++) {
    g.rotate((2 * Math.PI) / 9);
    g.fillRect(-4, 12, 8, 62);
  }
  g.beginPath();
  g.arc(0, 0, 15, 0, 7);
  g.fill();
});
const sideMat = standard({ map: tyreSide, roughness: 0.6 });
// i: which of the five cars. Returns the moving parts.
export const makeCar = (scene, i) => {
  const g = new THREE.Group(),
    b = new THREE.Group();
  g.add(b);
  const body = new THREE.MeshPhysicalMaterial({
      color: PAINT[i],
      roughness: 0.34,
      metalness: 0.12,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
    }),
    trim = new THREE.MeshPhysicalMaterial({
      color: TRIM[i],
      roughness: 0.35,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
    });
  const add = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, rz);
      m.castShadow = true;
      b.add(m);
      return m;
    },
    box = (w, h, l) => new THREE.BoxGeometry(w, h, l);
  add(
    loft([
      [2.95, 0.16, 0.08, 0.24],
      [2.75, 0.24, 0.14, 0.25],
      [2.2, 0.34, 0.23, 0.31],
      [1.5, 0.46, 0.34, 0.39],
      [0.95, 0.6, 0.44, 0.44],
      [0.55, 0.72, 0.5, 0.46],
    ]),
    body,
  );
  add(
    loft([
      [0.55, 0.72, 0.5, 0.46],
      [0.1, 0.8, 0.5, 0.46],
      [-0.35, 0.8, 0.52, 0.47],
    ]),
    body,
  );
  add(
    loft([
      [-0.28, 0.5, 0.5, 0.5, 2.4],
      [-0.42, 0.46, 0.86, 0.64, 2.4],
      [-0.7, 0.42, 0.88, 0.66, 2.3],
      [-1.2, 0.34, 0.74, 0.6, 2.3],
      [-1.9, 0.22, 0.46, 0.5, 2.3],
      [-2.35, 0.14, 0.22, 0.42, 2.3],
    ]),
    body,
  );
  add(box(0.025, 0.34, 1.1), trim, 0, 0.92, -1.35, -0.22); // fin
  for (const d of [-1, 1]) {
    add(
      loft(
        [
          [0.72, 0.4, 0.3, 0.42, 4],
          [0.55, 0.56, 0.42, 0.42, 4],
          [-0.1, 0.62, 0.44, 0.4, 3.4],
          [-0.9, 0.5, 0.36, 0.35, 3],
          [-1.6, 0.26, 0.2, 0.28, 2.6],
          [-2, 0.12, 0.1, 0.24, 2.4],
        ],
        d * 0.6,
      ),
      body,
    );
    add(
      loft(
        [
          [0.735, 0.34, 0.24, 0.42, 4],
          [0.7, 0.34, 0.24, 0.42, 4],
        ],
        d * 0.6,
      ),
      carbon,
    );
    add(
      loft(
        [
          [0.4, 0.05, 0.1, 0.5, 3],
          [-0.2, 0.05, 0.13, 0.48, 3],
          [-1, 0.04, 0.08, 0.43, 3],
        ],
        d * 0.905,
      ),
      trim,
    );
    add(box(0.03, 0.3, 0.62), body, d * 0.99, 0.2, 2.62);
    add(box(0.035, 0.62, 0.62), body, d * 0.68, 0.82, -2.36);
    add(box(0.18, 0.09, 0.06), body, d * 0.52, 0.82, 0.72);
    add(box(0.16, 0.02, 0.03), carbon, d * 0.42, 0.76, 0.7);
    for (const [z, y, l] of [
      [1.75, 0.42, 0.62],
      [1.95, 0.3, 0.62],
      [1.55, 0.3, 0.62],
      [-1.55, 0.42, 0.66],
      [-1.8, 0.3, 0.66],
      [-1.35, 0.3, 0.66],
    ])
      add(box(l, 0.028, 0.05), carbon, d * 0.46, y, z, 0, 0, d * 0.08);
  }
  add(box(1.5, 0.05, 3.3), carbon, 0, 0.1, -0.25);
  add(box(1.1, 0.2, 0.5), carbon, 0, 0.2, -2.15, 0.3);
  add(box(1.98, 0.03, 0.3), carbon, 0, 0.13, 2.76, 0.06);
  add(box(1.96, 0.03, 0.2), body, 0, 0.19, 2.56, 0.28);
  add(box(1.94, 0.03, 0.16), trim, 0, 0.26, 2.42, 0.45);
  add(box(1.34, 0.045, 0.36), body, 0, 1.06, -2.36, 0.2);
  add(box(1.34, 0.035, 0.2), trim, 0, 1.17, -2.57, 0.75);
  add(box(1.3, 0.04, 0.22), carbon, 0, 0.5, -2.4, 0.1);
  add(box(0.06, 0.62, 0.2), carbon, 0, 0.75, -2.25, 0.1);
  // driver
  add(
    loft([
      [0.48, 0.5, 0.03, 0.705],
      [0.05, 0.54, 0.03, 0.72],
      [-0.28, 0.46, 0.03, 0.74],
    ]),
    carbon,
  );
  add(new THREE.SphereGeometry(0.155, 24, 18), trim, 0, 0.8, 0.02);
  add(
    new THREE.SphereGeometry(
      0.158,
      24,
      8,
      Math.PI * 0.12,
      Math.PI * 0.76,
      Math.PI * 0.4,
      Math.PI * 0.17,
    ),
    standard({ color: "#0a0c10", roughness: 0.08, metalness: 0.8 }),
    0,
    0.8,
    0.02,
  );
  add(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(
        [
          [-0.34, 0.74, -0.34],
          [-0.35, 0.93, -0.05],
          [-0.25, 0.98, 0.3],
          [0, 0.99, 0.46],
          [0.25, 0.98, 0.3],
          [0.35, 0.93, -0.05],
          [0.34, 0.74, -0.34],
        ].map((q) => new THREE.Vector3(...q)),
      ),
      36,
      0.032,
      10,
    ),
    carbon,
  );
  add(new THREE.CylinderGeometry(0.025, 0.035, 0.34, 10), carbon, 0, 0.85, 0.55, 0.5);
  // numbers
  const num = paint(128, 128, (c, w) => {
      c.clearRect(0, 0, w, w);
      c.fillStyle = TRIM[i];
      c.font = "800 104px Saira,Arial";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(NUMBERS[i], w / 2, w / 2 + 6);
    }),
    nm = new THREE.MeshStandardMaterial({
      map: num,
      transparent: true,
      roughness: 0.4,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    });
  const nose = add(
    new THREE.PlaneGeometry(0.3, 0.3).rotateX(-Math.PI / 2).rotateY(Math.PI),
    nm,
    0,
    0.592,
    1.62,
    0.17,
  );
  nose.castShadow = false;
  for (const d of [-1, 1])
    add(
      new THREE.PlaneGeometry(0.42, 0.42),
      nm,
      d * 0.69,
      0.82 + 0.02,
      -2.36,
      0,
      (d * Math.PI) / 2,
    ).castShadow = false;
  const rain = add(
    box(0.16, 0.16, 0.04),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 0.08, 0.05) }),
    0,
    0.42,
    -2.5,
  );
  rain.castShadow = false;
  const wheels = [];
  for (const [x, z, w] of [
    [0.86, 1.75, 0.34],
    [-0.86, 1.75, 0.34],
    [0.84, -1.6, 0.44],
    [-0.84, -1.6, 0.44],
  ]) {
    const piv = new THREE.Group(),
      sp = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, w, 36).rotateZ(Math.PI / 2), [
        rubber,
        sideMat,
        sideMat,
      ]);
    sp.castShadow = true;
    piv.position.set(x, 0.36, z);
    piv.add(sp);
    g.add(piv);
    wheels.push({ steer: piv, spin: sp, isFront: z > 0 });
  }
  g.traverse((o) => {
    if (o.isMesh) o.receiveShadow = o.material !== nm;
  });
  scene.add(g);
  return { group: g, body: b, wheels, rain };
};
