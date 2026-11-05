import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Logo from "./Logo";
import { useAuth } from "../context/AuthContext";
import { downloadFile } from "../api/client";
import "./AppLayout.css";

const NAV_LINKS = [
  { to: "/entries", label: "Entries" },
  { to: "/calendar", label: "Calendar" },
  { to: "/atlas", label: "Atlas" },
  { to: "/search", label: "Search" },
];

export default function AppLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  async function handleLogout() {
    await logout();
    navigate("/");
  }

  async function handleExportJournal() {
    setExporting(true);
    try {
      await downloadFile("/entries/export", "lumen-journal.pdf");
    } finally {
      setExporting(false);
      setMenuOpen(false);
    }
  }

  const initial = user?.name?.trim()?.[0]?.toUpperCase() || "?";

  return (
    <div className="app-layout">
      <aside className="app-sidebar">
        <Logo to="/entries" />

        <Link to="/entries/new" className="btn btn-primary app-new-entry">
          + New entry
        </Link>

        <nav className="app-nav">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`app-nav-link ${
                location.pathname.startsWith(link.to) ? "app-nav-link-active" : ""
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="app-user-menu">
          {menuOpen && (
            <div className="app-user-dropdown">
              <button type="button" onClick={handleExportJournal} disabled={exporting}>
                {exporting ? "Exporting…" : "Export my journal"}
              </button>
              <button type="button" className="app-user-dropdown-danger" onClick={handleLogout}>
                Log out
              </button>
            </div>
          )}
          <button
            type="button"
            className="app-user-button"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span className="app-user-avatar">{initial}</span>
            <span className="app-user-info">
              <span className="app-user-name">{user?.name}</span>
              <span className="app-user-email">{user?.email}</span>
            </span>
            <span className="app-user-chevron">{menuOpen ? "▾" : "▴"}</span>
          </button>
        </div>
      </aside>

      <main className="app-content">{children}</main>
    </div>
  );
}
