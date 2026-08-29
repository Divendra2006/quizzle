import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  History as HistoryIcon,
  Search,
  ArrowRight,
  Trophy,
  Loader2,
  AlertCircle,
  Clock,
  Swords,
  PlusCircle,
} from "lucide-react";
import { api } from "../lib/api";
import type { MatchSummary } from "../lib/types";
import { useSound } from "../lib/useSound";

export function History() {
  const [matches, setMatches] = useState<MatchSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTopic, setSearchTopic] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const { playClick } = useSound();

  useEffect(() => {
    api
      .get<MatchSummary[]>("/api/matches?limit=100")
      .then(setMatches)
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, []);

  const filteredMatches = useMemo(() => {
    if (!matches) return [];
    return matches.filter((m) => {
      const matchTopic = m.topic.toLowerCase().includes(searchTopic.toLowerCase());
      const matchStatus = statusFilter === "all" ? true : m.status === statusFilter;
      return matchTopic && matchStatus;
    });
  }, [matches, searchTopic, statusFilter]);

  const stats = useMemo(() => {
    if (!matches) return { total: 0, completed: 0, active: 0 };
    return {
      total: matches.length,
      completed: matches.filter((m) => m.status === "completed").length,
      active: matches.filter((m) => m.status === "active" || m.status === "pending").length,
    };
  }, [matches]);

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
        <p style={{ color: "var(--text-secondary)", fontSize: "0.95rem" }}>
          Retrieving battle archives...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="app-container main-content" style={{ maxWidth: 500 }}>
        <div
          className="glass-panel"
          style={{
            padding: 32,
            textAlign: "center",
            border: "1px solid var(--error)",
          }}
        >
          <AlertCircle size={40} color="var(--error)" style={{ margin: "0 auto 16px" }} />
          <h2 style={{ fontSize: "1.4rem", fontWeight: 700, marginBottom: 8 }}>Unable to load history</h2>
          <p style={{ color: "var(--text-secondary)", marginBottom: 20 }}>{error}</p>
          <button onClick={() => window.location.reload()} className="btn btn-primary">
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="app-container main-content animate-fade-in" style={{ maxWidth: 880 }}>
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 28,
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: "10px",
                background: "rgba(139, 92, 246, 0.15)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--accent-primary)",
              }}
            >
              <HistoryIcon size={20} />
            </div>
            <h1 style={{ fontSize: "1.8rem", fontWeight: 800, margin: 0 }}>Battle History</h1>
          </div>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>
            Complete archive of your past duels and competitive rating matches.
          </p>
        </div>

        <Link
          to="/match/new"
          onClick={playClick}
          className="btn btn-primary"
        >
          <PlusCircle size={16} /> New Battle
        </Link>
      </div>

      {/* Stats Overview */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 16,
          marginBottom: 28,
        }}
      >
        <div
          className="glass-panel"
          style={{ padding: "16px 20px", background: "var(--bg-tertiary)" }}
        >
          <div style={{ fontSize: "0.75rem", textTransform: "uppercase", color: "var(--text-muted)", fontWeight: 700 }}>
            Total Matches
          </div>
          <div style={{ fontSize: "1.6rem", fontWeight: 800, color: "var(--text-primary)", fontFamily: "var(--font-mono)" }}>
            {stats.total}
          </div>
        </div>

        <div
          className="glass-panel"
          style={{ padding: "16px 20px", background: "var(--bg-tertiary)" }}
        >
          <div style={{ fontSize: "0.75rem", textTransform: "uppercase", color: "var(--success)", fontWeight: 700 }}>
            Completed Duels
          </div>
          <div style={{ fontSize: "1.6rem", fontWeight: 800, color: "var(--text-primary)", fontFamily: "var(--font-mono)" }}>
            {stats.completed}
          </div>
        </div>

        <div
          className="glass-panel"
          style={{ padding: "16px 20px", background: "var(--bg-tertiary)" }}
        >
          <div style={{ fontSize: "0.75rem", textTransform: "uppercase", color: "var(--accent-cyan)", fontWeight: 700 }}>
            Active / Pending
          </div>
          <div style={{ fontSize: "1.6rem", fontWeight: 800, color: "var(--text-primary)", fontFamily: "var(--font-mono)" }}>
            {stats.active}
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div
        className="glass-panel"
        style={{
          padding: "16px 20px",
          marginBottom: 24,
          display: "flex",
          gap: 12,
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ position: "relative", flex: 1, minWidth: 220 }}>
          <Search
            size={16}
            color="var(--text-muted)"
            style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }}
          />
          <input
            type="text"
            className="input-control"
            placeholder="Search by topic..."
            value={searchTopic}
            onChange={(e) => setSearchTopic(e.target.value)}
            style={{ paddingLeft: 36, fontSize: "0.85rem" }}
          />
        </div>

        {/* Status Filter Buttons */}
        <div style={{ display: "flex", gap: 6 }}>
          {["all", "completed", "active", "pending"].map((st) => (
            <button
              key={st}
              onClick={() => {
                playClick();
                setStatusFilter(st);
              }}
              className={`btn btn-sm ${statusFilter === st ? "btn-secondary" : "btn-ghost"}`}
              style={{ textTransform: "capitalize" }}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Matches List */}
      {filteredMatches.length === 0 ? (
        <div
          className="glass-panel"
          style={{
            padding: "48px 24px",
            textAlign: "center",
            border: "1px dashed var(--border-medium)",
          }}
        >
          <Trophy size={40} color="var(--text-muted)" style={{ margin: "0 auto 16px" }} />
          <h3 style={{ fontSize: "1.2rem", fontWeight: 700, marginBottom: 6 }}>No Matches Found</h3>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", marginBottom: 20 }}>
            {searchTopic || statusFilter !== "all"
              ? "Try adjusting your filters or search terms."
              : "You haven't fought any trivia duels yet."}
          </p>
          <Link to="/match/new" onClick={playClick} className="btn btn-primary">
            <Swords size={16} /> Start a Match
          </Link>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {filteredMatches.map((m) => (
            <div
              key={m.id}
              className="glass-panel glass-panel-interactive"
              style={{
                padding: "18px 22px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 16,
                flexWrap: "wrap",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: "12px",
                    background: "var(--bg-tertiary)",
                    border: "1px solid var(--border-medium)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 800,
                    fontSize: "1.1rem",
                    color: "var(--accent-primary)",
                  }}
                >
                  {m.topic[0].toUpperCase()}
                </div>

                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                    <span style={{ fontWeight: 800, fontSize: "1.05rem", textTransform: "capitalize" }}>
                      {m.topic}
                    </span>
                    <span
                      className={`badge ${
                        m.difficulty === "hard"
                          ? "badge-red"
                          : m.difficulty === "medium"
                          ? "badge-amber"
                          : "badge-green"
                      }`}
                      style={{ fontSize: "0.7rem", padding: "2px 8px" }}
                    >
                      {m.difficulty}
                    </span>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: "0.8rem", color: "var(--text-muted)" }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                      <Clock size={12} />
                      {new Date(m.created_at).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                    <span style={{ fontFamily: "var(--font-mono)" }}>ID: {m.id.substring(0, 8)}...</span>
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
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
                  className="btn btn-secondary btn-sm"
                >
                  View Arena <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
