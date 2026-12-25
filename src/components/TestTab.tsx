"use client";

import React, { useState } from "react";
import { CheckIcon, PulseCheckIcon, ShieldCheckIcon } from "./Icons";

interface TestTarget {
  label: string;
  url: string;
  category: string;
}

const TEST_TARGETS: TestTarget[] = [
  {
    label: "Google DoubleClick Ads",
    url: "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js",
    category: "Iklan Banner",
  },
  {
    label: "Google AdService",
    url: "https://adservice.google.com/adsid/integrator.js",
    category: "Skrip Iklan",
  },
  {
    label: "Google Analytics Tracker",
    url: "https://www.google-analytics.com/analytics.js",
    category: "Pelacak",
  },
  {
    label: "DoubleClick Network",
    url: "https://ad.doubleclick.net/favicon.ico",
    category: "Jaringan Iklan",
  },
];

interface TargetResult {
  label: string;
  category: string;
  blocked: boolean;
}

interface TestTabProps {
  onCheckSaved: () => void;
  onToast: (message: string, type?: "success" | "error") => void;
}

export function TestTab({ onCheckSaved, onToast }: TestTabProps) {
  const [testing, setTesting] = useState(false);
  const [results, setResults] = useState<TargetResult[] | null>(null);
  const [savedCode, setSavedCode] = useState<string | null>(null);

  async function probeTarget(target: TestTarget): Promise<TargetResult> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);

    try {
      await fetch(target.url, {
        method: "GET",
        mode: "no-cors",
        cache: "no-store",
        signal: controller.signal,
      });
      clearTimeout(timer);
      return { label: target.label, category: target.category, blocked: false };
    } catch {
      clearTimeout(timer);
      return { label: target.label, category: target.category, blocked: true };
    }
  }

  async function runProtectionTest() {
    setTesting(true);
    setSavedCode(null);

    try {
      const targetResults = await Promise.all(TEST_TARGETS.map(probeTarget));
      setResults(targetResults);

      const blockedCount = targetResults.filter((r) => r.blocked).length;
      const totalTested = targetResults.length;
      const status =
        blockedCount === totalTested
          ? "protected"
          : blockedCount > 0
            ? "partial"
            : "unprotected";

      const isAndroid = /Android/i.test(navigator.userAgent);
      const deviceHint = isAndroid ? "Android Mobile" : "Desktop / Lainnya";

      const res = await fetch("/api/checks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          blockedCount,
          totalTested,
          deviceHint,
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as { check?: { checkCode?: string } };
        setSavedCode(data.check?.checkCode ?? null);
        onCheckSaved();
      }

      onToast("Tes cek proteksi selesai dijalankan.", "success");
    } catch {
      onToast("Gagal menjalankan tes proteksi. Coba lagi.", "error");
    } finally {
      setTesting(false);
    }
  }

  const blockedCount = results ? results.filter((r) => r.blocked).length : 0;
  const totalTested = results ? results.length : TEST_TARGETS.length;
  const scorePercent = results
    ? Math.round((blockedCount / totalTested) * 100)
    : 0;

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white">
            <PulseCheckIcon className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900">
              Tes Status Blokir Iklan
            </h1>
            <p className="text-xs text-slate-500">
              Cek apakah Private DNS atau pemblokir iklan di HP Anda sudah aktif
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={runProtectionTest}
          disabled={testing}
          className="w-full rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition-all duration-200 hover:bg-emerald-700 active:scale-[0.99] disabled:opacity-60"
        >
          {testing ? "Sedang Menguji Koneksi Iklan..." : "Mulai Tes Blokir Iklan"}
        </button>

        {results && (
          <div className="space-y-3 pt-1">
            <div
              className={`rounded-xl border p-4 ${
                blockedCount === totalTested
                  ? "border-emerald-200 bg-emerald-50"
                  : blockedCount > 0
                    ? "border-amber-200 bg-amber-50"
                    : "border-rose-200 bg-rose-50"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheckIcon
                    className={`w-5 h-5 ${
                      blockedCount === totalTested
                        ? "text-emerald-600"
                        : blockedCount > 0
                          ? "text-amber-600"
                          : "text-rose-600"
                    }`}
                  />
                  <span className="text-sm font-bold text-slate-900">
                    {blockedCount === totalTested
                      ? "Terlindungi Penuh"
                      : blockedCount > 0
                        ? "Terlindungi Sebagian"
                        : "Proteksi Belum Aktif"}
                  </span>
                </div>
                <span className="rounded-lg bg-white/80 px-2.5 py-1 text-xs font-bold text-slate-900">
                  {scorePercent}% ({blockedCount}/{totalTested})
                </span>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-slate-700">
                {blockedCount === totalTested
                  ? "Mantap! Semua domain iklan uji coba berhasil diblokir oleh perangkat Anda."
                  : "Jika masih ada yang tembus, pastikan Private DNS di menu Beranda sudah dipasang dan disimpan di Pengaturan HP Anda."}
              </p>

              {savedCode && (
                <p className="mt-2 text-[11px] font-mono text-slate-500">
                  Tercatat di database: {savedCode}
                </p>
              )}
            </div>

            <div className="space-y-2">
              {results.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900">
                      {item.label}
                    </p>
                    <p className="text-[11px] text-slate-500">{item.category}</p>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                      item.blocked
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    {item.blocked && <CheckIcon className="w-3 h-3" />}
                    {item.blocked ? "Terblokir" : "Tembus"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
