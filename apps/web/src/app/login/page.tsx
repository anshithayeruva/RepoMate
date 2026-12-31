"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { login, register } from "@/services/auth.service";
import styles from "./login.module.css";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register(name, email, password);
      }
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.brand}>
        <img
          src="/logo-mark.svg"
          alt="RepoMate"
          width={42}
          height={42}
          style={{ display: "block" }}
        />
        <span className={styles.brandName}>RepoMate</span>
      </div>

      <div className={styles.authCard}>
        <div className={styles.tabs} role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`${styles.tab} ${mode === "login" ? styles.tabActive : ""}`}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "register"}
            onClick={() => {
              setMode("register");
              setError(null);
            }}
            className={`${styles.tab} ${mode === "register" ? styles.tabActive : ""}`}
          >
            Create Account
          </button>
        </div>

        <div style={{ marginBottom: 20 }}>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 650 }}>
            {mode === "login" ? "Welcome back" : "Create your account"}
          </h1>
          <p style={{ margin: "6px 0 0 0", fontSize: 13, color: "var(--text-secondary)" }}>
            {mode === "login"
              ? "Sign in with your RepoMate credentials to continue."
              : "Register an engineer account to access RepoMate."}
          </p>
        </div>

        {error && (
          <div
            role="alert"
            style={{
              marginBottom: 16,
              padding: "10px 12px",
              borderRadius: "var(--radius-sm)",
              background: "rgba(199, 126, 136, 0.14)",
              border: "1px solid rgba(199, 126, 136, 0.36)",
              color: "var(--accent-error)",
              fontSize: 13,
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {mode === "register" && (
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Full Name</span>
              <div className={styles.inputWrap}>
                <User size={15} color="var(--text-muted)" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Engineer Name"
                  className={styles.input}
                />
              </div>
            </label>
          )}

          <label className={styles.field}>
            <span className={styles.fieldLabel}>Email</span>
            <div className={styles.inputWrap}>
              <Mail size={15} color="var(--text-muted)" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className={styles.input}
              />
            </div>
          </label>

          <label className={styles.field}>
            <span className={styles.fieldLabel}>Password</span>
            <div className={styles.inputWrap}>
              <Lock size={15} color="var(--text-muted)" />
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={styles.input}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                style={{ background: "transparent", border: "none", color: "var(--text-muted)", padding: 2 }}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </label>

          <Button type="submit" variant="primary" disabled={submitting} style={{ height: 42, marginTop: 4 }}>
            {submitting
              ? "Authenticating..."
              : mode === "login"
              ? "Sign In"
              : "Create Account"}
          </Button>
        </form>
      </div>
    </div>
  );
}
