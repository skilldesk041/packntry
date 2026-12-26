export type DetectedOS =
  "windows" | "android" | "iphone" | "ipad" | "macos" | "linux" | "chromeos" | "unknown";

export type DetectedBrowser = "chrome" | "edge" | "safari" | "firefox" | "in_app" | "other";

export interface DeviceInfo {
  os: DetectedOS;
  osLabel: string;
  deviceType: "Desktop" | "Mobile" | "Tablet" | "Unknown";
  browser: DetectedBrowser;
  browserLabel: string;
  isStandalone: boolean;
}

const OS_LABELS: Record<DetectedOS, string> = {
  windows: "Windows",
  android: "Android",
  iphone: "iPhone (iOS)",
  ipad: "iPad (iPadOS)",
  macos: "macOS",
  linux: "Linux",
  chromeos: "ChromeOS",
  unknown: "Your Device",
};

const BROWSER_LABELS: Record<DetectedBrowser, string> = {
  chrome: "Google Chrome",
  edge: "Microsoft Edge",
  safari: "Safari",
  firefox: "Firefox",
  in_app: "In-App Browser",
  other: "Web Browser",
};

export function detectDeviceInfo(): DeviceInfo {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return {
      os: "unknown",
      osLabel: OS_LABELS.unknown,
      deviceType: "Unknown",
      browser: "other",
      browserLabel: BROWSER_LABELS.other,
      isStandalone: false,
    };
  }

  const ua = navigator.userAgent || "";
  const platform = navigator.platform || "";
  const maxTouchPoints = navigator.maxTouchPoints || 0;

  let os: DetectedOS = "unknown";
  let deviceType: DeviceInfo["deviceType"] = "Desktop";

  if (/iPhone|iPod/i.test(ua)) {
    os = "iphone";
    deviceType = "Mobile";
  } else if (/iPad/i.test(ua) || (platform === "MacIntel" && maxTouchPoints > 1)) {
    os = "ipad";
    deviceType = "Tablet";
  } else if (/Android/i.test(ua)) {
    os = "android";
    deviceType = /Mobile/i.test(ua) ? "Mobile" : "Tablet";
  } else if (/CrOS/i.test(ua)) {
    os = "chromeos";
    deviceType = "Desktop";
  } else if (/Win/i.test(ua) || /Win/i.test(platform)) {
    os = "windows";
    deviceType = "Desktop";
  } else if (/Mac/i.test(ua) || /Mac/i.test(platform)) {
    os = "macos";
    deviceType = "Desktop";
  } else if (/Linux/i.test(ua) || /Linux/i.test(platform)) {
    os = "linux";
    deviceType = "Desktop";
  }

  let browser: DetectedBrowser = "other";
  if (/FBAN|FBAV|Instagram|Line|MicroMessenger|wv/i.test(ua)) {
    browser = "in_app";
  } else if (/Edg\//i.test(ua)) {
    browser = "edge";
  } else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua) && !/OPR\//i.test(ua)) {
    browser = "chrome";
  } else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) {
    browser = "safari";
  } else if (/Firefox\//i.test(ua)) {
    browser = "firefox";
  }

  const navStandalone = (navigator as unknown as { standalone?: boolean }).standalone === true;
  const displayStandalone =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(display-mode: standalone)").matches;

  return {
    os,
    osLabel: OS_LABELS[os],
    deviceType,
    browser,
    browserLabel: BROWSER_LABELS[browser],
    isStandalone: navStandalone || displayStandalone,
  };
}
