import { Link } from "react-router-dom";
import icon from "../assets/icon.png";
import "./Logo.css";

export default function Logo({ to = "/" }) {
  return (
    <Link to={to} className="logo">
      <img src={icon} alt="" className="logo-icon" />
      <span className="logo-text">Lumen</span>
    </Link>
  );
}
