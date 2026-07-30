"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { getRoleHomeRoute } from "@/lib/roleRoutes";
import DevFillButton, { SAMPLE_REGISTER } from "@/components/DevFill";

type Form = {
  email: string;
  password: string;
  confirm: string;
  // entity
  legalEntityName: string;
  entityType: string;
  registrationNumber: string;
  countryOfIncorp: string;
  registeredAddress: string;
  establishedDate: string;
  // rep
  repFullName: string;
  repPhone: string;
  repIdType: string;
  repIdNumber: string;
  isPep: boolean;
  acceptedTerms: boolean;
};

const EMPTY: Form = {
  email: "", password: "", confirm: "",
  legalEntityName: "", entityType: "LLC", registrationNumber: "",
  countryOfIncorp: "", registeredAddress: "", establishedDate: "",
  repFullName: "", repPhone: "", repIdType: "Passport",
  repIdNumber: "", isPep: false, acceptedTerms: false,
};

function validate(f: Form): Record<string, string> {
  const e: Record<string, string> = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) e.email = "Enter a valid email.";
  if (f.password.length < 8) e.password = "At least 8 characters.";
  if (f.confirm !== f.password) e.confirm = "Passwords do not match.";
  if (!f.legalEntityName.trim()) e.legalEntityName = "Required.";
  if (!f.registrationNumber.trim()) e.registrationNumber = "Required.";
  if (!/^[A-Za-z]{2}$/.test(f.countryOfIncorp)) e.countryOfIncorp = "2-letter ISO code.";
  if (!f.registeredAddress.trim()) e.registeredAddress = "Required.";
  if (!f.repFullName.trim()) e.repFullName = "Required.";
  if (!f.repPhone.trim()) e.repPhone = "Required.";
  if (!f.repIdNumber.trim()) e.repIdNumber = "Required.";
  if (!f.acceptedTerms) e.acceptedTerms = "You must accept the terms.";
  return e;
}

export default function RegisterPage() {
  const [f, setF] = useState<Form>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverErr, setServerErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const router = useRouter();
  const { login } = useAuth();

  const set = (k: keyof Form, v: string | boolean) => setF((p) => ({ ...p, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerErr("");
    const v = validate(f);
    setErrors(v);
    if (Object.keys(v).length) return;

    setLoading(true);
    try {
      const res = await api.post("/auth/register", {
        email: f.email,
        password: f.password,
        confirmPassword: f.confirm,
        legalEntityName: f.legalEntityName,
        entityType: f.entityType,
        registrationNumber: f.registrationNumber,
        countryOfIncorp: f.countryOfIncorp,
        registeredAddress: f.registeredAddress,
        establishedDate: f.establishedDate ? f.establishedDate : null,
        repFullName: f.repFullName,
        repPhone: f.repPhone,
        repIdType: f.repIdType,
        repIdNumber: f.repIdNumber,
        isPep: f.isPep,
        acceptedTerms: f.acceptedTerms,
      });
      const user = await login(f.email, f.password);
      router.push(getRoleHomeRoute(user.role));
    } catch (err: any) {
      const msg = err?.response?.data?.error;
      setServerErr(msg || "Registration failed. Please check your details.");
    } finally {
      setLoading(false);
    }
  };

  const field = (k: keyof Form, label: string, type = "text", opts?: { full?: boolean; placeholder?: string }) => (
    <div className={`field ${opts?.full ? "full" : ""}`}>
      <label>{label}<span className="req">*</span></label>
      <input
        type={type}
        placeholder={opts?.placeholder}
        value={f[k] as string}
        onChange={(e) => set(k, e.target.value)}
      />
      {errors[k] && <div className="err">{errors[k]}</div>}
    </div>
  );

  return (
    <div className="auth-shell">
      <div className="auth-card" style={{ maxWidth: 560 }}>
        <div className="auth-brand"><span className="dot" /> ERP&nbsp;Suite</div>
        <h1>Create your account</h1>
        <p className="auth-sub">Register your business. KYC details are collected up front.</p>
        {serverErr && <div className="auth-error">{serverErr}</div>}

        <form onSubmit={submit} noValidate>
          <div className="auth-section">
            <h2>Account</h2>
            <div className="auth-grid">
              {field("email", "Email", "email", { placeholder: "you@company.com" })}
              <div className="field">
                <label>Password<span className="req">*</span></label>
                <div className="pw-wrap">
                  <input
                    type={showPw ? "text" : "password"}
                    placeholder="Min. 8 characters"
                    value={f.password}
                    onChange={(e) => set("password", e.target.value)}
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
                {errors.password && <div className="err">{errors.password}</div>}
              </div>
              <div className="field">
                <label>Confirm password<span className="req">*</span></label>
                <div className="pw-wrap">
                  <input
                    type={showConfirm ? "text" : "password"}
                    placeholder="Re-enter password"
                    value={f.confirm}
                    onChange={(e) => set("confirm", e.target.value)}
                  />
                  <button
                    type="button"
                    className="pw-toggle"
                    onClick={() => setShowConfirm((s) => !s)}
                    aria-label={showConfirm ? "Hide password" : "Show password"}
                  >
                    {showConfirm ? "🙈" : "👁"}
                  </button>
                </div>
                {errors.confirm && <div className="err">{errors.confirm}</div>}
              </div>
            </div>
          </div>

          <div className="auth-section">
            <h2>Business entity</h2>
            <div className="auth-grid">
              {field("legalEntityName", "Legal entity name", "text", { full: true })}
              <div className="field">
                <label>Entity type<span className="req">*</span></label>
                <select value={f.entityType} onChange={(e) => set("entityType", e.target.value)}>
                  <option>SoleProprietor</option>
                  <option>LLC</option>
                  <option>Corporation</option>
                  <option>Partnership</option>
                </select>
              </div>
              {field("registrationNumber", "Registration / VAT no.")}
              {field("countryOfIncorp", "Country (ISO)", "text", { placeholder: "e.g. US" })}
              {field("establishedDate", "Established date", "date")}
              {field("registeredAddress", "Registered address", "text", { full: true })}
            </div>
          </div>

          <div className="auth-section">
            <h2>Authorized representative</h2>
            <div className="auth-grid">
              {field("repFullName", "Full legal name", "text", { full: true })}
              {field("repPhone", "Phone")}
              <div className="field">
                <label>ID type<span className="req">*</span></label>
                <select value={f.repIdType} onChange={(e) => set("repIdType", e.target.value)}>
                  <option>Passport</option>
                  <option>NationalId</option>
                  <option>DriversLicense</option>
                </select>
              </div>
              {field("repIdNumber", "ID number", "text", { full: true })}
            </div>
          </div>

          <div className="auth-section">
            <label className="auth-check">
              <input
                type="checkbox"
                checked={f.isPep}
                onChange={(e) => set("isPep", e.target.checked)}
              />
              <span>This representative is a Politically Exposed Person (PEP).</span>
            </label>
            <label className="auth-check">
              <input
                type="checkbox"
                checked={f.acceptedTerms}
                onChange={(e) => set("acceptedTerms", e.target.checked)}
              />
              <span>I accept the <a href="#">Terms of Service</a> and Privacy Policy.</span>
            </label>
            {errors.acceptedTerms && <div className="err">{errors.acceptedTerms}</div>}
          </div>

          <button type="submit" disabled={loading}>
            {loading && <span className="btn-spinner" aria-hidden />}
            {loading ? "Creating account…" : "Create account"}
          </button>
          {/* DEV-ONLY AUTO-FILL — remove before production */}
          <DevFillButton onFill={() => {
            (Object.keys(SAMPLE_REGISTER) as (keyof typeof SAMPLE_REGISTER)[]).forEach((k) =>
              set(k as keyof Form, SAMPLE_REGISTER[k] as string | boolean)
            );
          }} />
        </form>

        <p className="auth-foot">Already registered? <a href="/login">Sign in</a></p>
      </div>
    </div>
  );
}
