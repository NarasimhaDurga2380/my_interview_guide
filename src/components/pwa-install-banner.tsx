"use client";

import { useState, useSyncExternalStore } from "react";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

const DISMISSED_KEY = "pwa-install-banner-dismissed";
const INSTALLED_KEY = "pwa-install-banner-installed";
const subscribers = new Set<() => void>();
let installPromptEvent: InstallPromptEvent | null = null;
let appInstalled = false;
let bannerDismissed = false;

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    ("standalone" in navigator && navigator.standalone === true)
  );
}

function isAppleMobile() {
  return /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function isDismissed() {
  try {
    return window.localStorage.getItem(DISMISSED_KEY) === "true";
  } catch {
    return false;
  }
}

function wasInstalled() {
  try {
    return window.localStorage.getItem(INSTALLED_KEY) === "true";
  } catch {
    return false;
  }
}

function rememberInstallation() {
  appInstalled = true;
  try {
    window.localStorage.setItem(INSTALLED_KEY, "true");
  } catch {
    // Standalone display-mode detection still hides the banner if storage is unavailable.
  }
}

function notifySubscribers() {
  subscribers.forEach((subscriber) => subscriber());
}

function handleBeforeInstallPrompt(event: Event) {
  event.preventDefault();
  installPromptEvent = event as InstallPromptEvent;
  appInstalled = false;
  try {
    window.localStorage.removeItem(INSTALLED_KEY);
  } catch {
    // The browser install prompt remains available without local storage.
  }
  notifySubscribers();
}

function handleAppInstalled() {
  rememberInstallation();
  installPromptEvent = null;
  notifySubscribers();
}

function handleDisplayModeChange() {
  notifySubscribers();
}

function subscribeToInstallState(subscriber: () => void) {
  subscribers.add(subscriber);
  if (subscribers.size === 1) {
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    window.addEventListener("pageshow", handleDisplayModeChange);
    document.addEventListener("visibilitychange", handleDisplayModeChange);
  }

  return () => {
    subscribers.delete(subscriber);
    if (subscribers.size === 0) {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
      window.removeEventListener("pageshow", handleDisplayModeChange);
      document.removeEventListener("visibilitychange", handleDisplayModeChange);
    }
  };
}

function getInstallBannerSnapshot() {
  const installed = appInstalled || wasInstalled() || isStandalone();
  const visible = !installed && !bannerDismissed && !isDismissed();
  return `${visible ? "1" : "0"}:${installPromptEvent ? "1" : "0"}`;
}

export function PwaInstallBanner() {
  const snapshot = useSyncExternalStore(subscribeToInstallState, getInstallBannerSnapshot, () => "0:0");
  const [visibility, promptStatus] = snapshot.split(":");
  const visible = visibility === "1";
  const hasInstallPrompt = promptStatus === "1";
  const [showInstructions, setShowInstructions] = useState(false);
  const [appleMobile, setAppleMobile] = useState(false);

  function dismiss() {
    try {
      window.localStorage.setItem(DISMISSED_KEY, "true");
    } catch {
      // Dismissal is still applied for this page view when storage is unavailable.
    }
    bannerDismissed = true;
    notifySubscribers();
  }

  async function install() {
    const promptEvent = installPromptEvent;
    if (!promptEvent) {
      setAppleMobile(isAppleMobile());
      setShowInstructions((current) => !current);
      return;
    }

    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    installPromptEvent = null;
    if (choice.outcome === "accepted") {
      rememberInstallation();
    } else {
      setAppleMobile(isAppleMobile());
      setShowInstructions(true);
    }
    notifySubscribers();
  }

  if (!visible) return null;

  return (
    <aside
      aria-label="Install app"
      className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-200 bg-amber-50 px-4 py-3 text-sm text-slate-800 sm:px-6 md:px-10"
    >
      <div className="min-w-0 flex-1">
        <p className="font-semibold">Add Interview Field Guide to your home screen</p>
        {showInstructions && (
          <p className="mt-1 text-xs leading-5 text-slate-600">
            {appleMobile
              ? "In Safari, tap Share, then choose Add to Home Screen."
              : "Open your browser menu and choose Install app or Add to Home screen."}
          </p>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <button
          type="button"
          onClick={() => void install()}
          className="rounded border border-slate-950 !bg-slate-950 px-3 py-2 text-xs font-semibold !text-white hover:!bg-slate-800"
        >
          {hasInstallPrompt ? "Install" : showInstructions ? "Hide steps" : "How to add"}
        </button>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss install banner"
          className="px-1 text-lg leading-none text-slate-500 hover:text-slate-900"
        >
          ×
        </button>
      </div>
    </aside>
  );
}
