import { useEffect, useRef, useState } from "react";
import "../styles/kit.css";

// The race track behind every page. It lives in App, so it never restarts between pages.
// three.js is big, so it loads after the page: the words are there first.
const GameCanvas = () => {
  const canvasRef = useRef(null);
  const tagsRef = useRef(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let stop;
    let isGone = false;

    const load = async () => {
      try {
        const [{ startEngine }] = await Promise.all([
          import("./engine.js"),
          document.fonts.load("800 46px Saira", "KEYRUSH"),
        ]);
        if (isGone) return;
        stop = startEngine(canvasRef.current, tagsRef.current);
        setIsReady(true);
      } catch (error) {
        // no 3D on this device: the pages, the positions and the map still work
        console.warn("The 3D track could not start.", error);
      }
    };

    load();
    return () => {
      isGone = true;
      stop?.();
    };
  }, []);

  return (
    <div className={`kr-game${isReady ? " is-ready" : ""}`} aria-hidden="true">
      <canvas ref={canvasRef} />
      <div ref={tagsRef} />
    </div>
  );
};

export default GameCanvas;
