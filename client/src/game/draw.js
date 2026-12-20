import * as THREE from "three";
import { at } from "./track.js";

// a picture drawn in code, used as a surface
export const paint = (width, height, draw) => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d"), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
};

export const standard = (options) => new THREE.MeshStandardMaterial(options);

// A band that follows the road, from one side position and height to another.
// repeat: how often the picture repeats across, and how many metres one picture is long.
// isLying: the picture runs along the band (signs, people) and not across it.
export const addBand = (scene, band) => {
  const { from, to, start, end, repeat, material, isLying = false, isShaded = true } = band;
  const STEP = 2;
  const width = Math.abs(to[0] - from[0]);
  const height = to[1] - from[1];
  const length = Math.hypot(width, height) || 1;
  const lean = ((from[0] + to[0] > 0 ? -1 : 1) * height) / length;

  const positions = [];
  const normals = [];
  const uvs = [];
  const index = [];
  for (let s = start, row = 0; s <= end; s += STEP, row += 1) {
    [from, to].forEach(([side, up], i) => {
      const point = at(s, side, up);
      const across = i * repeat[0];
      const along = s / repeat[1];
      positions.push(point.x, point.y, point.z);
      normals.push(-Math.cos(point.heading) * lean, width / length, Math.sin(point.heading) * lean);
      uvs.push(...(isLying ? [along, across] : [across, along]));
    });
    if (row > 0) {
      const now = row * 2;
      index.push(now - 2, now - 1, now, now - 1, now + 1, now);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  material.side = THREE.DoubleSide;
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = isShaded;
  mesh.frustumCulled = false;
  scene.add(mesh);
  return mesh;
};
