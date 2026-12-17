"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { InlineAlert } from "@/components/feedback/Feedback";
import { FormField } from "@/components/forms/FormField";
import { Input, PasswordInput } from "@/components/forms/Input";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { authClient } from "@/lib/auth-client";

export interface AuthFormProps {
  mode: "login" | "register";
  portalTitle: string;
  portalBadge: string;
  subtitle: string;
  redirectTo: string;
  alternateLink?: {
    href: string;
    label: string;
  };
  showForgotPassword?: boolean;
}

export function AuthForm({
  mode,
  portalTitle,
  portalBadge,
  subtitle,
  redirectTo,
  alternateLink,
  showForgotPassword = true,
}: AuthFormProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setErrorMessage(null);
    setInfoMessage(null);

    try {
      if (mode === "register") {
        const res = await authClient.signUp.email({
          email: email.trim(),
          password,
          name: name.trim(),
        });
        if (res.error) {
          setErrorMessage(res.error.message || "Unable to complete registration.");
          return;
        }
        setInfoMessage(
          "Account created. Email verification is required before accessing protected portal features."
        );
        return;
      }

      const res = await authClient.signIn.email({
        email: email.trim(),
        password,
      });

      if (res.error) {
        setErrorMessage("Invalid email or password, or account requires verification.");
        return;
      }

      router.push(redirectTo);
      router.refresh();
    } catch {
      setErrorMessage("Authentication service is currently unavailable.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-background px-4 py-12">
      <Card className="w-full max-w-md">
        <CardContent className="p-8">
          <span className="inline-flex items-center rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium text-muted-foreground">
            {portalBadge}
          </span>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-foreground">{portalTitle}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>

          {errorMessage && (
            <InlineAlert variant="error" className="mt-4">
              {errorMessage}
            </InlineAlert>
          )}

          {infoMessage && (
            <InlineAlert variant="success" className="mt-4">
              {infoMessage}
            </InlineAlert>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === "register" && (
              <FormField label="Full Name" required>
                {(fieldProps) => (
                  <Input
                    {...fieldProps}
                    name="name"
                    type="text"
                    required
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                )}
              </FormField>
            )}

            <FormField label="Email Address" required>
              {(fieldProps) => (
                <Input
                  {...fieldProps}
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              )}
            </FormField>

            <div>
              <FormField label="Password" required>
                {(fieldProps) => (
                  <PasswordInput
                    {...fieldProps}
                    name="password"
                    required
                    minLength={10}
                    maxLength={128}
                    autoComplete={mode === "register" ? "new-password" : "current-password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                )}
              </FormField>
              {showForgotPassword && mode === "login" && (
                <div className="mt-1.5 text-right">
                  <Link
                    href="/auth/forgot-password"
                    className="text-xs font-medium text-brand-primary hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
              )}
            </div>

            <Button type="submit" loading={submitting} fullWidth>
              {mode === "register" ? "Create Account" : "Sign In"}
            </Button>
          </form>

          <div className="mt-6 flex items-center justify-between border-t border-border pt-4 text-xs text-muted-foreground">
            {alternateLink ? (
              <Link
                href={alternateLink.href}
                className="font-medium text-brand-primary hover:underline"
              >
                {alternateLink.label}
              </Link>
            ) : (
              <span>Restricted access</span>
            )}
            <Link href="/" className="hover:underline">
              Public Website
            </Link>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
