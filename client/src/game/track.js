// The road, as plain numbers. Everything in the world stands at (metres along the road, metres to
// the side). Every race uses the same road: a finished passage is always FINISH metres.
export const FINISH = 600;
export const ROAD_START = -160;
export const ROAD_END = FINISH + 420;
export const HALF_WIDTH = 9.2;

// where the cars wait, and the lane each one drives in: no two cars can ever touch
export const GRID = [0, 1, 2, 3, 4].map((i) => ({ along: -i * 8, side: i % 2 ? -3.1 : 3.1 }));
export const LANES = [0, -3, 3, -5.9, 5.9];

export const smooth = (from, to, value) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
export const mix = (a, b, t) => a + (b - a) * t;

const headingAt = (s) =>
  smooth(30, 170, s) * (0.85 * Math.sin(s / 125) + 0.34 * Math.sin(s / 58 + 1));
const heightAt = (s) => smooth(60, 200, s) * (3.2 * Math.sin(s / 95) + 1.4 * Math.sin(s / 41));

// one point per metre
const points = [];
for (let s = ROAD_START, x = 0, z = 0; s <= ROAD_END + 1; s += 1) {
  const heading = headingAt(s);
  points.push({ x, y: heightAt(s), z, heading });
  x += Math.sin(heading);
  z += Math.cos(heading);
}
export const roadPoints = points;

// writes x, y, z and heading into "out" (a Vector3 works too) and returns it
export const at = (along, side = 0, up = 0, out = {}) => {
  const exact = Math.min(points.length - 2, Math.max(0, along - ROAD_START));
  const index = Math.floor(exact);
  const t = exact - index;
  const a = points[index];
  const b = points[index + 1];
  const heading = mix(a.heading, b.heading, t);
  out.x = mix(a.x, b.x, t) - Math.cos(heading) * side;
  out.y = mix(a.y, b.y, t) + up;
  out.z = mix(a.z, b.z, t) + Math.sin(heading) * side;
  out.heading = heading;
  return out;
};

export const slopeAt = (s) => Math.atan((at(s + 2).y - at(s - 2).y) / 4);
