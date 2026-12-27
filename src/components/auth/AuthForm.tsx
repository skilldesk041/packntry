"use client";

import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getRedirectResult,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  updateProfile,
  type User as FirebaseUser,
} from "firebase/auth";
import { BarChart3, Factory, LayoutGrid, LogIn, Mail, Package, User } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { InlineAlert } from "@/components/feedback/Feedback";
import { GoogleAuthModal, type GoogleAuthStatusPhase } from "@/components/auth/GoogleAuthModal";
import { FormField } from "@/components/forms/FormField";
import { Input, PasswordInput } from "@/components/forms/Input";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { APP_IDENTITY } from "@/config/app";
import { authClient } from "@/lib/auth-client";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";
import { rememberGoogleAccount } from "@/lib/remembered-google-accounts";
import { cn } from "@/lib/utils";

export interface AuthFormProps {
  mode: "login" | "register";
  portalTitle: string;
  portalBadge: string;
  subtitle: string;
  redirectTo: string;
  portalScope?: "customer" | "factory" | "saas";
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
  portalScope: portalScopeProp,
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
  const [pinOpen, setPinOpen] = useState(false);
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [googleModalOpen, setGoogleModalOpen] = useState(false);
  const [googlePhase, setGooglePhase] = useState<GoogleAuthStatusPhase>("idle");
  const [googleModalError, setGoogleModalError] = useState<string | null>(null);
  const closePin = useCallback(() => {
    setPinOpen(false);
    setPin("");
    setPinError(null);
  }, []);

  const isAdmin = redirectTo === "/su";
  const showPortalSwitcher = mode === "login" && !isAdmin;
  const portalScope: "customer" | "factory" | "saas" | undefined =
    portalScopeProp ??
    (redirectTo === "/customer"
      ? "customer"
      : redirectTo === "/factory"
        ? "factory"
        : redirectTo === "/saas"
          ? "saas"
          : undefined);
  const isGooglePortal = portalScope === "customer" || portalScope === "factory";

  const establishFirebaseSession = useCallback(
    async (fbUser: FirebaseUser, intent: "login" | "customer_register" = "login") => {
      const idToken = await fbUser.getIdToken(true);
      const sessionRes = await fetch("/api/auth/firebase-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken, portal: portalScope, intent }),
      });
      if (!sessionRes.ok) {
        const errPayload = (await sessionRes.json().catch(() => ({}))) as {
          error?: { message?: string };
        };
        if (sessionRes.status === 403) {
          const fbAuth = getFirebaseAuth();
          if (fbAuth) {
            await fbAuth.signOut().catch(() => undefined);
          }
        }
        setErrorMessage(errPayload.error?.message || "Unable to establish server session.");
        return false;
      }

      if (!fbUser.emailVerified) {
        setInfoMessage("Verification required. Redirecting to email verification...");
        router.push(`/auth/verify-email?next=${encodeURIComponent(redirectTo)}`);
        router.refresh();
        return true;
      }

      if (fbUser.providerData.some((p) => p.providerId === "google.com")) {
        rememberGoogleAccount({
          email: fbUser.email,
          displayName: fbUser.displayName,
          photoURL: fbUser.photoURL,
        });
      }

      setInfoMessage(`Signed in as ${fbUser.email}. Redirecting...`);
      router.push(redirectTo);
      router.refresh();
      return true;
    },
    [portalScope, redirectTo, router]
  );

  useEffect(() => {
    if (!isGooglePortal || !isFirebaseConfigured()) return;
    const fbAuth = getFirebaseAuth();
    if (!fbAuth) return;

    void getRedirectResult(fbAuth)
      .then(async (result) => {
        if (result?.user) {
          setSubmitting(true);
          await establishFirebaseSession(result.user);
          setSubmitting(false);
        }
      })
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : "Google sign-in failed.";
        setErrorMessage(message);
      });
  }, [establishFirebaseSession, isGooglePortal]);

  function handleGoogleSignIn() {
    if (submitting) return;
    setErrorMessage(null);
    setInfoMessage(null);
    setGoogleModalError(null);
    setGooglePhase("idle");
    setGoogleModalOpen(true);
  }

  async function executeGoogleAuth(loginHint?: string) {
    if (submitting) return;
    const fbAuth = getFirebaseAuth();
    if (!fbAuth) {
      const msg = "Firebase authentication is not configured.";
      setGooglePhase("error");
      setGoogleModalError(msg);
      setErrorMessage(msg);
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);
    setInfoMessage(null);
    setGoogleModalError(null);
    setGooglePhase("connecting");

    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters(
        loginHint
          ? { prompt: "select_account", login_hint: loginHint }
          : { prompt: "select_account" }
      );
      const cred = await signInWithPopup(fbAuth, provider);
      setGooglePhase("verifying");
      const ok = await establishFirebaseSession(cred.user);
      if (ok) {
        setGooglePhase("signing_in");
        setGoogleModalOpen(false);
      } else {
        setGooglePhase("error");
        setGoogleModalError("Unable to complete sign-in for this portal. Please verify access.");
      }
    } catch (err) {
      const code =
        err && typeof err === "object" && "code" in err
          ? String((err as { code: unknown }).code)
          : "";
      if (code === "auth/popup-blocked") {
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters(
          loginHint
            ? { prompt: "select_account", login_hint: loginHint }
            : { prompt: "select_account" }
        );
        await signInWithRedirect(fbAuth, provider);
        return;
      }
      if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
        const msg = "Google sign-in was cancelled before completing.";
        setGooglePhase("cancelled");
        setGoogleModalError(msg);
      } else if (code === "auth/operation-not-allowed") {
        const msg = "Google sign-in is not enabled in Firebase Console yet.";
        setGooglePhase("error");
        setGoogleModalError(msg);
      } else if (code === "auth/unauthorized-domain") {
        const msg = "This domain is not authorized in Firebase Console.";
        setGooglePhase("error");
        setGoogleModalError(msg);
      } else {
        const msg = err instanceof Error ? err.message : "Unable to sign in with Google.";
        setGooglePhase("error");
        setGoogleModalError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function submitAdminLogin(secretPin?: string) {
    const response = await fetch("/api/auth/admin-login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: email.trim(), password, pin: secretPin }),
    });
    const result = (await response.json()) as {
      message?: string;
      pinRequired?: boolean;
      twoFactorRedirect?: boolean;
    };
    if (!response.ok) {
      throw new Error(result.message || "Unable to sign in.");
    }
    if (result.pinRequired && secretPin === undefined) {
      setPinOpen(true);
      return;
    }
    setPassword("");
    closePin();
    if (result.twoFactorRedirect) {
      router.push("/auth/mfa");
      return;
    }
    router.push(redirectTo);
    router.refresh();
  }

  async function handlePinSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setPinError(null);
    try {
      await submitAdminLogin(pin);
    } catch (error) {
      setPinError(error instanceof Error ? error.message : "Unable to verify secret PIN.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setErrorMessage(null);
    setInfoMessage(null);

    try {
      if (isAdmin) {
        await submitAdminLogin();
        return;
      }
      const useFirebasePortal =
        (portalScope === "customer" || portalScope === "factory" || portalScope === "saas") &&
        isFirebaseConfigured();

      if (useFirebasePortal) {
        const fbAuth = getFirebaseAuth();
        if (fbAuth) {
          if (mode === "register") {
            const cred = await createUserWithEmailAndPassword(fbAuth, email.trim(), password);
            if (name.trim()) {
              await updateProfile(cred.user, { displayName: name.trim() });
            }
            try {
              await sendEmailVerification(cred.user, {
                url: `${window.location.origin}/auth/verify-email?next=${encodeURIComponent(redirectTo)}`,
              });
              try {
                window.localStorage.setItem(
                  `packntry_verify_resend_${cred.user.uid}`,
                  String(Date.now())
                );
              } catch {
                // ignore storage errors
              }
            } catch (verifyErr) {
              setErrorMessage(
                verifyErr instanceof Error
                  ? `Account created, but verification email failed: ${verifyErr.message}`
                  : "Account created, but verification email could not be sent."
              );
            }
            await establishFirebaseSession(
              cred.user,
              portalScope === "customer" ? "customer_register" : "login"
            );
            return;
          }

          try {
            const cred = await signInWithEmailAndPassword(fbAuth, email.trim(), password);
            await establishFirebaseSession(cred.user, "login");
            return;
          } catch (fbErr) {
            const fbCode =
              fbErr && typeof fbErr === "object" && "code" in fbErr
                ? String((fbErr as { code: unknown }).code)
                : "";
            const canFallbackToBetterAuth =
              redirectTo === "/factory" &&
              (fbCode === "auth/invalid-credential" ||
                fbCode === "auth/user-not-found" ||
                fbCode === "auth/wrong-password");
            if (!canFallbackToBetterAuth) {
              throw fbErr;
            }
          }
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
      if ("twoFactorRedirect" in res.data && res.data.twoFactorRedirect) return;

      router.push(redirectTo);
      router.refresh();
    } catch (err) {
      if (isAdmin) {
        setErrorMessage(err instanceof Error ? err.message : "Unable to sign in.");
        return;
      }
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

            <FormField label={isAdmin ? "Admin ID" : "Email Address"} required>
              {(fieldProps) => (
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    {...fieldProps}
                    name={isAdmin ? "username" : "email"}
                    type={isAdmin ? "text" : "email"}
                    required
                    autoComplete={isAdmin ? "username" : "email"}
                    placeholder={isAdmin ? "Enter your admin ID" : "Enter your email address"}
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

            {isGooglePortal && isFirebaseConfigured() && (
              <>
                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-border" />
                  <span className="mx-3 shrink text-xs uppercase tracking-wider text-muted-foreground">
                    or
                  </span>
                  <div className="flex-grow border-t border-border" />
                </div>

                <Button
                  type="button"
                  variant="outline"
                  fullWidth
                  size="lg"
                  disabled={submitting}
                  onClick={handleGoogleSignIn}
                  className="gap-2.5"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </Button>
              </>
            )}
          </form>

          <GoogleAuthModal
            open={googleModalOpen}
            onClose={() => {
              setGoogleModalOpen(false);
              setGooglePhase("idle");
              setGoogleModalError(null);
            }}
            phase={googlePhase}
            errorMessage={googleModalError}
            onContinueWithGoogle={executeGoogleAuth}
          />

          {isAdmin && (
            <Dialog
              open={pinOpen}
              onClose={closePin}
              title="Enter Secret PIN"
              description="Verify your secret PIN to continue to your authenticator."
              size="sm"
            >
              <form onSubmit={handlePinSubmit} className="space-y-4">
                {pinError && <InlineAlert variant="error">{pinError}</InlineAlert>}
                <FormField label="Secret PIN" required>
                  {(fieldProps) => (
                    <PasswordInput
                      {...fieldProps}
                      required
                      maxLength={128}
                      autoComplete="off"
                      value={pin}
                      onChange={(event) => setPin(event.target.value)}
                    />
                  )}
                </FormField>
                <Button type="submit" loading={submitting} fullWidth>
                  Verify PIN
                </Button>
              </form>
            </Dialog>
          )}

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
