import { useState } from "react";
import { loginSchema } from "@keyrush/shared";
import { logIn } from "../api/auth";
import { Link, useNavigate, useLocation } from "react-router";
import Page from "../components/Page";
import { useView } from "../game/stage";
import "./auth.css";
import { useDispatch } from "react-redux";
import { signedIn } from "../features/auth/authSlice";

const userFieldErrors = {
  email: "",
  password: "",
};

const LogIn = () => {
  useView("paddock");
  const [values, setValues] = useState({
    email: "",
    password: "",
  });

  const location = useLocation();

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [fieldErrors, setFieldErrors] = useState(userFieldErrors);

  const [formError, setFormError] = useState(null);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isSubmitting === true) return;

    setFieldErrors(userFieldErrors);
    setFormError(null);

    const result = loginSchema.safeParse(values);

    if (result.success === false) {
      const newObject = {};

      for (const item of result.error.issues) {
        const stringPath = item.path.join(".");

        if (stringPath in newObject) {
          newObject[stringPath] += ". " + item.message;
        } else {
          newObject[stringPath] = item.message;
        }
      }

      setFieldErrors(newObject);

      return;
    }

    setIsSubmitting(true);

    try {
      const user = await logIn(result.data);

      dispatch(signedIn(user));
      navigate(location.state?.from?.pathname ?? "/dashboard", { replace: true });
    } catch (error) {
      if (Object.keys(error?.details || {}).length > 0) {
        setFieldErrors(error.details);
      } else {
        setFormError(error.message);
      }
      setIsSubmitting(false);
    }
  };

  return (
    <Page>
      <h1>Welcome back.</h1>
      <div className="kr-panel">
        <form className="kr-au-form" onSubmit={handleSubmit} noValidate>
          <div className="kr-au-field">
            <label htmlFor="li-email">Email</label>
            <input
              className="kr-input"
              id="li-email"
              type="email"
              name="email"
              autoComplete="email"
              value={values.email}
              onChange={handleChange}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? "li-email-msg" : undefined}
            />
            {fieldErrors.email && (
              <p id="li-email-msg" className="kr-error">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div className="kr-au-field">
            <label htmlFor="li-password">Password</label>
            <input
              className="kr-input"
              id="li-password"
              type="password"
              name="password"
              autoComplete="current-password"
              value={values.password}
              onChange={handleChange}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? "li-password-msg" : undefined}
            />
            {fieldErrors.password && (
              <p id="li-password-msg" className="kr-error">
                {fieldErrors.password}
              </p>
            )}
          </div>

          {formError && (
            <p className="kr-error" role="alert">
              {formError}
            </p>
          )}

          <button className="kr-btn" type="submit" disabled={isSubmitting} aria-busy={isSubmitting}>
            {isSubmitting ? "Logging in…" : "Log in"}
          </button>
        </form>
        <p className="kr-au-switch">
          New to Keyrush?{" "}
          <Link className="kr-link" to="/signup">
            Create an account
          </Link>
        </p>
      </div>
    </Page>
  );
};

export default LogIn;
