import Logo from "./Logo";
import icon from "../assets/icon.png";
import "./AuthLayout.css";

export default function AuthLayout({ children }) {
  return (
    <div className="auth-layout">
      <aside className="auth-hero">
        <Logo />
        <div className="auth-hero-glow">
          <img src={icon} alt="Lumen" className="auth-hero-icon" />
        </div>
        <p className="auth-hero-tagline">
          Lumen — a unit of light.
          <br />A little light on your every day.
        </p>
      </aside>
      <main className="auth-content">{children}</main>
    </div>
  );
}
