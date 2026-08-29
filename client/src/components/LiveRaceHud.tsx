import { User, Wifi, WifiOff, Flag } from "lucide-react";
import type { PlayerProgress } from "../lib/types";

interface LiveRaceHudProps {
  yourId?: string;
  opponentId?: string | null;
  yourProgress?: PlayerProgress;
  opponentProgress?: PlayerProgress;
  opponentOnline: boolean;
  totalQuestions: number;
  yourUsername?: string;
  opponentUsername?: string;
}

export function LiveRaceHud({
  yourProgress,
  opponentProgress,
  opponentOnline,
  totalQuestions,
  yourUsername = "You",
  opponentUsername = "Opponent",
}: LiveRaceHudProps) {
  const yourAnswered = yourProgress?.answered ?? 0;
  const yourCorrect = yourProgress?.correct ?? 0;
  const oppAnswered = opponentProgress?.answered ?? 0;
  const oppCorrect = opponentProgress?.correct ?? 0;

  const total = totalQuestions || 1;
  const yourPct = Math.min(Math.round((yourAnswered / total) * 100), 100);
  const oppPct = Math.min(Math.round((oppAnswered / total) * 100), 100);

  return (
    <div
      className="glass-panel"
      style={{
        padding: "18px 22px",
        marginBottom: "24px",
        background: "rgba(18, 21, 32, 0.8)",
        border: "1px solid var(--border-medium)",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 16,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: "0.85rem", fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase", color: "var(--accent-cyan)" }}>
            Live Battle Track
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.8rem" }}>
          {opponentOnline ? (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                color: "#10b981",
                fontWeight: 600,
              }}
            >
              <Wifi size={14} /> Opponent Connected
            </span>
          ) : (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                color: "var(--error)",
                fontWeight: 600,
              }}
            >
              <WifiOff size={14} /> Opponent Reconnecting...
            </span>
          )}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {/* Your Track */}
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", marginBottom: 6 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, color: "var(--accent-cyan)" }}>
              <div
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: "50%",
                  background: "var(--accent-cyan)",
                  color: "#000",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "0.7rem",
                }}
              >
                <User size={12} />
              </div>
              <span>{yourUsername} (You)</span>
              <span className="badge badge-cyan" style={{ padding: "2px 6px", fontSize: "0.7rem" }}>
                {yourCorrect} correct
              </span>
            </div>
            <span style={{ fontWeight: 700, color: "var(--text-primary)", fontFamily: "var(--font-mono)" }}>
              {yourAnswered} / {total}
            </span>
          </div>

          <div
            style={{
              position: "relative",
              height: 12,
              background: "rgba(255, 255, 255, 0.06)",
              borderRadius: "var(--radius-full)",
              overflow: "hidden",
              border: "1px solid rgba(6, 182, 212, 0.2)",
            }}
          >
            <div
              style={{
                width: `${yourPct}%`,
                height: "100%",
                background: "linear-gradient(90deg, #06b6d4, #38bdf8)",
                borderRadius: "var(--radius-full)",
                boxShadow: "0 0 12px var(--accent-cyan-glow)",
                transition: "width 0.4s cubic-bezier(0.4, 0, 0.2, 1)",
              }}
            />
          </div>
        </div>

        {/* Opponent Track */}
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", marginBottom: 6 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, color: "var(--accent-pink)" }}>
              <div
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: "50%",
                  background: "var(--accent-pink)",
                  color: "#fff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "0.7rem",
                }}
              >
                <User size={12} />
              </div>
              <span>{opponentUsername}</span>
              <span className="badge badge-red" style={{ padding: "2px 6px", fontSize: "0.7rem" }}>
                {oppCorrect} correct
              </span>
            </div>
            <span style={{ fontWeight: 700, color: "var(--text-primary)", fontFamily: "var(--font-mono)" }}>
              {oppAnswered} / {total}
            </span>
          </div>

          <div
            style={{
              position: "relative",
              height: 12,
              background: "rgba(255, 255, 255, 0.06)",
              borderRadius: "var(--radius-full)",
              overflow: "hidden",
              border: "1px solid rgba(236, 72, 153, 0.2)",
            }}
          >
            <div
              style={{
                width: `${oppPct}%`,
                height: "100%",
                background: "linear-gradient(90deg, #a855f7, #ec4899)",
                borderRadius: "var(--radius-full)",
                boxShadow: "0 0 12px rgba(236, 72, 153, 0.4)",
                transition: "width 0.4s cubic-bezier(0.4, 0, 0.2, 1)",
              }}
            />
          </div>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          alignItems: "center",
          gap: 4,
          marginTop: 10,
          fontSize: "0.75rem",
          color: "var(--text-muted)",
        }}
      >
        <Flag size={12} color="#fbbf24" />
        <span>First to answer all correctly wins!</span>
      </div>
    </div>
  );
}
