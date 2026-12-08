
"use client";

import { createContext, useCallback, useContext, useRef, useState, type FormEvent, type ReactNode } from "react";
import { api, ApiError, StepUpCancelled } from "@/lib/api";
import { Button, Input, Modal } from "@/components/ui";

type Ask = () => Promise<string>;

const StepUpContext = createContext<Ask | null>(null);

export function StepUpProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const waiting = useRef<{ resolve: (token: string) => void; reject: (e: Error) => void } | null>(null);
  const cached = useRef<{ token: string; at: number } | null>(null);

  const ask = useCallback<Ask>(() => {
    // Reuse a token for 4 minutes (the backend accepts it for 5).
    if (cached.current && Date.now() - cached.current.at < 4 * 60 * 1000) {
      return Promise.resolve(cached.current.token);
    }
    return new Promise<string>((resolve, reject) => {
      waiting.current = { resolve, reject };
      setOpen(true);
    });
  }, []);

  function done(token: string) {
    cached.current = { token, at: Date.now() };
    setOpen(false);
    waiting.current?.resolve(token);
    waiting.current = null;
  }

  function cancel() {
    setOpen(false);
    waiting.current?.reject(new StepUpCancelled());
    waiting.current = null;
  }

  return (
    <StepUpContext.Provider value={ask}>
      {children}
      {open && <StepUpDialog onDone={done} onCancel={cancel} />}
    </StepUpContext.Provider>
  );
}

export function useStepUp() {
  const ask = useContext(StepUpContext);
  if (!ask) throw new Error("useStepUp must be used inside <StepUpProvider>");
  return ask;
}

function StepUpDialog({ onDone, onCancel }: { onDone: (token: string) => void; onCancel: () => void }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ accessToken: string }>("/auth/admin/step-up", {
        method: "POST",
        body: { code: code.trim() },
      });
      onDone(res.accessToken);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Network problem. Try again.");
      setBusy(false);
    }
  }

  return (
    <Modal title="Confirm it is you" onClose={onCancel}>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-slate-600">
          This action is sensitive. Enter the 6-digit code from your authenticator app (or a recovery code).
          The confirmation lasts 5 minutes.
        </p>
        <Input
          label="Code"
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
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? "Checking..." : "Confirm"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

