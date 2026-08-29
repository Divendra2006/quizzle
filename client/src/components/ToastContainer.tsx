import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from "lucide-react";
import { useToast, type ToastType } from "../lib/useToast";

export function ToastContainer() {
  const { toasts, removeToast } = useToast();

  if (toasts.length === 0) return null;

  const getIcon = (type: ToastType) => {
    switch (type) {
      case "success":
        return <CheckCircle2 size={18} color="#10b981" />;
      case "error":
        return <AlertCircle size={18} color="#f43f5e" />;
      case "warning":
        return <AlertTriangle size={18} color="#fbbf24" />;
      default:
        return <Info size={18} color="#06b6d4" />;
    }
  };

  const getBorderColor = (type: ToastType) => {
    switch (type) {
      case "success":
        return "rgba(16, 185, 129, 0.4)";
      case "error":
        return "rgba(244, 63, 94, 0.4)";
      case "warning":
        return "rgba(251, 191, 36, 0.4)";
      default:
        return "rgba(6, 182, 212, 0.4)";
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        bottom: 24,
        right: 24,
        zIndex: 9999,
        display: "flex",
        flexDirection: "column",
        gap: 10,
        pointerEvents: "none",
        maxWidth: 380,
        width: "calc(100vw - 48px)",
      }}
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="animate-slide-up"
          style={{
            pointerEvents: "auto",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            padding: "12px 16px",
            background: "rgba(18, 20, 29, 0.95)",
            backdropFilter: "blur(12px)",
            border: `1px solid ${getBorderColor(t.type)}`,
            borderRadius: "12px",
            boxShadow: "0 10px 25px rgba(0, 0, 0, 0.5)",
            color: "#f8fafc",
            fontSize: "0.9rem",
            fontWeight: 500,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1 }}>
            {getIcon(t.type)}
            <span>{t.message}</span>
          </div>
          <button
            onClick={() => removeToast(t.id)}
            style={{
              background: "transparent",
              border: "none",
              color: "#94a3b8",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              padding: 2,
            }}
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
