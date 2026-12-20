import { useEffect, useRef } from "react";
import { PAINT } from "./livery.js";
import { stage } from "./stage.js";
import { FINISH, at } from "./track.js";

// The road from above. North is up, and x is turned so that left on the map is left on the road.
const PAD = 40;
const spot = (along) => {
  const { x, z } = at(Math.min(FINISH, Math.max(0, along)));
  return [-x, -z];
};
const line = Array.from({ length: Math.ceil(FINISH / 8) + 1 }, (_, i) => spot(i * 8));
const xs = line.map(([x]) => x);
const ys = line.map(([, y]) => y);
const left = Math.min(...xs) - PAD;
const top = Math.min(...ys) - PAD;
const VIEW_BOX = [left, top, Math.max(...xs) + PAD - left, Math.max(...ys) + PAD - top].join(" ");
const PATH = `M${line.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}`;

const TrackMap = ({ cars }) => {
  const dotsRef = useRef(null);
  const carsRef = useRef(cars);

  useEffect(() => {
    carsRef.current = cars;
  }, [cars]);

  useEffect(() => {
    let frame;
    const follow = () => {
      for (const dot of dotsRef.current?.children ?? []) {
        const slot = Number(dot.dataset.slot);
        // without 3D the dots still move, straight from the progress
        const car = carsRef.current.find((item) => item.slot === slot);
        const [x, y] = spot(stage.live.get(slot) ?? (car?.done ?? 0) * FINISH);
        dot.setAttribute("cx", x);
        dot.setAttribute("cy", y);
      }
      frame = requestAnimationFrame(follow);
    };
    frame = requestAnimationFrame(follow);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <svg
      className="kr-map"
      viewBox={VIEW_BOX}
      preserveAspectRatio="xMaxYMin meet"
      aria-hidden="true"
    >
      <path d={PATH} className="kr-map-edge" />
      <path d={PATH} className="kr-map-road" />
      <g ref={dotsRef}>
        {[...cars]
          .sort((a, b) => b.slot - a.slot)
          .map((car) => (
            <circle
              key={car.id}
              data-slot={car.slot}
              r={car.isYou ? 22 : 17}
              fill={PAINT[car.slot]}
            />
          ))}
      </g>
    </svg>
  );
};

export default TrackMap;
