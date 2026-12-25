"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import { SmartphoneIcon, DownloadIcon } from "./Icons";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function subscribeStandalone(callback: () => void): () => void {
  const mq = window.matchMedia("(display-mode: standalone)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getStandaloneSnapshot(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone ===
      true
  );
}

export function InstallPwaBanner() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showManualHint, setShowManualHint] = useState(false);

  const isStandalone = useSyncExternalStore(
    subscribeStandalone,
    getStandaloneSnapshot,
    () => false
  );

  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  if (isStandalone) return null;

  async function handleInstallClick() {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setDeferredPrompt(null);
      }
      return;
    }
    setShowManualHint((prev) => !prev);
  }

  return (
    <div className="rounded-2xl border border-slate-800 bg-[#111827] p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/25">
            <SmartphoneIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-100">
              Pasang di Layar Utama HP
            </p>
            <p className="text-xs text-slate-400">
              Akses cepat seperti aplikasi Android tanpa Play Store
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleInstallClick}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-all duration-200 hover:bg-emerald-400 active:scale-95"
        >
          <DownloadIcon className="w-4 h-4" />
          Install
        </button>
      </div>

      {showManualHint && (
        <div className="mt-3 rounded-xl bg-[#0B1120] p-3 text-xs leading-relaxed text-slate-300 border border-slate-800">
          Jika tombol otomatis tidak muncul di browser Anda: ketuk ikon{" "}
          <span className="font-semibold text-white">titik tiga (⋮)</span> di
          pojok kanan atas Chrome Android, lalu pilih{" "}
          <span className="font-semibold text-white">
            &ldquo;Tambahkan ke layar utama&rdquo;
          </span>{" "}
          atau{" "}
          <span className="font-semibold text-white">
            &ldquo;Install aplikasi&rdquo;
          </span>
          .
        </div>
      )}
    </div>
  );
}
