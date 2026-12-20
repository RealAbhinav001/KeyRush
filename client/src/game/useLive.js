import { useEffect, useState } from "react";
import { stage } from "./stage.js";

const READ_MS = 200;

// Where every car is on the road right now: { slot: metres }. The positions on the screen use
// this, so the list always agrees with the picture. Empty when there is no 3D.
export const useLive = (isOn) => {
  const [live, setLive] = useState({});

  useEffect(() => {
    if (!isOn) return undefined;
    const timer = setInterval(() => setLive(Object.fromEntries(stage.live)), READ_MS);
    return () => clearInterval(timer);
  }, [isOn]);

  return live;
};
