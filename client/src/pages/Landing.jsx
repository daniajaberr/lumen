import { Link } from "react-router-dom";
import Logo from "../components/Logo";
import icon from "../assets/icon.png";
import "./Landing.css";

export default function Landing() {
  return (
    <div className="landing">
      <header className="landing-header">
        <Logo />
        <nav className="landing-nav">
          <Link to="/login" className="landing-nav-link">
            Log in
          </Link>
          <Link to="/register" className="btn btn-primary">
            Register
          </Link>
        </nav>
      </header>

      <main className="landing-main">
        <div className="landing-copy">
          <p className="landing-kicker">Lumen — a unit of light.</p>
          <h1 className="landing-headline">
            A little light on
            <br />
            your every day.
          </h1>
          <p className="landing-subcopy">
            A private journal for the small moments. Write a line or a page,
            note how you felt, and look back whenever you like. Only you can
            read it.
          </p>
          <div className="landing-ctas">
            <Link to="/register" className="btn btn-primary">
              Register — it's free
            </Link>
            <Link to="/login" className="btn btn-secondary">
              Log in
            </Link>
          </div>
        </div>

        <div className="landing-hero-glow">
          <img src={icon} alt="Lumen" className="landing-hero-icon" />
        </div>
      </main>
    </div>
  );
}
