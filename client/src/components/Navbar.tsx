import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Swords,
  History as HistoryIcon,
  PlusCircle,
  Volume2,
  VolumeX,
  Sun,
  Moon,
  LogOut,
  User,
  Zap,
  Menu,
  X,
  Edit3,
} from "lucide-react";
import { useAuth } from "../lib/AuthContext";
import { supabase } from "../lib/supabase";
import { useSound } from "../lib/useSound";
import { useTheme } from "../lib/useTheme";
import { useProfile } from "../lib/useProfile";
import { EditUsernameModal } from "./EditUsernameModal";

export function Navbar() {
  const { session } = useAuth();
  const location = useLocation();
  const { soundEnabled, toggleSound, playClick } = useSound();
  const { theme, toggleTheme } = useTheme();
  const { profile, rankTier } = useProfile();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);

  const isActive = (path: string) => location.pathname === path;

  return (
    <>
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 100,
          background: "rgba(10, 11, 16, 0.8)",
          backdropFilter: "blur(16px)",
          borderBottom: "1px solid var(--border-subtle)",
          transition: "all var(--transition-normal)",
        }}
      >
        <div
          className="app-container"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            height: "68px",
          }}
        >
          {/* Logo */}
          <Link
            to="/"
            onClick={playClick}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              textDecoration: "none",
              color: "var(--text-primary)",
              fontWeight: 800,
              fontSize: "1.35rem",
              letterSpacing: "-0.03em",
            }}
          >
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: "10px",
                background: "var(--grad-primary)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#ffffff",
                boxShadow: "0 0 16px var(--accent-primary-glow)",
              }}
            >
              <Swords size={22} />
            </div>
            <span>
              QUIZ<span style={{ color: "var(--accent-cyan)" }}>ZLE</span>
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav
            style={{
              display: "none",
              alignItems: "center",
              gap: 8,
            }}
            className="desktop-nav"
          >
            <Link
              to="/"
              onClick={playClick}
              className={`btn ${isActive("/") ? "btn-secondary" : "btn-ghost"}`}
              style={{ fontSize: "0.9rem" }}
            >
              <Zap size={16} />
              Arena
            </Link>
            <Link
              to="/match/new"
              onClick={playClick}
              className={`btn ${isActive("/match/new") ? "btn-secondary" : "btn-ghost"}`}
              style={{ fontSize: "0.9rem" }}
            >
              <PlusCircle size={16} />
              New Battle
            </Link>
            <Link
              to="/history"
              onClick={playClick}
              className={`btn ${isActive("/history") ? "btn-secondary" : "btn-ghost"}`}
              style={{ fontSize: "0.9rem" }}
            >
              <HistoryIcon size={16} />
              History
            </Link>
          </nav>

          {/* Controls & Profile */}
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {/* Audio Toggle */}
            <button
              onClick={() => {
                toggleSound();
                playClick();
              }}
              title={soundEnabled ? "Mute SFX" : "Unmute SFX"}
              className="btn btn-ghost"
              style={{ padding: 8, borderRadius: "50%" }}
            >
              {soundEnabled ? (
                <Volume2 size={19} color="var(--accent-cyan)" />
              ) : (
                <VolumeX size={19} color="var(--text-muted)" />
              )}
            </button>

            {/* Theme Toggle */}
            <button
              onClick={() => {
                toggleTheme();
                playClick();
              }}
              title={theme === "dark" ? "Light Mode" : "Dark Mode"}
              className="btn btn-ghost"
              style={{ padding: 8, borderRadius: "50%" }}
            >
              {theme === "dark" ? <Sun size={19} color="#fbbf24" /> : <Moon size={19} color="#8b5cf6" />}
            </button>

            {/* User Pill */}
            {session && profile && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "4px 10px 4px 6px",
                  background: "var(--bg-tertiary)",
                  border: "1px solid var(--border-subtle)",
                  borderRadius: "var(--radius-full)",
                }}
              >
                <div
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: "50%",
                    background: "var(--grad-primary)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "0.85rem",
                    fontWeight: 700,
                    color: "#fff",
                  }}
                >
                  {profile.username ? profile.username[0].toUpperCase() : <User size={14} />}
                </div>

                <div style={{ display: "flex", flexDirection: "column", textAlign: "left" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--text-primary)" }}>
                      {profile.username}
                    </span>
                    <button
                      onClick={() => setEditModalOpen(true)}
                      title="Edit handle"
                      style={{
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        color: "var(--text-muted)",
                        padding: 0,
                        display: "flex",
                        alignItems: "center",
                      }}
                    >
                      <Edit3 size={12} />
                    </button>
                  </div>
                  <span style={{ fontSize: "0.72rem", color: rankTier.color, fontWeight: 600 }}>
                    {profile.rating} ELO · {rankTier.name}
                  </span>
                </div>

                <button
                  onClick={() => supabase.auth.signOut()}
                  title="Sign Out"
                  className="btn btn-ghost"
                  style={{ padding: 6, borderRadius: "50%", color: "var(--error)" }}
                >
                  <LogOut size={16} />
                </button>
              </div>
            )}

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="btn btn-ghost mobile-menu-btn"
              style={{ display: "none", padding: 8 }}
            >
              {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown */}
        {mobileMenuOpen && (
          <div
            className="animate-slide-down"
            style={{
              padding: "16px 20px",
              background: "var(--bg-secondary)",
              borderBottom: "1px solid var(--border-medium)",
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            <Link
              to="/"
              onClick={() => {
                setMobileMenuOpen(false);
                playClick();
              }}
              className={`btn ${isActive("/") ? "btn-secondary" : "btn-ghost"}`}
              style={{ justifyContent: "flex-start" }}
            >
              <Zap size={16} />
              Arena
            </Link>
            <Link
              to="/match/new"
              onClick={() => {
                setMobileMenuOpen(false);
                playClick();
              }}
              className={`btn ${isActive("/match/new") ? "btn-secondary" : "btn-ghost"}`}
              style={{ justifyContent: "flex-start" }}
            >
              <PlusCircle size={16} />
              New Battle
            </Link>
            <Link
              to="/history"
              onClick={() => {
                setMobileMenuOpen(false);
                playClick();
              }}
              className={`btn ${isActive("/history") ? "btn-secondary" : "btn-ghost"}`}
              style={{ justifyContent: "flex-start" }}
            >
              <HistoryIcon size={16} />
              History
            </Link>
          </div>
        )}
      </header>

      <style>{`
        @media (min-width: 768px) {
          .desktop-nav {
            display: flex !important;
          }
          .mobile-menu-btn {
            display: none !important;
          }
        }
        @media (max-width: 767px) {
          .mobile-menu-btn {
            display: flex !important;
          }
        }
      `}</style>

      {editModalOpen && (
        <EditUsernameModal
          currentUsername={profile?.username || ""}
          onClose={() => setEditModalOpen(false)}
        />
      )}
    </>
  );
}
