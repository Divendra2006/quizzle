import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Swords,
  Trophy,
  Zap,
  PlusCircle,
  History as HistoryIcon,
  ArrowRight,
  TrendingUp,
  Award,
  Sparkles,
  Loader2,
  AlertCircle,
  Hash,
} from "lucide-react";
import { useProfile } from "../lib/useProfile";
import { useSound } from "../lib/useSound";
import { api } from "../lib/api";
import type { MatchSummary } from "../lib/types";

export function Home() {
  const { profile, loading, error, rankTier, tierProgress } = useProfile();
  const { playClick } = useSound();
  const navigate = useNavigate();

  const [recentMatches, setRecentMatches] = useState<MatchSummary[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [quickCode, setQuickCode] = useState("");

  useEffect(() => {
    api
      .get<MatchSummary[]>("/api/matches?limit=4")
      .then((res) => {
        setRecentMatches(res.slice(0, 4));
      })
      .catch(() => {})
      .finally(() => setLoadingHistory(false));
  }, []);

  const handleQuickJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickCode.trim()) return;
    playClick();
    navigate(`/match/${quickCode.trim()}`);
  };

  if (loading) {
    return (
      <div
        className="app-container"
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "60vh",
          gap: 16,
        }}
      >
        <Loader2 size={36} className="animate-spin" color="var(--accent-primary)" />
        <p style={{ color: "var(--text-secondary)", fontSize: "0.95rem" }}>Entering Arena Hub...</p>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="app-container" style={{ padding: "40px 0" }}>
        <div
          className="glass-panel"
          style={{
            padding: 32,
            textAlign: "center",
            maxWidth: 480,
            margin: "0 auto",
            border: "1px solid var(--error)",
          }}
        >
          <AlertCircle size={36} color="var(--error)" style={{ margin: "0 auto 16px" }} />
          <h2 style={{ marginBottom: 8 }}>Unable to Load Profile</h2>
          <p style={{ color: "var(--text-secondary)", marginBottom: 20 }}>{error ?? "Profile not found"}</p>
          <button onClick={() => window.location.reload()} className="btn btn-primary">
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="app-container main-content animate-fade-in">
      {/* Hero Player Card */}
      <div
        className="glass-panel"
        style={{
          padding: "32px",
          marginBottom: 32,
          position: "relative",
          overflow: "hidden",
          border: "1px solid var(--border-glow)",
        }}
      >
        {/* Background ambient lighting */}
        <div
          style={{
            position: "absolute",
            top: "-50px",
            right: "-50px",
            width: 250,
            height: 250,
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(139, 92, 246, 0.2) 0%, transparent 70%)",
            pointerEvents: "none",
          }}
        />

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 24,
          }}
        >
          {/* Player Info */}
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <div
              style={{
                width: 72,
                height: 72,
                borderRadius: "20px",
                background: "var(--grad-primary)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#ffffff",
                fontSize: "1.8rem",
                fontWeight: 800,
                boxShadow: "0 0 25px var(--accent-primary-glow)",
              }}
            >
              {profile.username ? profile.username[0].toUpperCase() : "P"}
            </div>

            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
                <h1 style={{ fontSize: "1.75rem", fontWeight: 800, margin: 0 }}>
                  {profile.username}
                </h1>
                <span className={`badge ${rankTier.badgeClass}`}>
                  <Award size={12} /> {rankTier.name}
                </span>
              </div>
              <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>
                Ready to battle in the developer trivia arena
              </p>
            </div>
          </div>

          {/* Quick Stats Grid */}
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
            <div
              style={{
                background: "var(--bg-tertiary)",
                border: "1px solid var(--border-medium)",
                borderRadius: "var(--radius-md)",
                padding: "12px 20px",
                textAlign: "center",
                minWidth: 120,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 4, color: "var(--accent-cyan)", fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase" }}>
                <TrendingUp size={14} /> Current ELO
              </div>
              <div style={{ fontSize: "1.6rem", fontWeight: 800, color: "var(--text-primary)", fontFamily: "var(--font-mono)" }}>
                {profile.rating}
              </div>
            </div>

            <div
              style={{
                background: "var(--bg-tertiary)",
                border: "1px solid var(--border-medium)",
                borderRadius: "var(--radius-md)",
                padding: "12px 20px",
                textAlign: "center",
                minWidth: 120,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 4, color: "var(--accent-pink)", fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase" }}>
                <Swords size={14} /> Duels Fought
              </div>
              <div style={{ fontSize: "1.6rem", fontWeight: 800, color: "var(--text-primary)", fontFamily: "var(--font-mono)" }}>
                {profile.matches_played}
              </div>
            </div>
          </div>
        </div>

        {/* Rank Progression Bar */}
        <div style={{ marginTop: 24, paddingTop: 20, borderTop: "1px solid var(--border-subtle)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", marginBottom: 8 }}>
            <span style={{ color: "var(--text-secondary)", fontWeight: 600 }}>
              Rank Tier Progress: <strong style={{ color: rankTier.color }}>{rankTier.name}</strong>
            </span>
            <span style={{ color: "var(--text-primary)", fontFamily: "var(--font-mono)", fontWeight: 700 }}>
              {tierProgress}%
            </span>
          </div>
          <div
            style={{
              height: 8,
              background: "rgba(255, 255, 255, 0.08)",
              borderRadius: "var(--radius-full)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${tierProgress}%`,
                height: "100%",
                background: "var(--grad-primary)",
                borderRadius: "var(--radius-full)",
                boxShadow: "0 0 10px var(--accent-primary-glow)",
                transition: "width 0.6s ease-out",
              }}
            />
          </div>
        </div>
      </div>

      {/* Main Action Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: 24,
          marginBottom: 36,
        }}
      >
        {/* Host a match */}
        <div
          className="glass-panel glass-panel-interactive"
          style={{
            padding: 28,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: "12px",
                background: "rgba(139, 92, 246, 0.15)",
                border: "1px solid rgba(139, 92, 246, 0.3)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--accent-primary)",
                marginBottom: 16,
              }}
            >
              <PlusCircle size={24} />
            </div>

            <h3 style={{ fontSize: "1.25rem", fontWeight: 700, marginBottom: 8 }}>
              Host a 1v1 Battle
            </h3>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", lineHeight: 1.5, marginBottom: 20 }}>
              Configure your topic, difficulty, and question count. Share the room link or ID with a friend.
            </p>
          </div>

          <Link
            to="/match/new"
            onClick={playClick}
            className="btn btn-primary btn-lg"
            style={{ width: "100%" }}
          >
            <Zap size={18} />
            Create Match Room
          </Link>
        </div>

        {/* Quick Join Card */}
        <div
          className="glass-panel"
          style={{
            padding: 28,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: "12px",
                background: "rgba(6, 182, 212, 0.15)",
                border: "1px solid rgba(6, 182, 212, 0.3)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--accent-cyan)",
                marginBottom: 16,
              }}
            >
              <Hash size={24} />
            </div>

            <h3 style={{ fontSize: "1.25rem", fontWeight: 700, marginBottom: 8 }}>
              Join by Match ID
            </h3>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", lineHeight: 1.5, marginBottom: 16 }}>
              Have an invite code from a friend? Paste it below to jump straight into their duel room.
            </p>

            <form onSubmit={handleQuickJoin} style={{ display: "flex", gap: 8, marginBottom: 12 }}>
              <input
                type="text"
                className="input-control"
                placeholder="Paste Match ID (e.g. 550e8400...)"
                value={quickCode}
                onChange={(e) => setQuickCode(e.target.value)}
                style={{ fontSize: "0.85rem" }}
              />
              <button
                type="submit"
                disabled={!quickCode.trim()}
                className="btn btn-secondary"
                style={{ flexShrink: 0 }}
              >
                Join
              </button>
            </form>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.75rem", color: "var(--text-muted)" }}>
            <Sparkles size={14} color="var(--accent-cyan)" />
            <span>Automatic instant synchronization on join</span>
          </div>
        </div>
      </div>

      {/* Recent Matches Section */}
      <div className="glass-panel" style={{ padding: "28px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 20,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <HistoryIcon size={20} color="var(--accent-primary)" />
            <h3 style={{ fontSize: "1.2rem", fontWeight: 700 }}>Recent Duels</h3>
          </div>

          <Link
            to="/history"
            onClick={playClick}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 4,
              color: "var(--accent-cyan)",
              fontSize: "0.85rem",
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            View all history <ArrowRight size={14} />
          </Link>
        </div>

        {loadingHistory ? (
          <div style={{ display: "flex", justifyContent: "center", padding: 24 }}>
            <Loader2 size={24} className="animate-spin" color="var(--text-muted)" />
          </div>
        ) : recentMatches.length === 0 ? (
          <div
            style={{
              padding: "36px 20px",
              textAlign: "center",
              background: "rgba(255, 255, 255, 0.02)",
              borderRadius: "var(--radius-md)",
              border: "1px dashed var(--border-medium)",
            }}
          >
            <Trophy size={32} color="var(--text-muted)" style={{ margin: "0 auto 12px" }} />
            <p style={{ fontWeight: 600, color: "var(--text-primary)", marginBottom: 4 }}>No battles yet!</p>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", marginBottom: 16 }}>
              Create your first match room and challenge an opponent to see your career stats.
            </p>
            <Link to="/match/new" className="btn btn-primary btn-sm">
              <Zap size={14} /> Start First Match
            </Link>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {recentMatches.map((m) => (
              <div
                key={m.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "14px 18px",
                  background: "var(--bg-tertiary)",
                  borderRadius: "var(--radius-md)",
                  border: "1px solid var(--border-subtle)",
                  gap: 12,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: "8px",
                      background: "rgba(139, 92, 246, 0.15)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "var(--accent-primary)",
                      fontWeight: 700,
                    }}
                  >
                    {m.topic[0].toUpperCase()}
                  </div>

                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontWeight: 700, textTransform: "capitalize" }}>{m.topic}</span>
                      <span
                        className={`badge ${
                          m.difficulty === "hard"
                            ? "badge-red"
                            : m.difficulty === "medium"
                            ? "badge-amber"
                            : "badge-green"
                        }`}
                        style={{ fontSize: "0.65rem", padding: "2px 6px" }}
                      >
                        {m.difficulty}
                      </span>
                    </div>
                    <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                      {new Date(m.created_at).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <span
                    className={`badge ${
                      m.status === "completed"
                        ? "badge-green"
                        : m.status === "active"
                        ? "badge-cyan"
                        : "badge-purple"
                    }`}
                  >
                    {m.status}
                  </span>
                  <Link
                    to={`/match/${m.id}`}
                    onClick={playClick}
                    className="btn btn-outline btn-sm"
                  >
                    View
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
