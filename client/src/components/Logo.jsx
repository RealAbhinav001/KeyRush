import { Link } from "react-router";

const Logo = ({ to = "/", label = "Keyrush home" }) => (
  <Link className="kr-logo" to={to} aria-label={label}>
    Keyrush
  </Link>
);

export default Logo;
