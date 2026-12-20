import Logo from "./Logo";
import "../styles/kit.css";

// The frame of every page. The race track is behind it, the words stand on the left.
const Page = ({ action, home = "/", className = "", children }) => (
  <div className={`kr ${className}`}>
    <header className="kr-bar">
      <Logo to={home} />
      {action}
    </header>
    <main>{children}</main>
  </div>
);

export default Page;
