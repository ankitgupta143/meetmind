"use client";

import ResponsiveDialogPanel from "@/components/ui/responsive-dialog-panel";
import { useEffect, useState } from "react";
import Image from "next/image";
import { useAuth } from "@/context/AuthContext";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Key,
  Loader2,
  QrCode,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  disableTwoFactorApi,
  fetchTwoFactorStatusApi,
  setupTwoFactorApi,
  verifyAndEnableTwoFactorApi,
  regenerateBackupCodesApi,
} from "../services/settings.service";

export default function TwoFactorModal({ isOpen, onClose, user }) {
  const { logout } = useAuth();
  const [requiresSignIn, setRequiresSignIn] = useState(false);
  const isOAuthUser = user?.authProvider && user.authProvider !== "local";

  const [step, setStep] = useState("overview"); // "overview" | "setup" | "backup" | "disable"
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);

  // Setup state
  const [setupData, setSetupData] = useState(null); // { secret, otpauthUrl, qrCode, backupCodes }
  const [verifyCode, setVerifyCode] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedCodes, setCopiedCodes] = useState(false);

  // Disable state
  const [disablePassword, setDisablePassword] = useState("");
  const [disableCode, setDisableCode] = useState("");
  const [isDisabling, setIsDisabling] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [regenerateCode, setRegenerateCode] = useState("");

  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    queueMicrotask(() => {
      if (isMounted) setLoading(true);
    });

    fetchTwoFactorStatusApi()
      .then((data) => {
        if (isMounted) {
          setStatus(data);
          setStep(data?.enabled ? "enabled_overview" : "overview");
        }
      })
      .catch(() => {
        if (isMounted) {
          setStatus({ enabled: !!user?.twoFactor?.enabled });
          setStep(user?.twoFactor?.enabled ? "enabled_overview" : "overview");
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, user]);

  if (!isOpen) return null;

  const closeModal = () => {
    onClose();
    if (requiresSignIn) {
      setRequiresSignIn(false);
      void logout();
    }
  };

  const handleStartSetup = async () => {
    setLoading(true);
    try {
      const data = await setupTwoFactorApi();
      setSetupData(data);
      setVerifyCode("");
      setStep("setup");
    } catch (err) {
      toast.error(
        err.response?.data?.message || err.message || "Failed to initialize 2FA setup."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifySetup = async (e) => {
    e.preventDefault();
    if (!verifyCode || verifyCode.trim().length < 6) {
      toast.error("Please enter the 6-digit code from Microsoft Authenticator.");
      return;
    }

    setIsVerifying(true);
    try {
      await verifyAndEnableTwoFactorApi(verifyCode.trim());
      toast.success("Two-Factor Authentication verified successfully!");
      setStatus((prev) => ({ ...prev, enabled: true, enabledAt: new Date() }));
      setRequiresSignIn(true);
      setStep("backup");
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          err.message ||
          "Invalid code. Please check Microsoft Authenticator."
      );
    } finally {
      setIsVerifying(false);
    }
  };

  const handleDisable = async (e) => {
    e.preventDefault();
    if (!disableCode || disableCode.trim().length < 6) {
      toast.error("Please enter your current 6-digit code or backup code.");
      return;
    }

    setIsDisabling(true);
    try {
      await disableTwoFactorApi({
        password: isOAuthUser ? undefined : disablePassword,
        code: disableCode.trim(),
      });
      toast.success("Two-Factor Authentication has been disabled.");
      setStatus((prev) => ({ ...prev, enabled: false, enabledAt: null }));
      onClose();
      await logout();
      setStep("overview");
      setDisablePassword("");
      setDisableCode("");
    } catch (err) {
      toast.error(
        err.response?.data?.message || err.message || "Failed to disable 2FA."
      );
    } finally {
      setIsDisabling(false);
    }
  };

  const handleRegenerateCodes = async (event) => {
    event.preventDefault();
    setIsRegenerating(true);
    try {
      const data = await regenerateBackupCodesApi(regenerateCode.trim());
      setRegenerateCode("");
      setSetupData((prev) => ({ ...(prev || {}), backupCodes: data.backupCodes }));
      setStatus((prev) => ({ ...(prev || {}), backupCodesRemaining: data.backupCodes.length }));
      setStep("backup");
      toast.success("Fresh backup codes generated!");
    } catch (err) {
      toast.error(
        err.response?.data?.message || err.message || "Failed to regenerate backup codes."
      );
    } finally {
      setIsRegenerating(false);
    }
  };

  const copySecretKey = () => {
    if (!setupData?.secret) return;
    navigator.clipboard.writeText(setupData.secret);
    setCopiedKey(true);
    toast.success("Secret key copied to clipboard!");
    setTimeout(() => setCopiedKey(false), 2000);
  };

  const copyBackupCodes = () => {
    if (!setupData?.backupCodes) return;
    navigator.clipboard.writeText(setupData.backupCodes.join("\n"));
    setCopiedCodes(true);
    toast.success("All backup recovery codes copied!");
    setTimeout(() => setCopiedCodes(false), 2000);
  };

  const downloadBackupCodes = () => {
    if (!setupData?.backupCodes) return;
    const content = `MeetMind Two-Factor Authentication Backup Codes\nAccount: ${user?.email || "User"}\nGenerated: ${new Date().toISOString()}\n\nEach code can be used ONCE to sign in if you lose access to your authenticator app:\n\n${setupData.backupCodes.map((c, i) => `${i + 1}. ${c}`).join("\n")}\n\nKeep these codes in a safe, offline place.`;
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `meetmind-backup-codes-${Date.now()}.txt`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Backup codes downloaded!");
  };

  const formatSecret = (secret) => {
    if (!secret) return "";
    return secret.match(/.{1,4}/g)?.join(" ") || secret;
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          aria-hidden="true"
          className="fixed inset-0 bg-black/70 backdrop-blur-xs"
        />

        {/* Modal Window */}
        <ResponsiveDialogPanel as={motion.div} label="Two-factor authentication"
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="responsive-dialog relative w-full max-w-lg rounded-3xl border border-white/10 bg-slate-950 p-4 sm:p-6 shadow-2xl backdrop-blur-2xl sm:p-7 z-10 text-white"
        >
          {/* Header */}
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400">
                {status?.enabled ? (
                  <ShieldCheck className="size-5 text-emerald-400" />
                ) : (
                  <Shield className="size-5" />
                )}
              </span>
              <div>
                <h3 className="text-lg font-bold text-white">
                  Two-Factor Authentication (2FA)
                </h3>
                <p className="text-xs text-slate-400">
                  Protect your account with Microsoft Authenticator (TOTP).
                </p>
              </div>
            </div>
            <button
              onClick={closeModal}
              className="rounded-xl p-1 text-slate-400 hover:bg-white/10 hover:text-white transition cursor-pointer"
            >
              <X className="size-5" />
            </button>
          </div>

          {/* VIEW: Loading */}
          {loading && (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="size-7 animate-spin text-indigo-400" />
              <p className="mt-2 text-xs text-slate-400">Loading security status...</p>
            </div>
          )}

          {/* VIEW 1: Overview (When Disabled) */}
          {!loading && step === "overview" && (
            <div className="mt-5 space-y-4">
              <div className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-slate-900/60 p-4">
                <div className="flex items-center gap-3">
                  <Smartphone className="size-5 text-indigo-400" />
                  <div>
                    <p className="text-xs font-bold text-white">Authenticator App (TOTP)</p>
                    <p className="text-[11px] text-slate-400">
                      Microsoft Authenticator, Google Authenticator, or 1Password
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
                  Disabled
                </span>
              </div>

              <div className="rounded-2xl border border-indigo-500/20 bg-indigo-500/10 p-4 text-xs text-indigo-200">
                <div className="flex items-start gap-2.5">
                  <QrCode className="size-5 shrink-0 text-indigo-400 mt-0.5" />
                  <div>
                    <p className="font-bold text-white">How it works with Microsoft Authenticator:</p>
                    <p className="mt-1 leading-relaxed text-indigo-200/90 text-[11px]">
                      Each time you sign in, after entering your password you will enter a 6-digit rolling code generated by your Microsoft Authenticator app. This ensures only you can access your account even if someone steals your password.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3 pt-2 border-t border-white/[0.06]">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleStartSetup}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-600/30 hover:shadow-indigo-600/50 transition active:scale-95 cursor-pointer"
                >
                  <span>Set Up Microsoft Authenticator</span>
                  <ArrowRight className="size-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* VIEW 2: Setup (QR Code & Verify Code) */}
          {!loading && step === "setup" && setupData && (
            <div className="mt-4 space-y-4">
              <div className="rounded-2xl border border-white/[0.08] bg-slate-900/60 p-4">
                <p className="text-xs font-bold text-white mb-2">
                  Step 1: Scan this QR code in Microsoft Authenticator
                </p>
                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <div className="relative size-36 shrink-0 rounded-2xl bg-white p-2 shadow-md">
                    <Image
                      src={setupData.qrCode}
                      alt="2FA QR Code"
                      fill
                      unoptimized
                      className="object-contain p-2"
                    />
                  </div>
                  <div className="text-xs text-slate-300 space-y-1.5">
                    <p className="text-[11px] text-slate-400">
                      1. Open <strong>Microsoft Authenticator</strong> on your phone.
                    </p>
                    <p className="text-[11px] text-slate-400">
                      2. Tap <strong>+</strong> &rarr; Select <strong>Other (Google, Facebook, etc.)</strong>.
                    </p>
                    <p className="text-[11px] text-slate-400">
                      3. Scan this QR code with your camera.
                    </p>
                    <div className="pt-1">
                      <p className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                        Or enter secret key manually:
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <code className="rounded-lg bg-black/40 border border-white/10 px-2 py-1 font-mono text-[11px] text-indigo-300">
                          {formatSecret(setupData.secret)}
                        </code>
                        <button
                          type="button"
                          onClick={copySecretKey}
                          className="rounded-lg border border-white/10 bg-white/5 p-1 text-slate-300 hover:text-white transition cursor-pointer"
                          title="Copy key"
                        >
                          {copiedKey ? (
                            <Check className="size-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="size-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <form onSubmit={handleVerifySetup} className="space-y-3">
                <p className="text-xs font-bold text-white">
                  Step 2: Enter the 6-digit code shown in the app
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={6}
                    autoFocus
                    value={verifyCode}
                    onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, ""))}
                    placeholder="123456"
                    className="flex-1 rounded-xl border border-white/15 bg-slate-900/70 px-4 py-2.5 text-center font-mono text-lg tracking-widest text-white placeholder-slate-600 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  />
                  <button
                    type="submit"
                    disabled={isVerifying || verifyCode.length < 6}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-600/30 hover:shadow-indigo-600/50 transition active:scale-95 disabled:opacity-50 cursor-pointer"
                  >
                    {isVerifying ? (
                      <>
                        <Loader2 className="size-3.5 animate-spin" />
                        <span>Verifying...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="size-3.5" />
                        <span>Verify & Enable</span>
                      </>
                    )}
                  </button>
                </div>
              </form>

              <div className="flex justify-between pt-2 border-t border-white/[0.06] text-xs">
                <button
                  type="button"
                  onClick={() => setStep("overview")}
                  className="text-slate-400 hover:text-white transition cursor-pointer"
                >
                  &larr; Back
                </button>
              </div>
            </div>
          )}

          {/* VIEW 3: Backup Codes (After Setup) */}
          {!loading && step === "backup" && setupData && (
            <div className="mt-4 space-y-4">
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                  <CheckCircle2 className="size-4" />
                  <span>Two-Factor Authentication is Active!</span>
                </div>
                <p className="mt-1 text-[11px] text-emerald-200/90 leading-relaxed">
                  Save your emergency backup recovery codes now. You will need to sign in again after enabling two-factor authentication. If you ever lose access to your phone or Microsoft Authenticator, each code can be used once to access your account.
                </p>
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-slate-900/60 p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-white">Emergency Backup Codes:</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={copyBackupCodes}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:text-white transition cursor-pointer"
                    >
                      {copiedCodes ? (
                        <Check className="size-3 text-emerald-400" />
                      ) : (
                        <Copy className="size-3" />
                      )}
                      <span>Copy All</span>
                    </button>
                    <button
                      type="button"
                      onClick={downloadBackupCodes}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:text-white transition cursor-pointer"
                    >
                      <Download className="size-3" />
                      <span>Download .txt</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 mt-3">
                  {setupData.backupCodes.map((code, idx) => (
                    <div
                      key={code}
                      className="flex items-center justify-between rounded-xl bg-black/40 border border-white/10 px-3 py-1.5 font-mono text-xs text-indigo-300"
                    >
                      <span className="text-[10px] text-slate-500">{idx + 1}.</span>
                      <span className="font-bold">{code}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end pt-2 border-t border-white/[0.06]">
                <button
                  type="button"
                  onClick={() => {
                    setStep("enabled_overview");
                    closeModal();
                  }}
                  className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-600/30 hover:shadow-indigo-600/50 transition cursor-pointer"
                >
                  I&apos;ve Saved My Backup Codes
                </button>
              </div>
            </div>
          )}

          {/* VIEW 4: Enabled Overview */}
          {!loading && step === "regenerate" && (
            <form onSubmit={handleRegenerateCodes} className="mt-5 space-y-3">
              <p className="text-sm text-slate-300">Enter your authenticator or backup code to replace your recovery codes.</p>
              <input value={regenerateCode} onChange={(event) => setRegenerateCode(event.target.value)}
                maxLength={16} required placeholder="Verification code"
                className="h-10 w-full rounded-xl border border-white/15 bg-slate-900 px-3 text-white" />
              <div className="flex gap-3">
                <button type="button" onClick={() => setStep("enabled_overview")} className="text-xs text-slate-400">Cancel</button>
                <button type="submit" disabled={isRegenerating || regenerateCode.trim().length < 6}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">Generate codes</button>
              </div>
            </form>
          )}

          {!loading && step === "enabled_overview" && (
            <div className="mt-5 space-y-4">
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                    <ShieldCheck className="size-4" />
                    <span>Microsoft Authenticator Active</span>
                  </div>
                  <span className="rounded-full bg-emerald-500/20 border border-emerald-500/40 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                    Active &bull; Protected
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-emerald-200/90 leading-relaxed">
                  Your MeetMind account is secured with standard TOTP two-factor authentication. Each login requires your 6-digit authenticator code.
                </p>
                {status?.enabledAt && (
                  <p className="mt-2 text-[10px] font-mono text-emerald-300/80">
                    Active since: {new Date(status.enabledAt).toLocaleDateString()}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-slate-900/60 p-4">
                <div className="flex items-center gap-3">
                  <Key className="size-4 text-indigo-400" />
                  <div>
                    <p className="text-xs font-bold text-white">Emergency Backup Codes</p>
                    <p className="text-[11px] text-slate-400">
                      {status?.backupCodesRemaining !== undefined
                        ? `${status.backupCodesRemaining} unused recovery codes remaining`
                        : "One-time recovery codes configured"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isRegenerating}
                    onClick={() => setStep("regenerate")}
                    className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-1.5 text-xs font-semibold text-indigo-300 hover:bg-indigo-500/20 transition cursor-pointer disabled:opacity-50"
                  >
                    {isRegenerating ? "Generating..." : "Regenerate Codes"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep("disable")}
                    className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 transition cursor-pointer"
                  >
                    Disable 2FA
                  </button>
                </div>
              </div>

              <div className="flex justify-end pt-2 border-t border-white/[0.06]">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl bg-white/10 px-5 py-2 text-xs font-semibold text-white hover:bg-white/15 transition cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          )}

          {/* VIEW 5: Disable Confirmation */}
          {!loading && step === "disable" && (
            <form onSubmit={handleDisable} className="mt-5 space-y-4">
              <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4">
                <div className="flex items-center gap-2 text-rose-400 font-bold text-xs">
                  <ShieldAlert className="size-4" />
                  <span>Disable Two-Factor Authentication</span>
                </div>
                <p className="mt-1 text-[11px] text-rose-200/90">
                  Disabling 2FA will reduce your account security. To proceed, please confirm your credentials.
                </p>
              </div>

              {!isOAuthUser && (
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Account Password
                  </label>
                  <input
                    type="password"
                    required
                    value={disablePassword}
                    onChange={(e) => setDisablePassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-white/10 bg-slate-900/60 px-3.5 py-2.5 text-xs text-white placeholder-slate-500 outline-none focus:border-rose-500 transition"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  6-digit Authenticator Code (or Backup Code)
                </label>
                <input
                  type="text"
                  required
                  value={disableCode}
                  onChange={(e) => setDisableCode(e.target.value)}
                  placeholder="123456 or XXXX-XXXX"
                  className="w-full rounded-xl border border-white/10 bg-slate-900/60 px-3.5 py-2.5 text-xs text-white font-mono placeholder-slate-500 outline-none focus:border-rose-500 transition"
                />
              </div>

              <div className="flex justify-between items-center pt-2 border-t border-white/[0.06]">
                <button
                  type="button"
                  onClick={() => setStep("enabled_overview")}
                  className="text-xs text-slate-400 hover:text-white transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isDisabling}
                  className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2 text-xs font-bold text-white hover:bg-rose-500 transition cursor-pointer disabled:opacity-50"
                >
                  {isDisabling ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="size-3.5" />
                  )}
                  <span>Confirm & Disable</span>
                </button>
              </div>
            </form>
          )}
        </ResponsiveDialogPanel>
      </div>
    </AnimatePresence>
  );
}
