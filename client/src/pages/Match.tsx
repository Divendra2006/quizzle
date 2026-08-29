import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  Copy,
  Check,
  Share2,
  AlertCircle,
  Loader2,
  Swords,
  Clock,
  ArrowLeft,
} from "lucide-react";
import { useMatchSocket } from "../lib/useMatchSocket";
import { useProfile } from "../lib/useProfile";
import { useToast } from "../lib/useToast";
import { useSound } from "../lib/useSound";
import { LiveRaceHud } from "../components/LiveRaceHud";
import { QuestionCard } from "../components/QuestionCard";
import { MatchResultModal } from "../components/MatchResultModal";

export function MatchPage() {
  const { matchId } = useParams<{ matchId: string }>();
  const { profile } = useProfile();
  const { showToast } = useToast();
  const { playClick, playCorrect } = useSound();

  const [copiedId, setCopiedId] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const {
    match,
    you,
    progress,
    yourProgress,
    opponentProgress,
    complete,
    opponentOnline,
    connecting,
    submitting,
    error,
    streak,
    lastAnswerStatus,
    currentQuestion,
    currentQuestionIndex,
    answer,
  } = useMatchSocket({
    matchId,
    onOpponentDisconnected: () => {
      showToast("Opponent disconnected! Waiting for reconnect...", "warning");
    },
    onOpponentReconnected: () => {
      showToast("Opponent reconnected to the arena!", "info");
    },
  });

  const copyMatchId = async () => {
    if (!matchId) return;
    playClick();
    await navigator.clipboard.writeText(matchId);
    setCopiedId(true);
    showToast("Match ID copied to clipboard!", "success");
    setTimeout(() => setCopiedId(false), 2000);
  };

  const copyShareLink = async () => {
    playClick();
    await navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    playCorrect();
    showToast("Battle link copied! Send it to your rival.", "success");
    setTimeout(() => setCopiedLink(false), 2000);
  };

  if (connecting) {
    return (
      <div
        className="app-container"
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "65vh",
          gap: 16,
        }}
      >
        <Loader2 size={40} className="animate-spin" color="var(--accent-cyan)" />
        <h3 style={{ fontSize: "1.2rem", fontWeight: 700 }}>Connecting to Battle Arena...</h3>
        <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>
          Synchronizing real-time websocket state
        </p>
      </div>
    );
  }

  if (error && !match) {
    return (
      <div className="app-container main-content animate-fade-in" style={{ maxWidth: 500 }}>
        <div
          className="glass-panel"
          style={{
            padding: 32,
            textAlign: "center",
            border: "1px solid var(--error)",
          }}
        >
          <AlertCircle size={40} color="var(--error)" style={{ margin: "0 auto 16px" }} />
          <h2 style={{ fontSize: "1.4rem", fontWeight: 700, marginBottom: 8 }}>Arena Error</h2>
          <p style={{ color: "var(--text-secondary)", marginBottom: 24 }}>{error}</p>
          <Link to="/" onClick={playClick} className="btn btn-primary">
            <ArrowLeft size={16} /> Return to Arena Hub
          </Link>
        </div>
      </div>
    );
  }

  if (!match) {
    return null;
  }

  const isPending = match.status === "pending";
  const isActive = match.status === "active";

  return (
    <div className="app-container main-content animate-fade-in" style={{ maxWidth: 760 }}>
      {/* Top Banner: Arena Info */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 20,
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Link
            to="/"
            onClick={playClick}
            className="btn btn-ghost btn-sm"
            style={{ borderRadius: "var(--radius-sm)" }}
          >
            <ArrowLeft size={16} /> Exit
          </Link>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <h2 style={{ fontSize: "1.25rem", fontWeight: 800, margin: 0, textTransform: "capitalize" }}>
                {match.topic} Arena
              </h2>
              <span
                className={`badge ${
                  match.difficulty === "hard"
                    ? "badge-red"
                    : match.difficulty === "medium"
                    ? "badge-amber"
                    : "badge-green"
                }`}
              >
                {match.difficulty}
              </span>
            </div>
            <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>
              ID: {match.id.substring(0, 8)}...
            </span>
          </div>
        </div>

        {/* Status Pill */}
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span
            className={`badge ${
              isPending ? "badge-amber" : isActive ? "badge-cyan" : "badge-green"
            }`}
          >
            {isPending ? "Waiting for Rival" : isActive ? "Battle in Progress" : "Match Complete"}
          </span>
        </div>
      </div>

      {/* WAITING FOR OPPONENT LOBBY */}
      {isPending && (
        <div
          className="glass-panel animate-scale-in"
          style={{
            padding: "40px 32px",
            textAlign: "center",
            border: "1px solid var(--border-glow)",
          }}
        >
          {/* Sonar Ping Visual */}
          <div
            style={{
              position: "relative",
              width: 80,
              height: 80,
              margin: "0 auto 24px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div
              style={{
                position: "absolute",
                inset: 0,
                borderRadius: "50%",
                background: "var(--accent-primary-glow)",
                animation: "sonarPing 2s cubic-bezier(0, 0.2, 0.8, 1) infinite",
              }}
            />
            <div
              style={{
                width: 60,
                height: 60,
                borderRadius: "50%",
                background: "var(--grad-primary)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#fff",
                boxShadow: "0 0 20px var(--accent-primary-glow)",
                zIndex: 1,
              }}
            >
              <Swords size={28} />
            </div>
          </div>

          <h2 style={{ fontSize: "1.6rem", fontWeight: 800, marginBottom: 8 }}>
            Waiting for Opponent to Join
          </h2>
          <p
            style={{
              color: "var(--text-secondary)",
              fontSize: "0.95rem",
              maxWidth: 480,
              margin: "0 auto 28px",
              lineHeight: 1.5,
            }}
          >
            Share this match link or room code with a friend or colleague. The battle will launch
            instantly the moment they enter!
          </p>

          {/* Share Box */}
          <div
            style={{
              background: "var(--bg-tertiary)",
              border: "1px solid var(--border-medium)",
              borderRadius: "var(--radius-lg)",
              padding: "20px",
              maxWidth: 520,
              margin: "0 auto 28px",
            }}
          >
            <div style={{ marginBottom: 16 }}>
              <span style={{ fontSize: "0.75rem", textTransform: "uppercase", color: "var(--text-muted)", fontWeight: 700 }}>
                Match Room ID
              </span>
              <div
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "1.05rem",
                  fontWeight: 700,
                  color: "var(--accent-cyan)",
                  padding: "8px 12px",
                  background: "rgba(0, 0, 0, 0.3)",
                  borderRadius: "var(--radius-sm)",
                  marginTop: 6,
                  wordBreak: "break-all",
                }}
              >
                {match.id}
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
              <button onClick={copyShareLink} className="btn btn-primary">
                {copiedLink ? <Check size={18} /> : <Share2 size={18} />}
                {copiedLink ? "Link Copied!" : "Copy Invite Link"}
              </button>
              <button onClick={copyMatchId} className="btn btn-secondary">
                {copiedId ? <Check size={18} /> : <Copy size={18} />}
                {copiedId ? "ID Copied" : "Copy ID"}
              </button>
            </div>
          </div>

          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              fontSize: "0.85rem",
              color: "var(--text-muted)",
            }}
          >
            <Clock size={16} />
            <span>Questions: {match.questions.length} · Topic: {match.topic}</span>
          </div>
        </div>
      )}

      {/* ACTIVE BATTLE ARENA */}
      {isActive && !complete && (
        <>
          {/* Live 1v1 Race HUD */}
          <LiveRaceHud
            yourProgress={yourProgress}
            opponentProgress={opponentProgress}
            opponentOnline={opponentOnline}
            totalQuestions={match.questions.length}
            yourUsername={profile?.username || "You"}
            opponentUsername="Opponent"
          />

          {/* Current Question or Waiting for Opponent */}
          {currentQuestion ? (
            <QuestionCard
              key={currentQuestion.id}
              question={currentQuestion}
              questionIndex={currentQuestionIndex}
              totalQuestions={match.questions.length}
              streak={streak}
              submitting={submitting}
              lastAnswerStatus={lastAnswerStatus}
              onAnswer={answer}
            />
          ) : (
            <div
              className="glass-panel animate-scale-in"
              style={{
                padding: "48px 32px",
                textAlign: "center",
                border: "1px solid var(--border-glow)",
              }}
            >
              <Loader2 size={40} className="animate-spin" color="var(--accent-cyan)" style={{ margin: "0 auto 16px" }} />
              <h3 style={{ fontSize: "1.4rem", fontWeight: 800, marginBottom: 8 }}>
                All Questions Answered!
              </h3>
              <p style={{ color: "var(--text-secondary)", fontSize: "0.95rem", maxWidth: 440, margin: "0 auto" }}>
                Waiting for your opponent to complete their final questions. Final scores and ELO updates will compute shortly...
              </p>
            </div>
          )}
        </>
      )}

      {/* MATCH RESULT MODAL */}
      {complete && you && match && (
        <MatchResultModal
          complete={complete}
          match={match}
          youId={you}
          progress={progress}
        />
      )}
    </div>
  );
}
