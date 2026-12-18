"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { validateEmail, validatePassword } from "@/lib/validation";
import PasswordInput from "./PasswordInput";
import AuthDivider from "./AuthDivider";
import OAuthButtons from "./OAuthButtons";
import { ArrowRight, ArrowLeft, ShieldCheck, KeyRound, Smartphone } from "lucide-react";

export default function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  // 2FA challenge state
  const [isTwoFactorStep, setIsTwoFactorStep] = useState(false);
  const [isOAuthChallenge, setIsOAuthChallenge] = useState(false);
  const [twoFactorToken, setTwoFactorToken] = useState("");
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [isBackupCode, setIsBackupCode] = useState(false);
  const [twoFactorError, setTwoFactorError] = useState("");

  const { login, completeTwoFactorLogin } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("oauth2fa") === "1") queueMicrotask(() => {
        setIsOAuthChallenge(true);
        setIsTwoFactorStep(true);
      });
      const oauthError = params.get("error");
      if (oauthError) {
        toast.error(oauthError);
      }
    }
  }, []);

  const getRedirectPath = () => {
    let redirectPath = "/dashboard";
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const redirect = params.get("redirect");
      if (redirect && redirect.startsWith("/") && !redirect.startsWith("//") && !redirect.includes("\\")) {
        redirectPath = redirect;
      }
    }
    return redirectPath;
  };

  const validate = () => {
    const next = {
      email: validateEmail(email),
      password: validatePassword(password),
    };
    setErrors(next);
    return !next.email && !next.password;
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const result = await login(email, password);

      // Handle 2FA Challenge requirement
      if (result?.requiresTwoFactor) {
        setTwoFactorToken(result.twoFactorToken);
        setIsTwoFactorStep(true);
        toast.info(result.message || "Enter your Microsoft Authenticator code to continue.");
        return;
      }

      toast.success(result?.message || "Welcome back to MeetMind!");
      router.push(getRedirectPath());
    } catch (error) {
      toast.error(error.message || "Failed to sign in. Please check credentials.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleTwoFactorSubmit = async (event) => {
    event.preventDefault();
    const cleanCode = twoFactorCode.trim().replace(/\s+/g, "");
    if (!cleanCode) {
      setTwoFactorError("Please enter your verification code.");
      return;
    }

    setSubmitting(true);
    setTwoFactorError("");
    try {
      const result = await completeTwoFactorLogin({
        twoFactorToken,
        code: cleanCode,
        oauth: isOAuthChallenge,
      });

      toast.success(result?.message || "Two-factor authentication verified!");
      router.push(getRedirectPath());
    } catch (error) {
      const msg = error.message || "Invalid code. Please try again.";
      setTwoFactorError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const fieldClass = (hasError) =>
    `h-10 w-full rounded-xl border px-3.5 text-xs text-white placeholder-slate-500 outline-none transition disabled:opacity-50 ${
      hasError
        ? "border-rose-500 bg-slate-900 focus:ring-2 focus:ring-rose-500/20"
        : "border-white/[0.08] bg-slate-900 focus:border-indigo-500/60 focus:ring-2 focus:ring-indigo-500/20"
    }`;

  // RENDER 2FA CHALLENGE SCREEN
  if (isTwoFactorStep) {
    return (
      <div className="w-full max-w-sm">
        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
          <ShieldCheck size={12} className="text-emerald-400" />
          <span>TWO-FACTOR SECURITY</span>
        </div>

        <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          Security Verification
        </h1>
        <p className="mt-1 text-xs text-slate-400">
          {isBackupCode
            ? "Enter one of your 8-character emergency backup recovery codes."
            : "Open Microsoft Authenticator (or your TOTP app) and enter your 6-digit code."}
        </p>

        <form onSubmit={handleTwoFactorSubmit} className="mt-6 space-y-4">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                {isBackupCode ? (
                  <>
                    <KeyRound size={13} className="text-emerald-400" />
                    <span>Emergency Backup Code</span>
                  </>
                ) : (
                  <>
                    <Smartphone size={13} className="text-emerald-400" />
                    <span>6-Digit Authenticator Code</span>
                  </>
                )}
              </label>
            </div>

            <input
              type="text"
              autoFocus
              inputMode={isBackupCode ? "text" : "numeric"}
              maxLength={isBackupCode ? 9 : 6}
              value={twoFactorCode}
              onChange={(e) => {
                setTwoFactorCode(e.target.value.toUpperCase());
                if (twoFactorError) setTwoFactorError("");
              }}
              placeholder={isBackupCode ? "ABCD-1234" : "000000"}
              className={`h-12 w-full rounded-xl border px-3.5 text-center text-white placeholder-slate-600 outline-none transition disabled:opacity-50 font-mono ${
                isBackupCode ? "text-base tracking-widest font-semibold" : "text-2xl tracking-[0.3em] font-bold"
              } ${
                twoFactorError
                  ? "border-rose-500 bg-slate-900 focus:ring-2 focus:ring-rose-500/20"
                  : "border-white/[0.12] bg-slate-900 focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20"
              }`}
              disabled={submitting}
            />

            {twoFactorError && (
              <p className="mt-1.5 text-center text-[11px] font-medium text-rose-400">
                {twoFactorError}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary text-xs font-semibold text-primary-foreground transition hover:opacity-90 active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            <ShieldCheck size={14} />
            <span>{submitting ? "Verifying..." : "Verify & Sign In"}</span>
          </button>

          <div className="pt-2 flex flex-col items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setIsBackupCode(!isBackupCode);
                setTwoFactorCode("");
                setTwoFactorError("");
              }}
              className="text-xs font-medium text-slate-400 hover:text-emerald-400 transition"
            >
              {isBackupCode
                ? "Use 6-digit authenticator app code"
                : "Lost phone? Use an emergency backup code"}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsTwoFactorStep(false);
                  setIsOAuthChallenge(false);
                  const url = new URL(window.location.href);
                  url.searchParams.delete("oauth2fa");
                  window.history.replaceState(null, "", url);
                setTwoFactorCode("");
                setTwoFactorToken("");
                setTwoFactorError("");
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white transition"
            >
              <ArrowLeft size={13} />
              <span>Back to credentials</span>
            </button>
          </div>
        </form>
      </div>
    );
  }

  // RENDER NORMAL CREDENTIAL LOGIN SCREEN
  return (
    <div className="w-full max-w-sm">
      <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
        Sign in to MeetMind
      </h1>
      <p className="mt-1 text-xs text-slate-400">
        Review your recordings, notes and follow-ups.
      </p>

      <form onSubmit={handlePasswordSubmit} className="mt-6 space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-300">
            Email address
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e?.target ? e.target.value : e)}
            placeholder="you@company.com"
            className={fieldClass(errors.email)}
            disabled={submitting}
          />
          {errors.email && (
            <p className="mt-1 text-[11px] text-rose-400">{errors.email}</p>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-300">
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-semibold text-indigo-400 hover:text-indigo-300"
            >
              Forgot password?
            </Link>
          </div>
          <PasswordInput
            value={password}
            onChange={(e) => setPassword(e?.target ? e.target.value : e)}
            error={errors.password}
            disabled={submitting}
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary text-xs font-semibold text-primary-foreground transition hover:opacity-90 active:scale-95 disabled:opacity-50 cursor-pointer"
        >
          <span>{submitting ? "Signing in..." : "Sign in"}</span>
          <ArrowRight size={14} />
        </button>
      </form>

      <div className="mt-6">
        <AuthDivider />
        <div className="mt-4">
          <OAuthButtons />
        </div>
      </div>

      <p className="mt-6 text-center text-xs text-slate-400">
        Don&apos;t have an account?{" "}
        <Link
          href="/register"
          className="font-semibold text-indigo-400 hover:text-indigo-300"
        >
          Create account
        </Link>
      </p>
    </div>
  );
}
