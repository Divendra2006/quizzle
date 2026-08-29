import { useState } from "react";
import { X, Check, Loader2 } from "lucide-react";
import { useProfile } from "../lib/useProfile";
import { useToast } from "../lib/useToast";
import { useSound } from "../lib/useSound";

interface EditUsernameModalProps {
  currentUsername: string;
  onClose: () => void;
}

export function EditUsernameModal({ currentUsername, onClose }: EditUsernameModalProps) {
  const [username, setUsername] = useState(currentUsername);
  const { updateUsername, updating } = useProfile();
  const { showToast } = useToast();
  const { playClick, playCorrect } = useSound();
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) {
      setError("Username cannot be empty");
      return;
    }
    if (username.trim().length < 3) {
      setError("Username must be at least 3 characters");
      return;
    }

    const res = await updateUsername(username.trim());
    if (res?.success) {
      playCorrect();
      showToast("Username updated successfully!", "success");
      onClose();
    } else if (res?.error) {
      setError(res.error);
    }
  };

  return (
    <div
      className="animate-fade-in"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 200,
        background: "rgba(0, 0, 0, 0.75)",
        backdropFilter: "blur(8px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div
        className="glass-panel animate-scale-in"
        style={{
          width: "100%",
          maxWidth: 420,
          padding: 28,
          position: "relative",
          border: "1px solid var(--border-glow)",
        }}
      >
        <button
          onClick={() => {
            playClick();
            onClose();
          }}
          style={{
            position: "absolute",
            top: 20,
            right: 20,
            background: "none",
            border: "none",
            color: "var(--text-muted)",
            cursor: "pointer",
          }}
        >
          <X size={20} />
        </button>

        <h3 style={{ fontSize: "1.3rem", fontWeight: 700, marginBottom: 8, color: "var(--text-primary)" }}>
          Edit Battle Handle
        </h3>
        <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginBottom: 20 }}>
          This is the name opponents will see when you duel in the arena.
        </p>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div>
            <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, marginBottom: 6, color: "var(--text-secondary)" }}>
              Player Tag
            </label>
            <input
              type="text"
              className="input-control"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setError(null);
              }}
              placeholder="e.g. NeoCoder"
              maxLength={24}
              autoFocus
            />
          </div>

          {error && (
            <p style={{ fontSize: "0.85rem", color: "var(--error)", fontWeight: 500 }}>
              {error}
            </p>
          )}

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                playClick();
                onClose();
              }}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={updating}>
              {updating ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
              {updating ? "Saving..." : "Save Handle"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
