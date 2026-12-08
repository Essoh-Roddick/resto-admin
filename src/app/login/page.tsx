
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { homeFor } from "@/lib/roles";
import type { LoginResponse, MfaEnableResponse, MfaSetupResponse, SessionResponse } from "@/lib/types";
import { Button, Card, Input, Loading } from "@/components/ui";

type Step =
  | { kind: "login" }
  | { kind: "setup"; mfaToken: string; secret: string; otpauthUri: string; message?: string }
  | { kind: "recovery"; codes: string[]; session: SessionResponse }
  | { kind: "verify"; mfaToken: string };

export default function LoginPage() {
  const { user, loading, setSession } = useAuth();
  const router = useRouter();

  const [step, setStep] = useState<Step>({ kind: "login" });
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [savedRecovery, setSavedRecovery] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Already logged in? Go straight to the first page for this role.
  useEffect(() => {
    if (!loading && user && step.kind !== "recovery") {
      router.replace(homeFor(user.adminRole));
    }
  }, [user, loading, step.kind, router]);

  function finishLogin(res: SessionResponse) {
    setSession(res.user, res.accessToken);
    router.replace(homeFor(res.user.adminRole));
  }

  async function onLogin(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await api<LoginResponse>("/auth/login", {
        method: "POST",
        body: { identifier: identifier.trim(), password },
      });
      if ("accessToken" in res) {
        finishLogin(res);
      } else if (res.mfaSetupRequired) {
        const setup = await api<MfaSetupResponse>("/auth/admin/mfa/setup", {
          method: "POST",
          body: { mfaToken: res.mfaToken },
        });
        setCode("");
        setStep({ kind: "setup", mfaToken: res.mfaToken, ...setup });
      } else {
        setCode("");
        setStep({ kind: "verify", mfaToken: res.mfaToken });
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  }

  async function onEnableMfa(e: FormEvent) {
    e.preventDefault();
    if (step.kind !== "setup") return;
    setBusy(true);
    setError(null);
    try {
      const res = await api<MfaEnableResponse>("/auth/admin/mfa/enable", {
        method: "POST",
        body: { mfaToken: step.mfaToken, code: code.trim() },
      });
      setSavedRecovery(false);
      setStep({ kind: "recovery", codes: res.recoveryCodes, session: { user: res.user, accessToken: res.accessToken } });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Invalid code.");
    } finally {
      setBusy(false);
    }
  }

  async function onVerifyMfa(e: FormEvent) {
    e.preventDefault();
    if (step.kind !== "verify") return;
    setBusy(true);
    setError(null);
    try {
      const res = await api<SessionResponse>("/auth/admin/mfa/verify", {
        method: "POST",
        body: { mfaToken: step.mfaToken, code: code.trim() },
      });
      finishLogin(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Invalid code.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <Loading />;

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <Card className="w-full max-w-md space-y-5">
        <div>
          <h1 className="text-xl font-bold">Resto Admin</h1>
          <p className="text-sm text-slate-500">
            {step.kind === "login" && "Sign in with your admin account."}
            {step.kind === "setup" && "First-time setup: scan the QR code in your authenticator app."}
            {step.kind === "recovery" && "Save your recovery codes before you continue."}
            {step.kind === "verify" && "Enter the 6-digit code from your authenticator app."}
          </p>
        </div>

        {step.kind === "login" && (
          <form onSubmit={onLogin} className="space-y-4">
            <Input
              label="Email or phone"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              autoComplete="username"
              required
            />
            <Input
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
            {error && (
              <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? "Signing in..." : "Sign in"}
            </Button>
          </form>
        )}

        {step.kind === "setup" && (
          <form onSubmit={onEnableMfa} className="space-y-4">
            {step.message && <p className="text-sm text-slate-600">{step.message}</p>}
            <div className="flex justify-center rounded-lg border border-slate-200 bg-white p-4">
              <QRCodeSVG value={step.otpauthUri} size={180} />
            </div>
            <div className="rounded-md bg-slate-100 p-3 text-xs">
              <span className="block font-medium text-slate-500">Manual entry key</span>
              <code className="break-all select-all text-slate-900">{step.secret}</code>
            </div>
            <Input
              label="6-digit code from your app"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              minLength={6}
              maxLength={6}
            />
            {error && (
              <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? "Verifying..." : "Enable two-factor login"}
            </Button>
          </form>
        )}

        {step.kind === "recovery" && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              Each code works once if you lose your phone. You will not see this list again.
            </p>
            <ul className="grid grid-cols-2 gap-2 rounded-md border border-slate-200 bg-slate-50 p-3 font-mono text-sm">
              {step.codes.map((c) => (
                <li key={c} className="select-all">
                  {c}
                </li>
              ))}
            </ul>
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                checked={savedRecovery}
                onChange={(e) => setSavedRecovery(e.target.checked)}
                className="mt-1 h-4 w-4"
              />
              <span>I have saved these recovery codes somewhere safe.</span>
            </label>
            <Button className="w-full" disabled={!savedRecovery} onClick={() => finishLogin(step.session)}>
              Continue to dashboard
            </Button>
          </div>
        )}

        {step.kind === "verify" && (
          <form onSubmit={onVerifyMfa} className="space-y-4">
            <Input
              label="Code (or recovery code)"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              required
              minLength={6}
              maxLength={12}
            />
            {error && (
              <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? "Checking..." : "Verify"}
            </Button>
            <button
              type="button"
              onClick={() => {
                setError(null);
                setStep({ kind: "login" });
              }}
              className="block w-full text-center text-xs text-slate-500 underline"
            >
              Back to sign in
            </button>
          </form>
        )}
      </Card>
    </main>
  );
}

