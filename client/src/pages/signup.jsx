import { useState } from "react";
import { signUpSchema } from "@keyrush/shared";
import { signUp } from "../api/auth";
import { useDispatch } from "react-redux";
import { signedIn } from "../features/auth/authSlice";
import { Link, useNavigate } from "react-router";
import Page from "../components/Page";
import { useView } from "../game/stage";
import "./auth.css";

const userFieldErrors = {
  username: "",
  email: "",
  password: "",
};

const SignUp = () => {
  useView("paddock");
  const [values, setValues] = useState({
    username: "",
    email: "",
    password: "",
  });

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [formError, setFormError] = useState(null);

  const [fieldErrors, setFieldErrors] = useState(userFieldErrors);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFormChange = (e) => {
    const { name, value } = e.target;

    setValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isSubmitting !== false) return;

    setFormError(null);
    setFieldErrors(userFieldErrors);

    const result = signUpSchema.safeParse(values);
    if (result.success === false) {
      const newObject = {};

      for (const item of result.error.issues) {
        const stringItem = item.path.join(".");

        if (stringItem in newObject) {
          newObject[stringItem] += ". " + item.message;
        } else {
          newObject[stringItem] = item.message;
        }
      }

      setFieldErrors(newObject);

      return;
    }

    setIsSubmitting(true);

    try {
      const user = await signUp(result.data);

      dispatch(signedIn(user));

      navigate("/dashboard");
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
      <h1>Get your car.</h1>
      <div className="kr-panel">
        <form className="kr-au-form" noValidate onSubmit={handleSubmit}>
          <div className="kr-au-field">
            <label htmlFor="su-username">Username</label>
            <input
              className="kr-input"
              id="su-username"
              type="text"
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={20}
              value={values.username}
              onChange={handleFormChange}
              aria-invalid={Boolean(fieldErrors.username)}
              aria-describedby="su-username-msg"
            />
            <p id="su-username-msg" className={fieldErrors.username ? "kr-error" : "kr-au-hint"}>
              {fieldErrors.username || "3 to 20 letters, numbers or underscores."}
            </p>
          </div>

          <div className="kr-au-field">
            <label htmlFor="su-email">Email</label>
            <input
              className="kr-input"
              id="su-email"
              type="email"
              name="email"
              autoComplete="email"
              value={values.email}
              onChange={handleFormChange}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? "su-email-msg" : undefined}
            />
            {fieldErrors.email && (
              <p id="su-email-msg" className="kr-error">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div className="kr-au-field">
            <label htmlFor="su-password">Password</label>
            <input
              className="kr-input"
              id="su-password"
              type="password"
              name="password"
              autoComplete="new-password"
              value={values.password}
              onChange={handleFormChange}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby="su-password-msg"
            />
            <p id="su-password-msg" className={fieldErrors.password ? "kr-error" : "kr-au-hint"}>
              {fieldErrors.password || "At least 8 characters."}
            </p>
          </div>

          {formError && (
            <p className="kr-error" role="alert">
              {formError}
            </p>
          )}

          <button className="kr-btn" type="submit" disabled={isSubmitting} aria-busy={isSubmitting}>
            {isSubmitting ? "Creating account…" : "Create account"}
          </button>
        </form>
        <p className="kr-au-switch">
          Already have an account?{" "}
          <Link className="kr-link" to="/login">
            Log in
          </Link>
        </p>
      </div>
    </Page>
  );
};

export default SignUp;
