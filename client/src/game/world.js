import * as THREE from "three";
import { addBand, standard } from "./draw.js";
import {
  asphalt,
  checkers,
  crowd,
  gantrySign,
  kerb,
  safetyNet,
  sponsorWall,
  windows,
} from "./surfaces.js";
import { FINISH, GRID, HALF_WIDTH, ROAD_END, ROAD_START, at, roadPoints } from "./track.js";

const SIDES = [-1, 1];
const WALL = 14;
const STANDS = [
  [-50, 76],
  [330, 430],
  [FINISH - 110, FINISH + 90],
];
const LAMP_EVERY = 36;
const BUILDINGS = 330;
const LIGHT_OFF = "#2a0c0a";

const lampMaterial = () => new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.7, 4.1) });

const addRoad = (scene) => {
  const start = ROAD_START;
  const end = ROAD_END - 4;
  const strip = (from, to, repeat, material, more) =>
    addBand(scene, { from, to, start, end, repeat, material, ...more });

  strip(
    [-HALF_WIDTH, 0],
    [HALF_WIDTH, 0],
    [1, LAMP_EVERY],
    standard({ map: asphalt, roughness: 0.46, envMapIntensity: 0.45 }),
  );
  for (const d of SIDES) {
    const edge = d * (HALF_WIDTH + 1.5);
    strip([d * HALF_WIDTH, 0.02], [edge, 0.1], [1, 4], standard({ map: kerb, roughness: 0.5 }));
    strip([edge, 0.02], [d * WALL, 0.02], [1, 20], standard({ color: "#235c46", roughness: 0.8 }));
    strip([d * WALL, 0.02], [d * 70, -2.5], [1, 20], standard({ color: "#0f1c22" }));

    const sponsors = sponsorWall(d);
    strip(
      [d * WALL, 0],
      [d * (WALL + 0.02), 1.15],
      [1, 44],
      standard({
        map: sponsors,
        roughness: 0.55,
        emissive: "#fff",
        emissiveMap: sponsors,
        emissiveIntensity: 0.1,
      }),
      { isLying: true },
    );
    strip(
      [d * (WALL + 0.05), 1.15],
      [d * (WALL + 0.05), 3.8],
      [5, 0.55],
      new THREE.MeshBasicMaterial({
        map: safetyNet,
        transparent: true,
        depthWrite: false,
        opacity: 0.42,
      }),
      { isShaded: false },
    );
  }

  // the finish line, and the boxes on the starting grid
  addBand(scene, {
    from: [-HALF_WIDTH, 0.015],
    to: [HALF_WIDTH, 0.015],
    start: FINISH - 2,
    end: FINISH + 2,
    repeat: [1.8, 4],
    material: standard({
      map: checkers,
      roughness: 0.5,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  });
  const line = new THREE.MeshBasicMaterial({ color: "#9aa2aa" });
  for (const box of GRID) {
    for (const [width, length, side, along] of [
      [2.7, 0.14, 0, 3.3],
      [0.14, 1.5, 1.28, 2.6],
      [0.14, 1.5, -1.28, 2.6],
    ]) {
      const mark = new THREE.Mesh(
        new THREE.PlaneGeometry(width, length).rotateX(-Math.PI / 2),
        line,
      );
      at(box.along + along, box.side + side, 0.02, mark.position);
      scene.add(mark);
    }
  }
};

const addStands = (scene) => {
  const people = standard({
    map: crowd,
    roughness: 1,
    envMapIntensity: 0.2,
    emissive: "#fff",
    emissiveMap: crowd,
    emissiveIntensity: 0.16,
  });
  const roof = standard({ color: "#1a222c", roughness: 0.7 });
  const back = standard({ color: "#141b24", roughness: 0.9 });
  for (const [start, end] of STANDS) {
    for (const d of SIDES) {
      const part = (from, to, repeat, material, more) =>
        addBand(scene, { from, to, start, end, repeat, material, ...more });
      part([d * 17, 1.4], [d * 31, 10.5], [1, 52], people, { isLying: true });
      part([d * 17, 15.4], [d * 33, 16.6], [1, 1], roof);
      part([d * 17, 15.2], [d * 17.02, 15.5], [1, 1], lampMaterial(), { isShaded: false });
      part([d * 31.5, 0], [d * 31.5, 16.5], [1, 1], back);
    }
  }
};

const addFloodlights = (scene) => {
  const spots = [];
  for (let s = -140; s < ROAD_END - 20; s += LAMP_EVERY)
    spots.push([s, spots.length % 2 ? 15.6 : -15.6]);
  const poles = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.14, 0.2, 13, 8),
    standard({ color: "#59636e", roughness: 0.5, metalness: 0.6 }),
    spots.length,
  );
  const lamps = new THREE.InstancedMesh(
    new THREE.BoxGeometry(2.6, 0.9, 0.25),
    lampMaterial(),
    spots.length,
  );
  const helper = new THREE.Object3D();
  spots.forEach(([s, side], i) => {
    at(s, side, 6.5, helper.position);
    helper.rotation.set(0, 0, 0);
    helper.updateMatrix();
    poles.setMatrixAt(i, helper.matrix);
    at(s, side * 0.94, 13, helper.position);
    const target = at(s + 4);
    helper.lookAt(target.x, target.y, target.z);
    helper.updateMatrix();
    lamps.setMatrixAt(i, helper.matrix);
  });
  poles.frustumCulled = false;
  lamps.frustumCulled = false;
  scene.add(poles, lamps);
};

const addCity = (scene) => {
  const isFree = ({ x, z }) =>
    roadPoints.every((p, i) => i % 14 !== 0 || Math.hypot(p.x - x, p.z - z) > 46);
  const places = [];
  for (let tries = 0; tries < 900 && places.length < BUILDINGS; tries += 1) {
    const along = ROAD_START + Math.random() * (ROAD_END - ROAD_START);
    const side = (Math.random() < 0.5 ? -1 : 1) * (48 + Math.random() * Math.random() * 300);
    const place = at(along, side);
    if (isFree(place)) places.push(place);
  }
  const towers = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
    standard({
      color: "#1b2836",
      roughness: 0.8,
      emissive: "#fff",
      emissiveMap: windows,
      emissiveIntensity: 0.95,
    }),
    places.length,
  );
  const helper = new THREE.Object3D();
  places.forEach(({ x, z, heading }, i) => {
    helper.position.set(x, -6, z);
    helper.rotation.y = heading;
    helper.scale.set(
      16 + Math.random() * 18,
      24 + Math.random() ** 2.4 * 125,
      16 + Math.random() * 18,
    );
    helper.updateMatrix();
    towers.setMatrixAt(i, helper.matrix);
  });
  towers.frustumCulled = false;
  scene.add(towers);

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(2500, 40).rotateX(-Math.PI / 2),
    standard({ color: "#0e1a22" }),
  );
  ground.position.y = -7;
  scene.add(ground);
};

const addSky = (scene) => {
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(1500, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader:
        "varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying vec3 p;void main(){float h=max(p.y,0.);vec3 c=mix(vec3(.020,.054,.098),vec3(.004,.011,.030),smoothstep(.05,.6,h));c=mix(vec3(.30,.155,.075),c,smoothstep(-.02,.17,h));gl_FragColor=vec4(c,1.);}",
    }),
  );
  scene.add(sky);
  return sky;
};

// a bridge over the road; the first one carries the five start lights
const addGantry = (scene, along, word, lightCount = 0) => {
  const gantry = new THREE.Group();
  const place = at(along, 0, 0, gantry.position);
  gantry.rotation.y = place.heading;
  const steel = standard({ color: "#1c232c", roughness: 0.5, metalness: 0.5 });
  for (const d of SIDES) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.5, 8.4, 0.5), steel);
    post.position.set(d * 12, 4.2, 0);
    post.castShadow = true;
    gantry.add(post);
  }
  const sign = gantrySign(word);
  const beam = new THREE.Mesh(
    new THREE.BoxGeometry(24.5, 1.5, 0.6),
    standard({ map: sign, emissive: "#fff", emissiveMap: sign, emissiveIntensity: 0.55 }),
  );
  beam.position.y = 8.2;
  gantry.add(beam);

  const lights = [];
  for (let i = 0; i < lightCount; i += 1) {
    const x = (2 - i) * 1.35;
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 1.5, 0.5),
      standard({ color: "#0b0d10", roughness: 0.4 }),
    );
    box.position.set(x, 6.6, -0.1);
    const bulb = new THREE.Mesh(
      new THREE.CircleGeometry(0.44, 28),
      new THREE.MeshBasicMaterial({ color: LIGHT_OFF }),
    );
    bulb.position.set(x, 6.6, -0.37);
    bulb.rotation.y = Math.PI;
    gantry.add(box, bulb);
    lights.push(bulb.material);
  }
  scene.add(gantry);
  return lights;
};

export const buildWorld = (scene) => {
  addRoad(scene);
  addStands(scene);
  addFloodlights(scene);
  addCity(scene);
  const sky = addSky(scene);
  const lights = addGantry(scene, 20, "KEYRUSH", 5);
  addGantry(scene, FINISH, "FINISH");

  const setLights = (lit) =>
    lights.forEach((light, i) => {
      if (lit[i]) light.color.setRGB(6, 0.22, 0.1);
      else light.color.set(LIGHT_OFF);
    });
  return { sky, setLights };
};

// what the shiny paint reflects: a few lamps above and a warm line on the horizon
const reflections = (renderer) => {
  const room = new THREE.Scene();
  room.background = new THREE.Color("#0c1725");
  const add = (geometry, color, x, y) => {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color }));
    mesh.position.set(x, y, 0);
    room.add(mesh);
  };
  for (let i = -3; i <= 3; i += 1)
    add(new THREE.BoxGeometry(1.1, 0.2, 9), new THREE.Color(9, 8.6, 7.6), i * 4, 8);
  for (const d of SIDES)
    add(new THREE.BoxGeometry(0.2, 1.2, 30), new THREE.Color(1.7, 1.1, 0.6), d * 13, 1.2);
  add(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), "#15191f", 0, -1);
  const generator = new THREE.PMREMGenerator(renderer);
  const { texture } = generator.fromScene(room, 0.02);
  generator.dispose();
  return texture;
};

// returns the main light: it follows your car, so the shadows stay sharp
export const addLight = (scene, renderer) => {
  scene.environment = reflections(renderer);
  scene.environmentIntensity = 0.85;
  scene.add(new THREE.HemisphereLight("#9fc0e6", "#2a241f", 0.5));
  const lamp = new THREE.DirectionalLight("#ffedd2", 1.9);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(2048, 2048);
  Object.assign(lamp.shadow.camera, {
    left: -34,
    right: 34,
    top: 34,
    bottom: -34,
    near: 1,
    far: 90,
  });
  lamp.shadow.bias = -0.0006;
  lamp.shadow.normalBias = 0.03;
  scene.add(lamp, lamp.target);
  return lamp;
};
