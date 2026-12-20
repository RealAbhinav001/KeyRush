import { Link, useLocation } from "react-router";
import Page from "../components/Page";
import { useView } from "../game/stage";

const NotFound = () => {
  const { pathname } = useLocation();
  useView("empty");

  return (
    <Page>
      <h1>Off the track.</h1>
      <p className="kr-lede">There&apos;s no page at {pathname}</p>
      <div className="kr-acts">
        <Link className="kr-btn" to="/">
          Back to the start
        </Link>
      </div>
    </Page>
  );
};

export default NotFound;
