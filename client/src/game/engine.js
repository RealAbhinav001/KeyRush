import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { makeCar } from "./car.js";
import { PAINT } from "./livery.js";
import { stage } from "./stage.js";
import { FINISH, GRID, LANES, at, mix, slopeAt, smooth } from "./track.js";
import { addLight, buildWorld } from "./world.js";

const TOP_SPEED = 38; // metres per second; only used to scale the feeling of speed
const PHONE = 760;
const MAX_SCALE = 1.75;
const SLOW_FRAME = 1 / 42;
const CAMERA_MS = 1400;
const CUT_DISTANCE = 70;
const STREAKS = 70;
const LOOK_AHEAD = 1.3; // seconds we may guess when no new message has come
const WHEEL_RADIUS = 0.36;

const { sin, cos, min, max, abs, exp } = Math;
// how much to move towards a goal in this frame, the same at 30 and at 144 frames per second
const ease = (rate, delta) => 1 - exp(-delta * rate);

// ---------- cars ----------
const newRacer = (scene, slot) => ({
  ...makeCar(scene, slot),
  slot,
  id: null,
  done: 0, // what the page said last
  glide: 0, // the same, but moving smoothly between two messages
  pace: 0,
  since: 0,
  metres: 0,
  speed: 0,
  arrived: 1, // 0: still driving to the grid
  along: 0,
  side: 0,
});

const readDriver = (racer, driver, now) => {
  if (racer.id !== driver.id) {
    const drivesIn = stage.view === "room" && !driver.isYou;
    Object.assign(racer, { id: driver.id, done: driver.done, glide: driver.done, pace: 0 });
    Object.assign(racer, { since: now, metres: driver.done * FINISH, speed: 0 });
    racer.arrived = drivesIn ? 0 : 1;
  }
  if (driver.done < racer.done && driver.done === 0) {
    // a new race: back to the grid
    Object.assign(racer, { done: 0, glide: 0, pace: 0, metres: 0, speed: 0, since: now });
  }
  if (driver.done !== racer.done) {
    const gap = min(1.2, max(0.1, (now - racer.since) / 1000));
    racer.pace = max(0, driver.done - racer.done) / gap;
    racer.done = driver.done;
    racer.since = now;
  }
};

const moveCar = (racer, driver, now, delta, isStill) => {
  if (driver.isYou) racer.glide = racer.done;
  else {
    // A friend's progress arrives once per second. Between two messages we guess: they keep
    // typing at the same speed. Without this every friend would be drawn one second too late.
    const age = min(LOOK_AHEAD, (now - racer.since) / 1000);
    const guess = racer.done >= 1 ? 1 : min(0.995, racer.done + racer.pace * age);
    racer.glide = max(racer.glide, guess);
  }

  // after the line the car rolls on; on the result page the winner stands in front
  let rollOut = 0;
  if (racer.glide >= 1) rollOut = stage.view === "done" ? 52 - (driver.place ?? 4) * 7.5 : 34;
  const goal = racer.glide * FINISH + rollOut;
  const before = racer.metres;
  racer.metres += (goal - racer.metres) * ease(driver.isYou ? 3.6 : 3, delta);
  racer.speed = mix(racer.speed, (racer.metres - before) / delta, ease(6, delta));
  racer.arrived += (1 - racer.arrived) * ease(2.2, delta);

  const { group, body, wheels, rain, slot, speed } = racer;
  const spread = smooth(0, 95, racer.metres); // from the grid box into the own lane
  const effort = min(1, speed / 20);
  racer.along = GRID[slot].along * (1 - spread) + racer.metres - (1 - racer.arrived) * 75;
  racer.side =
    mix(GRID[slot].side, LANES[slot], spread) + sin(now / 900 + slot * 2) * 0.14 * spread * effort;

  const { heading } = at(racer.along, racer.side, 0, group.position);
  const bend = at(racer.along + 9).heading - at(racer.along).heading;
  group.rotation.set(0, heading, 0);
  group.rotateX(-slopeAt(racer.along));
  group.visible = true;
  body.rotation.z = bend * 0.12 * effort;
  body.rotation.x = -min(0.022, speed * 0.0005) + (driver.isYou ? stage.jolt * 0.01 : 0);
  body.position.y = isStill ? 0 : sin(now / 37 + slot) * 0.006 * effort;
  for (const wheel of wheels) {
    wheel.spin.rotation.x += (speed * delta) / WHEEL_RADIUS;
    if (wheel.isFront) wheel.steer.rotation.y = bend * 1.6;
  }
  rain.visible = speed < 9 || Math.floor(now / 140) % 2 === 0;
};

// ---------- camera: where it stands, what it looks at, the zoom, and how far the picture moves ----
const aim = (me, now, isPhone, isStill, eye, look) => {
  const a = now / 1000;
  const { along, side } = me;
  const rush = min(1, me.speed / TOP_SPEED);
  const beside = (wide) => (isPhone ? { x: 0, y: 0.2 } : { x: wide, y: 0 });

  switch (stage.view) {
    case "title":
      at(5.6 + sin(a * 0.13) * 1.2, side - 4.3 + cos(a * 0.1) * 0.7, 1.25, eye);
      at(-1.2, side - 0.2, 0.5, look);
      return { zoom: isPhone ? 62 : 40, ...beside(-0.17) };
    case "paddock":
      at(-6.6 + sin(a * 0.12) * 0.5, side - 3.4 + cos(a * 0.1) * 0.4, 1.7, eye);
      at(4, side + 0.4, 1, look);
      return { zoom: isPhone ? 60 : 46, ...beside(-0.1) };
    case "home":
      at(6.6 + sin(a * 0.12) * 0.8, side - 1.9 + cos(a * 0.1) * 0.5, 0.85, eye);
      at(-1, side, 0.55, look);
      return { zoom: isPhone ? 60 : 40, ...beside(-0.21) };
    case "room":
      at(15 + sin(a * 0.2) * 0.6, -8.5, 6, eye);
      at(-12, 0.5, 0, look);
      return { zoom: isPhone ? 70 : 44, x: isPhone ? -0.17 : -0.23, y: isPhone ? 0.2 : 0.02 };
    case "done":
      at(along + 6.4 + sin(a * 0.2) * 0.8, side + 4.2 + cos(a * 0.17) * 0.6, 1.3, eye);
      at(along - 0.4, side, 0.45, look);
      return { zoom: isPhone ? 64 : 42, ...beside(-0.19) };
    case "empty":
      at(150, -1 + sin(a * 0.2) * 0.6, 1.7, eye);
      at(186, 0, 1.6, look);
      return { zoom: 56, x: 0, y: 0 };
    default: {
      const shake = isStill ? 0 : rush * rush * 0.018 + stage.jolt * 0.05;
      const turn = at(along + 30).heading - at(along).heading;
      at(along - 7.6 - rush * 0.6, side * 0.9, 2.75, eye);
      at(along + 11, side * 0.75 - turn * 3, 1.1, look);
      eye.x += sin(a * 61) * shake;
      eye.y += sin(a * 53 + 1) * shake;
      return {
        zoom: (isPhone ? 66 : 56) + (isStill ? 0 : rush * 20),
        x: 0,
        y: isPhone ? 0.14 : 0.2,
      };
    }
  }
};

// ---------- white lines of wind beside a fast car ----------
const addStreaks = (scene) => {
  const material = new THREE.MeshBasicMaterial({
    color: "#dfeaf5",
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.035, 1).rotateX(-Math.PI / 2),
    material,
    STREAKS,
  );
  mesh.frustumCulled = false;
  scene.add(mesh);
  const place = (ahead) => ({
    ahead,
    side: (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 9),
    up: 0.3 + Math.random() * 4.2,
  });
  const lines = Array.from({ length: STREAKS }, () => place(Math.random() * 70));
  const helper = new THREE.Object3D();

  return (me, delta, isStill) => {
    const rush = min(1, me.speed / TOP_SPEED);
    material.opacity = isStill ? 0 : smooth(0.28, 1, rush) * 0.42;
    lines.forEach((line, i) => {
      line.ahead -= me.speed * delta * 1.15;
      if (line.ahead < -12) Object.assign(line, place(line.ahead + 72));
      const { heading } = at(me.along + line.ahead, line.side, line.up, helper.position);
      helper.rotation.set(0, heading, 0);
      helper.scale.z = 1 + rush * 6;
      helper.updateMatrix();
      mesh.setMatrixAt(i, helper.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
};

// ---------- names over the other cars ----------
const addTags = (box) => {
  const tags = PAINT.map((color) => {
    const tag = document.createElement("span");
    tag.className = "kr-tag";
    tag.style.setProperty("--c", color);
    tag.hidden = true;
    box.append(tag);
    return tag;
  });
  const point = new THREE.Vector3();

  return (racers, camera, width, height) => {
    const isShown = ["room", "grid", "race"].includes(stage.view);
    tags.forEach((tag, slot) => {
      const driver = stage.cars.find((car) => car.slot === slot);
      if (!isShown || !driver || driver.isYou || racers[slot].arrived < 0.6) {
        tag.hidden = true;
        return;
      }
      point.copy(racers[slot].group.position);
      point.y += 1.75;
      const distance = point.distanceTo(camera.position);
      point.project(camera);
      tag.hidden = distance > 130 || point.z > 1 || abs(point.x) > 0.97 || point.y > 0.95;
      if (tag.hidden) return;
      if (tag.textContent !== driver.name) tag.textContent = driver.name;
      const x = ((point.x + 1) / 2) * width;
      const y = ((1 - point.y) / 2) * height;
      const size = max(0.62, min(1, 16 / distance));
      tag.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%) scale(${size})`;
    });
  };
};

// Starts the game on a canvas and returns a function that stops it.
export const startEngine = (canvas, tagBox) => {
  const isStill = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: "high-performance",
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2("#274258", 0.0042);
  const { sky, setLights } = buildWorld(scene);
  const lamp = addLight(scene, renderer);
  const racers = PAINT.map((_, slot) => newRacer(scene, slot));
  const moveStreaks = addStreaks(scene);
  const moveTags = addTags(tagBox);

  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1800);
  const rearCamera = new THREE.PerspectiveCamera(24, 4, 0.5, 700);
  const composer = new EffectComposer(
    renderer,
    new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }),
  );
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(4, 4), 0.3, 0.5, 1.35));
  composer.addPass(new OutputPass());

  let width = 1;
  let height = 1;
  let scale = min(window.devicePixelRatio, MAX_SCALE);
  const fit = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    camera.aspect = width / height;
    renderer.setPixelRatio(scale);
    renderer.setSize(width, height, false);
    composer.setPixelRatio(scale);
    composer.setSize(width, height);
  };

  // the picture now, and where it was when the page changed
  const shot = { eye: new THREE.Vector3(), look: new THREE.Vector3(), zoom: 50, x: 0, y: 0 };
  const from = { eye: new THREE.Vector3(), look: new THREE.Vector3(), zoom: 50, x: 0, y: 0 };
  const eye = new THREE.Vector3();
  const look = new THREE.Vector3();
  let view = null;
  let changedAt = 0;

  const moveCamera = (now) => {
    const isPhone = width < PHONE;
    const goal = aim(racers[0], now, isPhone, isStill, eye, look);
    if (view !== stage.view) {
      const isCut = view === null || isStill || shot.eye.distanceTo(eye) > CUT_DISTANCE;
      changedAt = isCut ? -Infinity : now;
      from.eye.copy(shot.eye);
      from.look.copy(shot.look);
      Object.assign(from, { zoom: shot.zoom, x: shot.x, y: shot.y });
      view = stage.view;
    }
    const t = smooth(0, CAMERA_MS, now - changedAt);
    shot.eye.lerpVectors(from.eye, eye, t);
    shot.look.lerpVectors(from.look, look, t);
    for (const key of ["zoom", "x", "y"]) shot[key] = mix(from[key], goal[key], t);

    camera.fov = shot.zoom;
    camera.position.copy(shot.eye);
    camera.lookAt(shot.look);
    camera.setViewOffset(width, height, shot.x * width, shot.y * height, width, height);
    camera.updateProjectionMatrix();
    sky.position.copy(shot.eye);
  };

  const drawMirror = () => {
    const area = stage.mirror?.getBoundingClientRect();
    if (!area?.width) return;
    const { along, side } = racers[0];
    at(along - 2.9, side, 1.5, rearCamera.position);
    const target = at(along - 40, side * 0.4, 0.6);
    rearCamera.lookAt(target.x, target.y, target.z);
    rearCamera.aspect = area.width / area.height;
    rearCamera.updateProjectionMatrix();
    const box = [area.left, height - area.bottom, area.width, area.height];
    renderer.setRenderTarget(null);
    renderer.autoClear = false;
    renderer.setScissorTest(true);
    renderer.setViewport(...box);
    renderer.setScissor(...box);
    renderer.clear();
    renderer.render(scene, rearCamera);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, width, height);
    renderer.autoClear = true;
  };

  let last = performance.now();
  const startedAt = last;
  let average = 1 / 60;
  let frame = 0;

  const draw = (now) => {
    const real = (now - last) / 1000;
    const delta = min(0.05, max(0.001, real));
    last = now;

    // a slow graphics card gets fewer pixels, so typing never feels slow
    if (real < 0.2 && now - startedAt > 3000) {
      average = mix(average, real, 0.04);
      if (average > SLOW_FRAME && scale > 0.6) {
        scale *= 0.8;
        average = 1 / 60;
        fit();
      }
    }

    stage.live.clear();
    racers.forEach((racer) => {
      const driver = stage.cars.find((car) => car.slot === racer.slot);
      if (!driver) {
        racer.id = null;
        racer.group.visible = false;
        if (racer.slot === 0) at(0, 0, 0, racer.group.position);
        return;
      }
      readDriver(racer, driver, now);
      moveCar(racer, driver, now, delta, isStill);
      stage.live.set(racer.slot, racer.along);
    });
    stage.jolt *= exp(-delta * 7);

    setLights(stage.lights);
    moveCamera(now);
    moveStreaks(racers[0], delta, isStill);
    const sunny = racers[0].id ? racers[0].group.position : shot.eye;
    lamp.target.position.copy(sunny);
    lamp.position.set(sunny.x - 14, sunny.y + 30, sunny.z - 12);
    moveTags(racers, camera, width, height);

    composer.render();
    drawMirror();
    frame = requestAnimationFrame(draw);
  };

  fit();
  window.addEventListener("resize", fit);
  frame = requestAnimationFrame(draw);

  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", fit);
    tagBox.replaceChildren();
    composer.dispose();
    renderer.dispose();
  };
};
