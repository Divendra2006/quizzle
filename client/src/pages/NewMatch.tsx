import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Code2,
  Database,
  Terminal,
  Zap,
  Sparkles,
  Shield,
  Flame,
  Crown,
  Hash,
  ClipboardPaste,
  ArrowRight,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { api } from "../lib/api";
import type { Match } from "../lib/types";
import { useSound } from "../lib/useSound";
import { useToast } from "../lib/useToast";

interface TopicOption {
  id: string;
  name: string;
  desc: string;
  icon: React.ReactNode;
  color: string;
}

const TOPIC_OPTIONS: TopicOption[] = [
  {
    id: "javascript",
    name: "JavaScript & TS",
    desc: "Closures, async/await, prototypes, ES6+, and web internals.",
    icon: <Code2 size={24} />,
    color: "#f59e0b",
  },
  {
    id: "python",
    name: "Python",
    desc: "Data structures, generators, OOP, decorators, and GIL.",
    icon: <Terminal size={24} />,
    color: "#38bdf8",
  },
  {
    id: "sql",
    name: "SQL & Databases",
    desc: "Joins, indexing, transactions, ACID, and query optimization.",
    icon: <Database size={24} />,
    color: "#10b981",
  },
];

const DIFFICULTY_OPTIONS = [
  {
    id: "easy",
    name: "Easy",
    desc: "Standard concepts & fundamentals",
    icon: <Shield size={18} />,
    badgeClass: "badge-green",
  },
  {
    id: "medium",
    name: "Medium",
    desc: "Core mechanics & common traps",
    icon: <Flame size={18} />,
    badgeClass: "badge-amber",
  },
  {
    id: "hard",
    name: "Hard",
    desc: "Edge cases & advanced internals",
    icon: <Crown size={18} />,
    badgeClass: "badge-red",
  },
];

export function NewMatch() {
  const [topic, setTopic] = useState("javascript");
  const [difficulty, setDifficulty] = useState("medium");
  const [questionCount, setQuestionCount] = useState(5);
  const [joinId, setJoinId] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const navigate = useNavigate();
  const { playClick, playCorrect } = useSound();
  const { showToast } = useToast();

  async function createMatch() {
    playClick();
    setError(null);
    setCreating(true);
    try {
      const match = await api.post<Match>("/api/matches", {
        topic,
        difficulty,
        question_count: questionCount,
      });
      playCorrect();
      showToast("Battle room created!", "success");
      navigate(`/match/${match.id}`);
    } catch (err) {
      setError((err as Error).message);
      setCreating(false);
    }
  }

  function handleJoin() {
    if (!joinId.trim()) return;
    playClick();
    navigate(`/match/${joinId.trim()}`);
  }

  async function handlePaste() {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setJoinId(text.trim());
        showToast("Pasted match ID from clipboard", "info");
      }
    } catch {
      showToast("Unable to read clipboard", "error");
    }
  }

  return (
    <div className="app-container main-content animate-fade-in" style={{ maxWidth: 840 }}>
      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: 36 }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
          <span className="badge badge-purple">
            <Sparkles size={12} /> Arena Matchmaker
          </span>
        </div>
        <h1 style={{ fontSize: "2.2rem", fontWeight: 800, margin: "0 0 10px" }}>
          Configure Your Battle
        </h1>
        <p style={{ color: "var(--text-secondary)", fontSize: "0.95rem" }}>
          Select your arena parameters or enter an existing match code to challenge an opponent.
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 32 }}>
        {/* Match Creator Form Card */}
        <div className="glass-panel" style={{ padding: "32px 28px" }}>
          <h2 style={{ fontSize: "1.3rem", fontWeight: 700, marginBottom: 20, display: "flex", alignItems: "center", gap: 8 }}>
            <Zap size={20} color="var(--accent-primary)" />
            Step 1: Choose Arena Topic
          </h2>

          {/* Topic Cards */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 14,
              marginBottom: 28,
            }}
          >
            {TOPIC_OPTIONS.map((t) => {
              const isSelected = topic === t.id;
              return (
                <div
                  key={t.id}
                  onClick={() => {
                    playClick();
                    setTopic(t.id);
                  }}
                  style={{
                    padding: "18px 16px",
                    background: isSelected ? "var(--bg-elevated)" : "var(--bg-tertiary)",
                    border: isSelected ? "2px solid var(--accent-primary)" : "1px solid var(--border-medium)",
                    borderRadius: "var(--radius-md)",
                    cursor: "pointer",
                    transition: "all var(--transition-fast)",
                    boxShadow: isSelected ? "0 0 20px var(--accent-primary-glow)" : "none",
                  }}
                >
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: "10px",
                      background: `rgba(${t.color === "#f59e0b" ? "245, 158, 11" : t.color === "#38bdf8" ? "56, 189, 248" : "16, 185, 129"}, 0.15)`,
                      color: t.color,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      marginBottom: 12,
                    }}
                  >
                    {t.icon}
                  </div>
                  <h4 style={{ fontSize: "1.05rem", fontWeight: 700, marginBottom: 4, color: "var(--text-primary)" }}>
                    {t.name}
                  </h4>
                  <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", lineHeight: 1.4 }}>
                    {t.desc}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Difficulty Selection */}
          <h2 style={{ fontSize: "1.3rem", fontWeight: 700, marginBottom: 16, display: "flex", alignItems: "center", gap: 8 }}>
            <Flame size={20} color="var(--accent-pink)" />
            Step 2: Select Difficulty
          </h2>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: 12,
              marginBottom: 28,
            }}
          >
            {DIFFICULTY_OPTIONS.map((d) => {
              const isSelected = difficulty === d.id;
              return (
                <div
                  key={d.id}
                  onClick={() => {
                    playClick();
                    setDifficulty(d.id);
                  }}
                  style={{
                    padding: "14px 16px",
                    background: isSelected ? "var(--bg-elevated)" : "var(--bg-tertiary)",
                    border: isSelected ? "2px solid var(--accent-cyan)" : "1px solid var(--border-medium)",
                    borderRadius: "var(--radius-md)",
                    cursor: "pointer",
                    transition: "all var(--transition-fast)",
                    boxShadow: isSelected ? "0 0 15px var(--accent-cyan-glow)" : "none",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                    <span className={`badge ${d.badgeClass}`}>{d.icon} {d.name}</span>
                  </div>
                  <p style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>{d.desc}</p>
                </div>
              );
            })}
          </div>

          {/* Question Count Slider */}
          <h2 style={{ fontSize: "1.3rem", fontWeight: 700, marginBottom: 16, display: "flex", alignItems: "center", gap: 8 }}>
            <Sparkles size={20} color="var(--accent-cyan)" />
            Step 3: Question Count ({questionCount} questions)
          </h2>

          <div style={{ marginBottom: 32 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 12 }}>
              <input
                type="range"
                min={3}
                max={15}
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                style={{
                  flex: 1,
                  accentColor: "var(--accent-primary)",
                  cursor: "pointer",
                  height: 6,
                }}
              />
              <span
                style={{
                  width: 44,
                  textAlign: "center",
                  fontSize: "1.2rem",
                  fontWeight: 800,
                  fontFamily: "var(--font-mono)",
                  color: "var(--accent-cyan)",
                }}
              >
                {questionCount}
              </span>
            </div>

            {/* Presets */}
            <div style={{ display: "flex", gap: 8 }}>
              {[3, 5, 10, 15].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    playClick();
                    setQuestionCount(preset);
                  }}
                  className={`btn btn-sm ${questionCount === preset ? "btn-secondary" : "btn-outline"}`}
                  style={{ borderRadius: "var(--radius-sm)" }}
                >
                  {preset} Qs
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div
              className="animate-slide-up"
              style={{
                marginBottom: 20,
                padding: "12px 16px",
                background: "var(--error-bg)",
                border: "1px solid rgba(244, 63, 94, 0.3)",
                borderRadius: "var(--radius-md)",
                display: "flex",
                alignItems: "center",
                gap: 10,
                color: "var(--error)",
                fontSize: "0.9rem",
              }}
            >
              <AlertCircle size={18} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          <button
            onClick={createMatch}
            disabled={creating}
            className="btn btn-primary btn-lg"
            style={{ width: "100%", fontSize: "1.1rem" }}
          >
            {creating ? (
              <>
                <Loader2 size={20} className="animate-spin" /> Generating Arena Questions...
              </>
            ) : (
              <>
                <Zap size={20} /> Create Battle Lobby
              </>
            )}
          </button>
        </div>

        {/* Join Match Card */}
        <div
          className="glass-panel"
          style={{
            padding: "28px",
            background: "rgba(18, 20, 29, 0.7)",
            border: "1px solid var(--border-medium)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
            <Hash size={22} color="var(--accent-cyan)" />
            <h3 style={{ fontSize: "1.25rem", fontWeight: 700 }}>
              Join Existing Battle
            </h3>
          </div>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", marginBottom: 20 }}>
            Enter the Match ID shared by your rival to connect and start the duel immediately.
          </p>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <div style={{ flex: 1, minWidth: 260, position: "relative" }}>
              <input
                type="text"
                className="input-control"
                placeholder="Enter Match ID (UUID)"
                value={joinId}
                onChange={(e) => setJoinId(e.target.value)}
              />
            </div>

            <button
              type="button"
              onClick={handlePaste}
              className="btn btn-secondary"
              title="Paste from clipboard"
            >
              <ClipboardPaste size={18} /> Paste
            </button>

            <button
              type="button"
              onClick={handleJoin}
              disabled={!joinId.trim()}
              className="btn btn-primary"
            >
              Enter Arena <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
