import { useState } from "react";
import { Swords, Zap, Trophy, Code2, Users, ShieldAlert, Sparkles, Loader2 } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useSound } from "../lib/useSound";

export function Login() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { playClick } = useSound();

  async function signInWithGoogle() {
    playClick();
    setError(null);
    setLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
    if (error) {
      setError(error.message);
      setLoading(false);
    }
  }

  const features = [
    {
      icon: <Swords size={20} color="#8b5cf6" />,
      title: "Real-time 1v1 Duels",
      desc: "Fast-paced, head-to-head multiplayer trivia arena.",
    },
    {
      icon: <Trophy size={20} color="#fbbf24" />,
      title: "Ranked ELO Ladder",
      desc: "Climb from Novice to Grandmaster tier with every victory.",
    },
    {
      icon: <Code2 size={20} color="#06b6d4" />,
      title: "Code & Tech Trivia",
      desc: "Challenging questions across JS, Python, SQL, and CS concepts.",
    },
    {
      icon: <Zap size={20} color="#ec4899" />,
      title: "Live Speed Progress",
      desc: "Race track HUD with keyboard shortcuts and combo streaks.",
    },
  ];

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        padding: "40px 20px",
        position: "relative",
      }}
    >
      {/* Ambient background glow */}
      <div
        style={{
          position: "absolute",
          top: "20%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          width: 500,
          height: 500,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(139, 92, 246, 0.15) 0%, transparent 70%)",
          pointerEvents: "none",
        }}
      />

      <div
        className="glass-panel animate-scale-in"
        style={{
          width: "100%",
          maxWidth: 460,
          padding: "40px 32px",
          textAlign: "center",
          border: "1px solid var(--border-glow)",
          boxShadow: "0 20px 50px rgba(0, 0, 0, 0.5)",
          position: "relative",
          zIndex: 1,
        }}
      >
        {/* Brand Icon */}
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: "16px",
            background: "var(--grad-primary)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#ffffff",
            margin: "0 auto 20px",
            boxShadow: "0 0 30px var(--accent-primary-glow)",
          }}
        >
          <Swords size={34} />
        </div>

        {/* Title */}
        <div style={{ display: "inline-flex", alignItems: "center", gap: 6, marginBottom: 12 }}>
          <span className="badge badge-purple">
            <Sparkles size={12} /> Competitive Tech Trivia
          </span>
        </div>

        <h1
          style={{
            fontSize: "2.4rem",
            fontWeight: 800,
            letterSpacing: "-0.03em",
            marginBottom: "12px",
            lineHeight: 1.15,
          }}
        >
          QUIZ<span style={{ color: "var(--accent-cyan)" }}>ZLE</span>
        </h1>

        <p
          style={{
            color: "var(--text-secondary)",
            fontSize: "0.95rem",
            marginBottom: "32px",
            lineHeight: 1.5,
          }}
        >
          Enter the arena. Duel fellow engineers in real-time tech trivia and climb the ranked ladder.
        </p>

        {/* OAuth Button */}
        <button
          onClick={signInWithGoogle}
          disabled={loading}
          className="btn btn-primary btn-lg"
          style={{
            width: "100%",
            fontSize: "1rem",
            gap: 12,
            padding: "14px",
            position: "relative",
            overflow: "hidden",
          }}
        >
          {loading ? (
            <>
              <Loader2 size={20} className="animate-spin" />
              <span>Connecting to Google...</span>
            </>
          ) : (
            <>
              <svg width="20" height="20" viewBox="0 0 24 24">
                <path
                  fill="#fff"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#fff"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#fff"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#fff"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Continue with Google</span>
            </>
          )}
        </button>

        {error && (
          <div
            className="animate-slide-up"
            style={{
              marginTop: 18,
              padding: "10px 14px",
              background: "var(--error-bg)",
              border: "1px solid rgba(244, 63, 94, 0.3)",
              borderRadius: "var(--radius-md)",
              display: "flex",
              alignItems: "center",
              gap: 8,
              color: "var(--error)",
              fontSize: "0.85rem",
              textAlign: "left",
            }}
          >
            <ShieldAlert size={16} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {/* Feature Highlights Grid */}
        <div
          style={{
            marginTop: 36,
            paddingTop: 28,
            borderTop: "1px solid var(--border-subtle)",
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 16,
            textAlign: "left",
          }}
        >
          {features.map((f, i) => (
            <div key={i} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                {f.icon}
                <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--text-primary)" }}>
                  {f.title}
                </span>
              </div>
              <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", lineHeight: 1.4 }}>
                {f.desc}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div
        style={{
          marginTop: 24,
          display: "flex",
          alignItems: "center",
          gap: 6,
          fontSize: "0.8rem",
          color: "var(--text-muted)",
        }}
      >
        <Users size={14} />
        <span>Join thousands of engineers dueling worldwide</span>
      </div>
    </div>
  );
}
