import { useEffect } from "react";

// The pages and the 3D game meet here. Pages say what to show, the engine reads it every frame.
// view: "title" | "paddock" | "home" | "room" | "grid" | "race" | "done" | "empty"
// cars: [{ id, slot (0 to 4), name, done (0 to 1), place, isYou }]
export const stage = {
  view: "title",
  cars: [],
  lights: [],
  mirror: null, // the element that shows who is behind you
  jolt: 0, // 1 when you press a wrong key
  live: new Map(), // slot -> metres on the road, written by the engine
};

export const setStage = (changes) => Object.assign(stage, changes);

const YOU = { id: "you", slot: 0, done: 0, isYou: true };
const FIELD = [YOU, ...[1, 2, 3, 4].map((slot) => ({ id: `field-${slot}`, slot, done: 0 }))];
const CARS = { title: FIELD, paddock: [YOU], home: [YOU], empty: [] };

// for every page without a race
export const useView = (view) => {
  useEffect(() => {
    setStage({ view, cars: CARS[view], lights: [], mirror: null });
  }, [view]);
};
