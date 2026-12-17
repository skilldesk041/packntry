"use client";

import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  updateProfile,
} from "firebase/auth";
import { BarChart3, Factory, LayoutGrid, LogIn, Mail, Package, User } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { InlineAlert } from "@/components/feedback/Feedback";
import { FormField } from "@/components/forms/FormField";
import { Input, PasswordInput } from "@/components/forms/Input";
import { Button } from "@/components/ui/Button";
import { APP_IDENTITY } from "@/config/app";
import { authClient } from "@/lib/auth-client";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";
import { cn } from "@/lib/utils";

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

const PORTAL_SWITCHER = [
  { href: "/customer/login", label: "Customer Login", icon: User },
  { href: "/factory/login", label: "Factory Login", icon: Factory },
  { href: "/saas/login", label: "SaaS Login", icon: LayoutGrid },
] as const;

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
  const pathname = usePathname();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const showPortalSwitcher = mode === "login" && redirectTo !== "/su";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setErrorMessage(null);
    setInfoMessage(null);

    try {
      const useFirebasePortal =
        (redirectTo === "/customer" || redirectTo === "/saas") && isFirebaseConfigured();

      if (useFirebasePortal) {
        const fbAuth = getFirebaseAuth();
        if (fbAuth) {
          if (mode === "register") {
            const cred = await createUserWithEmailAndPassword(fbAuth, email.trim(), password);
            if (name.trim()) {
              await updateProfile(cred.user, { displayName: name.trim() });
            }
            await sendEmailVerification(cred.user).catch(() => undefined);
            setInfoMessage(
              `Account created for ${cred.user.email}. Verification email sent via Firebase Auth.`
            );
            return;
          }

          const cred = await signInWithEmailAndPassword(fbAuth, email.trim(), password);
          const idToken = await cred.user.getIdToken();
          const sessionRes = await fetch("/api/auth/firebase-session", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ idToken }),
          });
          if (!sessionRes.ok) {
            const errPayload = (await sessionRes.json().catch(() => ({}))) as {
              error?: { message?: string };
            };
            setErrorMessage(errPayload.error?.message || "Unable to establish server session.");
            return;
          }
          setInfoMessage(`Signed in as ${cred.user.email}. Redirecting...`);
          router.push(redirectTo);
          router.refresh();
          return;
        }
      }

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
    } catch (err) {
      const code =
        err && typeof err === "object" && "code" in err
          ? String((err as { code: unknown }).code)
          : "";
      if (code === "auth/email-already-in-use") {
        setErrorMessage("An account with this email already exists.");
      } else if (
        code === "auth/invalid-credential" ||
        code === "auth/wrong-password" ||
        code === "auth/user-not-found"
      ) {
        setErrorMessage("Invalid email or password.");
      } else if (code === "auth/weak-password") {
        setErrorMessage("Password is too weak. Please use at least 10 characters.");
      } else if (code === "auth/operation-not-allowed") {
        setErrorMessage("Email/Password sign-in is not enabled in Firebase Console yet.");
      } else {
        setErrorMessage("Authentication service is currently unavailable.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen grid grid-cols-1 bg-background lg:grid-cols-12">
      {/* Left Brand & Platform Showcase Panel */}
      <section className="relative hidden flex-col justify-between overflow-hidden bg-brand-deep text-white lg:col-span-6 lg:flex">
        <div className="relative z-10 p-10 xl:p-14">
          <Link href="/" className="inline-flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-white text-base font-bold text-brand-deep">
              P
            </span>
            <span className="flex flex-col leading-tight">
              <span className="font-heading text-xl font-bold tracking-tight">
                {APP_IDENTITY.name}
              </span>
              <span className="text-xs text-emerald-200/85">Packaging &amp; Business Platform</span>
            </span>
          </Link>

          <h2 className="mt-10 max-w-md text-3xl font-bold leading-tight tracking-tight xl:text-4xl">
            Your Packaging &amp; Business Platform
          </h2>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-emerald-100/85 xl:text-base">
            Access your Packntry account to manage enquiries, orders, manufacturing and business
            operations.
          </p>

          <ul className="mt-8 space-y-5">
            <li className="flex items-start gap-3.5">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-primary/80 text-emerald-200">
                <Package className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-white">Product Enquiries &amp; Quotes</p>
                <p className="text-xs text-emerald-100/80">
                  Request quotes and track your enquiries
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3.5">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-primary/80 text-emerald-200">
                <Factory className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-white">Manufacturing &amp; Operations</p>
                <p className="text-xs text-emerald-100/80">For factory and production teams</p>
              </div>
            </li>
            <li className="flex items-start gap-3.5">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-primary/80 text-emerald-200">
                <BarChart3 className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-white">Business Management</p>
                <p className="text-xs text-emerald-100/80">Power your business with Mera Vyapar</p>
              </div>
            </li>
          </ul>
        </div>

        <div className="relative mt-auto h-56 w-full xl:h-64">
          <Image
            src="/images/landing/hero-packaging.jpg"
            alt="Packntry disposable paper cups and packaging products"
            fill
            priority
            sizes="50vw"
            className="object-cover object-center opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-brand-deep via-brand-deep/20 to-transparent" />
        </div>
      </section>

      {/* Right Authentication Card */}
      <section className="flex items-center justify-center px-4 py-10 sm:px-8 lg:col-span-6">
        <div className="w-full max-w-[460px] rounded-[var(--radius-xl)] border border-border bg-surface p-6 shadow-md sm:p-8">
          <div className="text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-2 font-heading text-lg font-bold text-brand-primary"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] bg-brand-primary text-xs font-bold text-white">
                P
              </span>
              <span>{APP_IDENTITY.name}</span>
            </Link>
            <h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground">
              {mode === "login" ? "Welcome Back" : portalTitle}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {mode === "login" ? subtitle : `${portalBadge} — ${subtitle}`}
            </p>
          </div>

          {showPortalSwitcher && (
            <nav
              aria-label="Portal login switcher"
              className="mt-6 grid grid-cols-3 gap-1 rounded-[var(--radius-md)] border border-border bg-background p-1"
            >
              {PORTAL_SWITCHER.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "inline-flex items-center justify-center gap-1.5 rounded-[var(--radius-sm)] px-2 py-2 text-xs font-semibold transition-colors",
                      active
                        ? "bg-brand-primary text-white shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          )}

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
                    placeholder="Enter your full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                )}
              </FormField>
            )}

            <FormField label="Email Address" required>
              {(fieldProps) => (
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    {...fieldProps}
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="Enter your email address"
                    className="pl-9"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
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
                    placeholder="Enter your password"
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
                    Forgot Password?
                  </Link>
                </div>
              )}
            </div>

            <Button type="submit" loading={submitting} fullWidth size="lg" className="gap-2">
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>{mode === "register" ? "Create Account" : "Sign In"}</span>
            </Button>
          </form>

          <div className="mt-6 flex items-center justify-between border-t border-border pt-4 text-xs text-muted-foreground">
            {alternateLink ? (
              <span>
                {mode === "login" ? "Don't have an account? " : "Already registered? "}
                <Link
                  href={alternateLink.href}
                  className="font-semibold text-brand-primary hover:underline"
                >
                  {alternateLink.label}
                </Link>
              </span>
            ) : (
              <span>Restricted portal access</span>
            )}
            <Link href="/" className="hover:text-foreground hover:underline">
              Public Website
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
