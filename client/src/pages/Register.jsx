import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import { useAuth } from "../context/AuthContext";
import "./AuthForm.css";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [emailTakenError, setEmailTakenError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  function fieldError(field) {
    if (field === "name" && name.trim() === "") {
      return "Name is required";
    }
    if (field === "email") {
      if (email.trim() === "") return "Email is required";
      if (!EMAIL_RE.test(email.trim())) return "Enter a valid email";
    }
    if (field === "password" && password.length < MIN_PASSWORD_LENGTH) {
      return `Use at least ${MIN_PASSWORD_LENGTH} characters — you have ${password.length}.`;
    }
    return null;
  }

  function shouldShow(field) {
    return touched[field] || submitted;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitted(true);
    setEmailTakenError(null);

    const hasErrors = ["name", "email", "password"].some((f) => fieldError(f));
    if (hasErrors) return;

    setSubmitting(true);
    try {
      await register(name.trim(), email.trim(), password);
      navigate("/entries");
    } catch (err) {
      setEmailTakenError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout>
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <h1>Start your journal</h1>
        <p className="auth-form-subcopy">A private space that's only yours.</p>

        <div className={`field ${shouldShow("name") && fieldError("name") ? "has-error" : ""}`}>
          <label htmlFor="name">Name</label>
          <input
            id="name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, name: true }))}
            placeholder="Maya Chen"
          />
          {shouldShow("name") && fieldError("name") && (
            <p className="field-error">⚠ {fieldError("name")}</p>
          )}
        </div>

        <div
          className={`field ${
            (shouldShow("email") && fieldError("email")) || emailTakenError ? "has-error" : ""
          }`}
        >
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setEmailTakenError(null);
            }}
            onBlur={() => setTouched((t) => ({ ...t, email: true }))}
            placeholder="maya@lumen.app"
          />
          {shouldShow("email") && fieldError("email") && (
            <p className="field-error">⚠ {fieldError("email")}</p>
          )}
          {emailTakenError && (
            <p className="field-error">
              ⚠ {emailTakenError}{" "}
              <Link to="/login">Log in</Link>
            </p>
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
          {submitting ? "Creating your journal…" : "Create my journal"}
        </button>

        <p className="auth-form-footer">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </form>
    </AuthLayout>
  );
}
