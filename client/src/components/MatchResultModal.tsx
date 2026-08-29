import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import confetti from "canvas-confetti";
import { Trophy, ArrowUpRight, ArrowDownRight, RefreshCw, Home, Zap } from "lucide-react";
import type { CompleteMatchResult, Match, PlayerProgress } from "../lib/types";
import { useSound } from "../lib/useSound";

interface MatchResultModalProps {
  complete: CompleteMatchResult;
  match: Match;
  youId: string;
  progress: PlayerProgress[];
}

export function MatchResultModal({ complete, match, youId, progress }: MatchResultModalProps) {
  const navigate = useNavigate();
  const { playClick } = useSound();

  const isPlayerA = match.player_a === youId;
  const ratingBefore = isPlayerA ? complete.rating_a_before : complete.rating_b_before ?? 1200;
  const ratingAfter = isPlayerA ? complete.rating_a_after : complete.rating_b_after ?? 1200;
  const ratingDiff = ratingAfter - ratingBefore;

  const youProgress = progress.find((p) => p.user_id === youId);
  const opponentId = isPlayerA ? match.player_b : match.player_a;
  const oppProgress = progress.find((p) => p.user_id === opponentId);

  const youCorrect = youProgress?.correct ?? 0;
  const oppCorrect = oppProgress?.correct ?? 0;

  const isWon = ratingDiff > 0 || youCorrect > oppCorrect;
  const isDraw = ratingDiff === 0 && youCorrect === oppCorrect;

  useEffect(() => {
    if (isWon) {
      // Fire confetti blasts
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
          colors: ["#8b5cf6", "#06b6d4", "#ec4899", "#10b981", "#fbbf24"],
        });
        setTimeout(() => {
          confetti({
            particleCount: 50,
            angle: 60,
            spread: 55,
            origin: { x: 0 },
          });
          confetti({
            particleCount: 50,
            angle: 120,
            spread: 55,
            origin: { x: 1 },
          });
        }, 300);
      } catch {
        // Safe fallback if canvas is not supported
      }
    }
  }, [isWon]);

  return (
    <div
      className="animate-fade-in"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 200,
        background: "rgba(0, 0, 0, 0.85)",
        backdropFilter: "blur(12px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
      }}
    >
      <div
        className="glass-panel animate-scale-in"
        style={{
          width: "100%",
          maxWidth: 480,
          padding: 36,
          textAlign: "center",
          border: isWon ? "1px solid rgba(16, 185, 129, 0.5)" : "1px solid var(--border-glow)",
          boxShadow: isWon ? "0 0 50px rgba(16, 185, 129, 0.3)" : "var(--shadow-lg)",
        }}
      >
        {/* Trophy / Result Icon */}
        <div
          style={{
            width: 72,
            height: 72,
            borderRadius: "50%",
            background: isWon
              ? "linear-gradient(135deg, #10b981, #06b6d4)"
              : isDraw
              ? "linear-gradient(135deg, #fbbf24, #f59e0b)"
              : "linear-gradient(135deg, #f43f5e, #ec4899)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 20px",
            boxShadow: isWon ? "0 0 30px rgba(16, 185, 129, 0.5)" : "0 0 30px rgba(244, 63, 94, 0.4)",
          }}
        >
          <Trophy size={36} color="#ffffff" />
        </div>

        <h2 style={{ fontSize: "2rem", fontWeight: 800, marginBottom: 6 }}>
          {isWon ? "Victory!" : isDraw ? "Honorable Draw!" : "Defeat"}
        </h2>
        <p style={{ color: "var(--text-secondary)", fontSize: "0.95rem", marginBottom: 24 }}>
          {isWon
            ? "Outstanding performance! You crushed the trivia duel."
            : isDraw
            ? "A tie game between two skilled minds!"
            : "A tough battle. Review and bounce back stronger!"}
        </p>

        {/* Rating Progression Card */}
        <div
          style={{
            background: "var(--bg-tertiary)",
            border: "1px solid var(--border-medium)",
            borderRadius: "var(--radius-md)",
            padding: "16px 20px",
            display: "flex",
            justifyContent: "space-around",
            alignItems: "center",
            marginBottom: 24,
          }}
        >
          <div>
            <span style={{ fontSize: "0.75rem", textTransform: "uppercase", color: "var(--text-muted)", fontWeight: 700 }}>
              Before
            </span>
            <div style={{ fontSize: "1.25rem", fontWeight: 700, color: "var(--text-secondary)", fontFamily: "var(--font-mono)" }}>
              {ratingBefore}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 2,
            }}
          >
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 3,
                fontWeight: 800,
                fontSize: "1rem",
                color: ratingDiff >= 0 ? "var(--success)" : "var(--error)",
              }}
            >
              {ratingDiff >= 0 ? <ArrowUpRight size={18} /> : <ArrowDownRight size={18} />}
              {ratingDiff >= 0 ? `+${ratingDiff}` : ratingDiff} ELO
            </span>
            <span style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>Rating Change</span>
          </div>

          <div>
            <span style={{ fontSize: "0.75rem", textTransform: "uppercase", color: "var(--text-muted)", fontWeight: 700 }}>
              After
            </span>
            <div
              style={{
                fontSize: "1.35rem",
                fontWeight: 800,
                color: "var(--text-primary)",
                fontFamily: "var(--font-mono)",
              }}
            >
              {ratingAfter}
            </div>
          </div>
        </div>

        {/* Score comparison */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 12,
            marginBottom: 28,
          }}
        >
          <div
            style={{
              padding: "12px",
              background: "rgba(6, 182, 212, 0.08)",
              border: "1px solid rgba(6, 182, 212, 0.2)",
              borderRadius: "var(--radius-md)",
            }}
          >
            <span style={{ fontSize: "0.75rem", color: "var(--accent-cyan)", fontWeight: 700 }}>YOUR SCORE</span>
            <div style={{ fontSize: "1.4rem", fontWeight: 800, color: "#fff" }}>
              {youCorrect} / {match.questions.length}
            </div>
          </div>

          <div
            style={{
              padding: "12px",
              background: "rgba(236, 72, 153, 0.08)",
              border: "1px solid rgba(236, 72, 153, 0.2)",
              borderRadius: "var(--radius-md)",
            }}
          >
            <span style={{ fontSize: "0.75rem", color: "var(--accent-pink)", fontWeight: 700 }}>OPPONENT SCORE</span>
            <div style={{ fontSize: "1.4rem", fontWeight: 800, color: "#fff" }}>
              {oppCorrect} / {match.questions.length}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <button
            onClick={() => {
              playClick();
              navigate("/match/new");
            }}
            className="btn btn-primary btn-lg"
            style={{ width: "100%" }}
          >
            <Zap size={18} />
            Battle Again
          </button>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <button
              onClick={() => {
                playClick();
                window.location.reload();
              }}
              className="btn btn-secondary"
            >
              <RefreshCw size={16} /> Replay
            </button>

            <Link
              to="/"
              onClick={playClick}
              className="btn btn-outline"
            >
              <Home size={16} /> Dashboard
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
