import { useState } from "react";
import { supabase } from "../lib/supabase";

export function Login() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function signInWithGoogle() {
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
    // On success the browser redirects to Google, so nothing else to do here.
  }

  return (
    <div style={{ maxWidth: 320, margin: "4rem auto", textAlign: "center" }}>
      <h1>KuizoSphere</h1>
      <button onClick={signInWithGoogle} disabled={loading} style={{ padding: "0.6rem 1.2rem" }}>
        {loading ? "Redirecting..." : "Continue with Google"}
      </button>
      {error && <p style={{ color: "crimson" }}>{error}</p>}
    </div>
  );
}
