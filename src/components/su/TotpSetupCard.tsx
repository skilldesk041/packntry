"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

export function TotpSetupCard() {
  const [password, setPassword] = useState("");
  const [totpUri, setTotpUri] = useState<string | null>(null);
  const [verifyCode, setVerifyCode] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleEnable() {
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      const res = await authClient.twoFactor.enable({ password });
      if (res.error) {
        setError(res.error.message ?? "Unable to start authenticator enrollment.");
        return;
      }
      const uri = (res.data as { totpURI?: string } | null)?.totpURI ?? null;
      setTotpUri(uri);
      setStatus(
        "Scan or copy the setup key into your authenticator app, then enter the 6-digit code below."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to enable TOTP.");
    } finally {
      setBusy(false);
    }
  }

  async function handleVerify() {
    setBusy(true);
    setError(null);
    try {
      const res = await authClient.twoFactor.verifyTotp({ code: verifyCode.trim() });
      if (res.error) {
        setError("Invalid authenticator code.");
        return;
      }
      setTotpUri(null);
      setVerifyCode("");
      setPassword("");
      setStatus("Two-factor authenticator enabled and verified.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed.");
    } finally {
      setBusy(false);
    }
  }

  const secretKey = totpUri ? new URL(totpUri).searchParams.get("secret") : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Optional Authenticator (TOTP MFA) Setup</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <p className="text-muted-foreground">
          You can sign in with Admin ID, Password, and Secret PIN, and optionally enroll an
          authenticator app here for extra protection.
        </p>
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-red-700">
            {error}
          </div>
        )}
        {status && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-800">
            {status}
          </div>
        )}
        {!totpUri ? (
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="password"
              placeholder="Confirm your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
            />
            <button
              type="button"
              disabled={busy || !password}
              onClick={handleEnable}
              className="rounded-lg bg-brand-primary px-4 py-2 text-sm font-medium text-white hover:bg-brand-primary-hover disabled:opacity-50"
            >
              Setup Authenticator
            </button>
          </div>
        ) : (
          <div className="space-y-3 rounded-lg border border-border bg-muted/20 p-4">
            <p className="font-medium text-foreground">Manual Setup Key (Base32):</p>
            <code className="block break-all rounded bg-background p-2 font-mono text-xs">
              {secretKey}
            </code>
            <p className="text-xs text-muted-foreground break-all">URI: {totpUri}</p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <input
                type="text"
                inputMode="numeric"
                placeholder="Enter 6-digit code"
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value)}
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
              />
              <button
                type="button"
                disabled={busy || verifyCode.trim().length < 6}
                onClick={handleVerify}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
              >
                Verify &amp; Activate
              </button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
