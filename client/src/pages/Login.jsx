import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import { useAuth } from "../context/AuthContext";
import "./AuthForm.css";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  function fieldError(field) {
    if (field === "email" && email.trim() === "") return "Email is required";
    if (field === "password" && password === "") return "Password is required";
    return null;
  }

  function shouldShow(field) {
    return touched[field] || submitted;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitted(true);
    setFormError(null);

    const hasErrors = ["email", "password"].some((f) => fieldError(f));
    if (hasErrors) return;

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate("/entries");
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout>
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <h1>Welcome back</h1>
        <p className="auth-form-subcopy">Your journal kept your place.</p>

        {formError && <p className="banner-error">⚠ {formError}</p>}

        <div className={`field ${shouldShow("email") && fieldError("email") ? "has-error" : ""}`}>
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, email: true }))}
            placeholder="maya@lumen.app"
          />
          {shouldShow("email") && fieldError("email") && (
            <p className="field-error">⚠ {fieldError("email")}</p>
          )}
        </div>

        <div className={`field ${shouldShow("password") && fieldError("password") ? "has-error" : ""}`}>
          <label htmlFor="password">Password</label>
          <div className="password-input">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, password: true }))}
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((s) => !s)}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          {shouldShow("password") && fieldError("password") && (
            <p className="field-error">⚠ {fieldError("password")}</p>
          )}
        </div>

        <button type="submit" className="btn btn-primary auth-submit" disabled={submitting}>
          {submitting ? "Logging in…" : "Log in"}
        </button>

        <p className="auth-form-footer">
          New to Lumen? <Link to="/register">Create an account</Link>
        </p>
      </form>
    </AuthLayout>
  );
}
