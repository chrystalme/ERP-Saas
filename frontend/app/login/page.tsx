"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { getRoleHomeRoute } from "@/lib/roleRoutes";
import DevFillButton, { SAMPLE_LOGIN } from "@/components/DevFill";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { login } = useAuth();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const user = await login(email, password);
      router.push(getRoleHomeRoute(user.role));
    } catch {
      setError("Invalid email or password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-brand"><span className="dot" /> ERP&nbsp;Suite</div>
        <h1>Sign in</h1>
        <p className="auth-sub">Access your ERP workspace.</p>
        {error && <div className="auth-error">{error}</div>}
        <form onSubmit={submit} noValidate>
          <div className="field">
            <label>Email<span className="req">*</span></label>
            <input
              type="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoFocus
            />
          </div>
          <div className="field">
            <label>Password<span className="req">*</span></label>
            <div className="pw-wrap">
              <input
                type={showPw ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="pw-toggle"
                onClick={() => setShowPw((s) => !s)}
                aria-label={showPw ? "Hide password" : "Show password"}
              >
                {showPw ? "🙈" : "👁"}
              </button>
            </div>
          </div>
          <button type="submit" disabled={loading || !email || !password}>
            {loading && <span className="btn-spinner" aria-hidden />}
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>
        {/* DEV-ONLY AUTO-FILL — remove before production */}
        <DevFillButton onFill={() => { setEmail(SAMPLE_LOGIN.email); setPassword(SAMPLE_LOGIN.password); }} />
        <p className="auth-foot">New here? <a href="/register">Create an account</a></p>
      </div>
    </div>
  );
}
