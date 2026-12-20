import { useEffect, useState } from "react";
import "../styles/kit.css";
import "./bootScreen.css";

const BootScreen = () => {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const timerId = setTimeout(() => {
      setShow(true);
    }, 300);

    return () => clearTimeout(timerId);
  }, []);

  return (
    <div className="kr">
      {show && (
        <p className="kr-boot" role="status">
          Checking your session…
        </p>
      )}
    </div>
  );
};

export default BootScreen;
