import { useEffect, useState } from "react";
import { Flame, CheckCircle, XCircle, Code, HelpCircle } from "lucide-react";
import type { Question } from "../lib/types";

interface QuestionCardProps {
  question: Question;
  questionIndex: number;
  totalQuestions: number;
  streak: number;
  submitting: boolean;
  lastAnswerStatus: "correct" | "incorrect" | null;
  onAnswer: (index: number) => void;
}

export function QuestionCard({
  question,
  questionIndex,
  totalQuestions,
  streak,
  submitting,
  lastAnswerStatus,
  onAnswer,
}: QuestionCardProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  // Keyboard shortcut listener (1, 2, 3, 4)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (submitting) return;
      const key = e.key;
      let index = -1;
      if (key === "1" || key === "a" || key === "A") index = 0;
      else if (key === "2" || key === "b" || key === "B") index = 1;
      else if (key === "3" || key === "c" || key === "C") index = 2;
      else if (key === "4" || key === "d" || key === "D") index = 3;

      if (index >= 0 && index < question.choices.length) {
        setSelectedIndex(index);
        onAnswer(index);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [question, submitting, onAnswer]);

  const handleSelect = (index: number) => {
    if (submitting) return;
    setSelectedIndex(index);
    onAnswer(index);
  };

  // Helper to parse question text and code blocks
  const renderPrompt = (prompt: string) => {
    if (prompt.includes("```")) {
      const parts = prompt.split("```");
      return (
        <div>
          <p style={{ fontSize: "1.15rem", fontWeight: 600, marginBottom: 12 }}>
            {parts[0]}
          </p>
          <pre style={{ margin: "12px 0", fontSize: "0.95rem" }}>
            <code>{parts[1]}</code>
          </pre>
          {parts[2] && <p style={{ fontSize: "1.05rem" }}>{parts[2]}</p>}
        </div>
      );
    }

    return (
      <h3
        style={{
          fontSize: "1.25rem",
          fontWeight: 700,
          lineHeight: 1.5,
          color: "var(--text-primary)",
        }}
      >
        {prompt}
      </h3>
    );
  };

  const choiceKeys = ["1", "2", "3", "4"];

  return (
    <div
      className={`glass-panel animate-scale-in ${
        lastAnswerStatus === "correct"
          ? "animate-fade-in"
          : lastAnswerStatus === "incorrect"
          ? "animate-shake"
          : ""
      }`}
      style={{
        padding: "32px 28px",
        position: "relative",
        overflow: "hidden",
        border:
          lastAnswerStatus === "correct"
            ? "1px solid var(--success)"
            : lastAnswerStatus === "incorrect"
            ? "1px solid var(--error)"
            : "1px solid var(--border-medium)",
        boxShadow:
          lastAnswerStatus === "correct"
            ? "0 0 30px var(--success-glow)"
            : lastAnswerStatus === "incorrect"
            ? "0 0 30px var(--error-glow)"
            : "var(--shadow-lg)",
        transition: "all var(--transition-normal)",
      }}
    >
      {/* Header with question number and streak */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 20,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span className="badge badge-purple">
            <HelpCircle size={12} /> Question {questionIndex + 1} of {totalQuestions}
          </span>
          {question.prompt.includes("```") && (
            <span className="badge badge-cyan">
              <Code size={12} /> Code Snippet
            </span>
          )}
        </div>

        {streak > 1 && (
          <div
            className="animate-float"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 5,
              background: "rgba(245, 158, 11, 0.15)",
              border: "1px solid rgba(245, 158, 11, 0.4)",
              color: "#fbbf24",
              fontWeight: 800,
              fontSize: "0.85rem",
              padding: "4px 12px",
              borderRadius: "var(--radius-full)",
              boxShadow: "0 0 15px rgba(245, 158, 11, 0.3)",
            }}
          >
            <Flame size={16} fill="#fbbf24" color="#fbbf24" />
            <span>{streak}x Combo Streak!</span>
          </div>
        )}
      </div>

      {/* Question Prompt */}
      <div style={{ marginBottom: 28 }}>{renderPrompt(question.prompt)}</div>

      {/* Choices Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr",
          gap: 12,
        }}
      >
        {question.choices.map((choice, i) => {
          const isSelected = selectedIndex === i;
          let btnStyle: React.CSSProperties = {
            display: "flex",
            alignItems: "center",
            gap: 14,
            padding: "16px 20px",
            fontSize: "1rem",
            fontWeight: 600,
            textAlign: "left",
            borderRadius: "var(--radius-md)",
            border: "1px solid var(--border-medium)",
            background: "var(--bg-tertiary)",
            color: "var(--text-primary)",
            cursor: submitting ? "not-allowed" : "pointer",
            transition: "all var(--transition-fast)",
            position: "relative",
            width: "100%",
          };

          if (isSelected) {
            if (lastAnswerStatus === "correct") {
              btnStyle.background = "var(--success-bg)";
              btnStyle.borderColor = "var(--success)";
              btnStyle.boxShadow = "0 0 15px var(--success-glow)";
            } else if (lastAnswerStatus === "incorrect") {
              btnStyle.background = "var(--error-bg)";
              btnStyle.borderColor = "var(--error)";
              btnStyle.boxShadow = "0 0 15px var(--error-glow)";
            } else {
              btnStyle.background = "var(--bg-card-hover)";
              btnStyle.borderColor = "var(--accent-cyan)";
            }
          }

          return (
            <button
              key={i}
              onClick={() => handleSelect(i)}
              disabled={submitting}
              style={btnStyle}
              className="glass-panel-interactive"
            >
              {/* Shortcut key badge */}
              <div
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: "6px",
                  background: isSelected ? "var(--accent-primary)" : "rgba(255, 255, 255, 0.08)",
                  color: isSelected ? "#fff" : "var(--text-secondary)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "0.85rem",
                  fontFamily: "var(--font-mono)",
                  fontWeight: 700,
                  flexShrink: 0,
                  border: "1px solid var(--border-subtle)",
                }}
              >
                {choiceKeys[i]}
              </div>

              <span style={{ flex: 1 }}>{choice}</span>

              {isSelected && lastAnswerStatus === "correct" && (
                <CheckCircle size={20} color="var(--success)" />
              )}
              {isSelected && lastAnswerStatus === "incorrect" && (
                <XCircle size={20} color="var(--error)" />
              )}
            </button>
          );
        })}
      </div>

      <div
        style={{
          marginTop: 18,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontSize: "0.75rem",
          color: "var(--text-muted)",
        }}
      >
        <span>Press 1-4 on your keyboard for speed</span>
        <span>{submitting ? "Checking answer..." : "Choose wisely"}</span>
      </div>
    </div>
  );
}
