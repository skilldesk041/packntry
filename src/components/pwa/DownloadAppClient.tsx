"use client";

import {
  CheckCircle2,
  ChevronDown,
  Download,
  Globe,
  Laptop,
  Monitor,
  ShieldCheck,
  Smartphone,
  Tablet,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { usePwaInstall } from "@/components/pwa/PwaInstallProvider";
import { Button } from "@/components/ui/Button";
import { detectDeviceInfo, type DetectedOS, type DeviceInfo } from "@/lib/pwa-detect";
import { cn } from "@/lib/utils";

const noopSubscribe = () => () => undefined;
let cachedDevice: DeviceInfo | null = null;
function getClientDeviceSnapshot(): DeviceInfo {
  if (!cachedDevice) {
    cachedDevice = detectDeviceInfo();
  }
  return cachedDevice;
}
function getServerDeviceSnapshot(): DeviceInfo | null {
  return null;
}

interface PlatformGuide {
  id: DetectedOS;
  name: string;
  subtitle: string;
  icon: typeof Monitor;
  steps: string[];
}

const PLATFORM_GUIDES: PlatformGuide[] = [
  {
    id: "windows",
    name: "Windows",
    subtitle: "Chrome or Microsoft Edge",
    icon: Monitor,
    steps: [
      "Open PacknTry in Google Chrome or Microsoft Edge.",
      "Click the Install PacknTry button above, or click the Install icon in the browser address bar.",
      "Confirm the prompt to add PacknTry to your Start Menu and Desktop.",
    ],
  },
  {
    id: "android",
    name: "Android",
    subtitle: "Google Chrome or Edge",
    icon: Smartphone,
    steps: [
      "Open PacknTry in Google Chrome on your Android phone or tablet.",
      "Tap Install App above, or open the browser menu (⋮) and tap Install App / Add to Home screen.",
      "Confirm to launch PacknTry in standalone full-screen mode.",
    ],
  },
  {
    id: "iphone",
    name: "iPhone (iOS)",
    subtitle: "Safari browser required",
    icon: Smartphone,
    steps: [
      "Open PacknTry in Safari on your iPhone.",
      "Tap the Share button at the bottom of the screen.",
      "Scroll down and tap Add to Home Screen.",
      "Confirm the name PacknTry and tap Add.",
    ],
  },
  {
    id: "ipad",
    name: "iPad (iPadOS)",
    subtitle: "Safari browser required",
    icon: Tablet,
    steps: [
      "Open PacknTry in Safari on your iPad.",
      "Tap the Share button in the top toolbar.",
      "Select Add to Home Screen and confirm by tapping Add.",
    ],
  },
  {
    id: "macos",
    name: "macOS",
    subtitle: "Safari 17+, Chrome or Edge",
    icon: Laptop,
    steps: [
      "In Chrome/Edge: click the Install icon in the address bar (or the button above when available).",
      "In Safari: open File → Add to Dock from the top menu bar.",
      "Launch PacknTry directly from your Dock or Applications.",
    ],
  },
  {
    id: "linux",
    name: "Linux",
    subtitle: "Chrome, Edge or Chromium",
    icon: Monitor,
    steps: [
      "Open PacknTry in a Chromium-based browser (Chrome, Edge, Brave, or Chromium).",
      "Click the Install icon in the address bar or use the Install button above when available.",
      "PacknTry will appear in your desktop application launcher.",
    ],
  },
  {
    id: "chromeos",
    name: "ChromeOS",
    subtitle: "Chromebook / Chrome browser",
    icon: Laptop,
    steps: [
      "Open PacknTry in Google Chrome on your Chromebook.",
      "Click the Install button in the address bar or above when prompted.",
      "Pin PacknTry to your shelf for instant access.",
    ],
  },
];

const FAQS = [
  {
    q: "What is the PacknTry app?",
    a: "PacknTry is a Progressive Web App (PWA) that runs directly from your browser and installs onto your device like a native app without needing an app store download.",
  },
  {
    q: "Do I need an APK, EXE, or DMG file?",
    a: "No. PacknTry never asks you to download unofficial APK, EXE, or DMG files. Installing via your browser keeps the app secure, lightweight, and always up to date.",
  },
  {
    q: "Why is the Install button not showing?",
    a: "Some browsers (like Safari on iPhone/iPad or Firefox) require manual installation via the Share or browser menu. Follow the step-by-step instructions for your device below.",
  },
  {
    q: "Does the app update automatically?",
    a: "Yes. When a new version of PacknTry is deployed, the app detects the update safely and prompts you to reload when ready.",
  },
  {
    q: "Can I use my existing PacknTry account?",
    a: "Yes. Your Customer, Factory, and Admin accounts, cart, wishlist, and order history work seamlessly inside the installed app with the same security rules.",
  },
  {
    q: "Does PacknTry work offline?",
    a: "The app shell and an offline fallback screen are cached, but live prices, stock, orders, and Razorpay checkout always require an active internet connection.",
  },
  {
    q: "How do I uninstall PacknTry?",
    a: "On mobile, long-press the PacknTry icon and select Remove/Uninstall. On desktop, open the app menu (⋮) inside the PacknTry window and choose Uninstall PacknTry.",
  },
];

export function DownloadAppClient() {
  const { canInstall, outcome, triggerInstall } = usePwaInstall();
  const device = useSyncExternalStore(
    noopSubscribe,
    getClientDeviceSnapshot,
    getServerDeviceSnapshot
  );
  const [showGuide, setShowGuide] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const detectedOs = device?.os ?? "unknown";
  const heroGuide = PLATFORM_GUIDES.find((g) => g.id === detectedOs) ?? PLATFORM_GUIDES[0];
  const isIos = detectedOs === "iphone" || detectedOs === "ipad";
  const isStandalone = Boolean(device?.isStandalone);
  const isInstalled = outcome === "installed" || outcome === "accepted";

  const heroHeading =
    detectedOs === "unknown"
      ? "Install PacknTry App"
      : `Install PacknTry for ${device?.osLabel ?? "Your Device"}`;

  return (
    <div className="mx-auto w-full max-w-[var(--public-max-width)] space-y-12 px-4 py-8 sm:px-6 lg:py-12">
      {/* Personalized Hero */}
      <section className="overflow-hidden rounded-2xl border border-emerald-900/10 bg-[#082B1B] p-6 text-white shadow-sm sm:p-10">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="flex items-center gap-3.5">
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl ring-2 ring-emerald-400/30">
                <Image
                  src="/icons/icon-192.png"
                  alt="PacknTry app icon"
                  fill
                  sizes="56px"
                  className="object-cover"
                />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                  Progressive Web App
                </p>
                <p className="text-sm font-medium text-emerald-100/85">
                  Detected: {device ? `${device.osLabel} · ${device.browserLabel}` : "Checking..."}
                </p>
              </div>
            </div>

            <h1 className="font-heading text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              {isStandalone ? "You are using the PacknTry App" : heroHeading}
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-emerald-100/85 sm:text-base">
              Access PacknTry directly from your home screen or desktop for fast browsing, live
              order tracking, wholesale quotations, and secure checkout.
            </p>

            {/* Dynamic Action Area */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {isStandalone ? (
                <Link href="/">
                  <Button
                    size="lg"
                    className="bg-white text-[#082B1B] hover:bg-emerald-50"
                    leftIcon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
                  >
                    Continue to PacknTry
                  </Button>
                </Link>
              ) : isInstalled ? (
                <div className="inline-flex items-center gap-2 rounded-lg bg-emerald-500/20 px-4 py-2.5 text-sm font-semibold text-emerald-200 ring-1 ring-emerald-400/40">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>Installation confirmed! Check your home screen or launcher.</span>
                </div>
              ) : canInstall ? (
                <Button
                  size="lg"
                  onClick={() => void triggerInstall()}
                  className="bg-white text-[#082B1B] hover:bg-emerald-50"
                  leftIcon={<Download className="h-4 w-4" aria-hidden="true" />}
                >
                  {device?.deviceType === "Mobile" ? "Install App" : "Install PacknTry"}
                </Button>
              ) : (
                <Button
                  size="lg"
                  onClick={() => setShowGuide((v) => !v)}
                  className="bg-white text-[#082B1B] hover:bg-emerald-50"
                  leftIcon={<Download className="h-4 w-4" aria-hidden="true" />}
                >
                  {isIos ? "Show Installation Guide" : "How to Install"}
                </Button>
              )}
              <Link href="/products">
                <Button
                  size="lg"
                  variant="outline"
                  className="border-emerald-400/40 bg-transparent text-white hover:bg-emerald-900/60 hover:text-white"
                >
                  Browse Marketplace
                </Button>
              </Link>
            </div>

            {outcome === "dismissed" && (
              <p className="text-xs text-emerald-200/80">
                Installation prompt dismissed. You can install anytime from your browser menu.
              </p>
            )}

            {showGuide && !canInstall && !isStandalone && (
              <div className="rounded-xl border border-emerald-700/80 bg-[#0D3A25] p-4 text-sm text-emerald-50">
                <p className="font-semibold text-white">Install on {heroGuide.name}</p>
                <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-emerald-100/90">
                  {heroGuide.steps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
              </div>
            )}
          </div>

          {/* Software Information Card */}
          <div className="lg:col-span-5">
            <div className="rounded-xl border border-emerald-700/70 bg-[#0D3A25] p-5 text-xs text-emerald-100/90 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <ShieldCheck className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                <span>Application Information</span>
              </div>
              <dl className="divide-y divide-emerald-800/80">
                <div className="flex justify-between py-2">
                  <dt className="text-emerald-200/75">Application Type</dt>
                  <dd className="font-semibold text-white">Progressive Web App</dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-emerald-200/75">Supported Platforms</dt>
                  <dd className="font-semibold text-white">Windows, Android, iOS, Mac, Linux</dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-emerald-200/75">Updates</dt>
                  <dd className="font-semibold text-white">Automatic via browser</dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-emerald-200/75">Network</dt>
                  <dd className="font-semibold text-white">Internet required for live orders</dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-emerald-200/75">Security</dt>
                  <dd className="inline-flex items-center gap-1 font-semibold text-emerald-300">
                    <Globe className="h-3.5 w-3.5" aria-hidden="true" /> HTTPS Official Origin
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* All Platforms Grid */}
      <section className="space-y-5">
        <div>
          <h2 className="font-heading text-2xl font-bold text-foreground">
            Available on All Modern Devices
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Follow the browser installation steps for your operating system. No external installers
            required.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PLATFORM_GUIDES.map((platform) => {
            const Icon = platform.icon;
            const isCurrent = device?.os === platform.id;
            return (
              <div
                key={platform.id}
                className={cn(
                  "rounded-xl border bg-white p-5 transition-colors",
                  isCurrent ? "border-[#0E5A36] ring-1 ring-[#0E5A36]/20" : "border-border"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-[#0E5A36]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-foreground">{platform.name}</h3>
                      <p className="text-xs text-muted-foreground">{platform.subtitle}</p>
                    </div>
                  </div>
                  {isCurrent && (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-[#0E5A36]">
                      Your Device
                    </span>
                  )}
                </div>
                <ol className="mt-4 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-muted-foreground">
                  {platform.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </div>
            );
          })}
        </div>
      </section>

      {/* FAQ Section */}
      <section className="space-y-4">
        <h2 className="font-heading text-2xl font-bold text-foreground">
          Frequently Asked Questions
        </h2>
        <div className="divide-y divide-border rounded-xl border border-border bg-white">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-foreground"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
                      isOpen && "rotate-180 text-[#0E5A36]"
                    )}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <p className="px-5 pb-4 text-sm leading-relaxed text-muted-foreground">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
