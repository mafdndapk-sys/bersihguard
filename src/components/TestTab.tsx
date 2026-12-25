"use client";

import React, { useState } from "react";
import {
  CheckIcon,
  PulseCheckIcon,
  RefreshIcon,
  ShieldCheckIcon,
  TrashIcon,
} from "./Icons";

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

interface SpeedResult {
  avgLatencyMs: number;
  minLatencyMs: number;
  networkType: string;
  downlinkMbps: string;
  ramInfo: string;
}

interface NavigatorWithExtras extends Navigator {
  connection?: {
    effectiveType?: string;
    downlink?: number;
  };
  deviceMemory?: number;
}

interface TestTabProps {
  onCheckSaved: () => void;
  onClearMemoryCache: () => void;
  onToast: (message: string, type?: "success" | "error") => void;
}

export function TestTab({
  onCheckSaved,
  onClearMemoryCache,
  onToast,
}: TestTabProps) {
  const [subMode, setSubMode] = useState<"adblock" | "speed">("adblock");

  // State Tes Blokir Iklan
  const [testing, setTesting] = useState(false);
  const [results, setResults] = useState<TargetResult[] | null>(null);
  const [savedCode, setSavedCode] = useState<string | null>(null);

  // State Kecepatan & Cache HP
  const [testingSpeed, setTestingSpeed] = useState(false);
  const [speedResult, setSpeedResult] = useState<SpeedResult | null>(null);
  const [clearingCache, setClearingCache] = useState(false);
  const [cacheClearedCount, setCacheClearedCount] = useState<number | null>(
    null
  );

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

  async function runSpeedTest() {
    setTestingSpeed(true);
    try {
      const latencies: number[] = [];
      for (let i = 0; i < 3; i += 1) {
        const start = performance.now();
        await fetch(`/api/ping?t=${Date.now()}-${i}`, { cache: "no-store" });
        latencies.push(Math.round(performance.now() - start));
      }

      const avg = Math.round(
        latencies.reduce((acc, v) => acc + v, 0) / latencies.length
      );
      const min = Math.min(...latencies);
      const nav = navigator as NavigatorWithExtras;

      setSpeedResult({
        avgLatencyMs: avg,
        minLatencyMs: min,
        networkType: nav.connection?.effectiveType?.toUpperCase() || "4G/Wi-Fi",
        downlinkMbps: nav.connection?.downlink
          ? `${nav.connection.downlink} Mbps`
          : "Otomatis",
        ramInfo: nav.deviceMemory ? `${nav.deviceMemory} GB+` : "Terdeteksi",
      });
      onToast("Tes kecepatan jaringan HP selesai.", "success");
    } catch {
      onToast("Gagal mengukur kecepatan jaringan.", "error");
    } finally {
      setTestingSpeed(false);
    }
  }

  async function handleClearAppCache() {
    setClearingCache(true);
    try {
      let deletedEntries = 0;

      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
        deletedEntries += keys.length;
      }

      try {
        deletedEntries +=
          window.localStorage.length + window.sessionStorage.length;
        window.localStorage.clear();
        window.sessionStorage.clear();
      } catch {
        // Abaikan jika storage dibatasi
      }

      onClearMemoryCache();
      setCacheClearedCount(deletedEntries);
      onToast("Cache aplikasi BersihGuard berhasil dibersihkan!", "success");
    } catch {
      onToast("Gagal membersihkan cache lokal.", "error");
    } finally {
      setClearingCache(false);
    }
  }

  const blockedCount = results ? results.filter((r) => r.blocked).length : 0;
  const totalTested = results ? results.length : TEST_TARGETS.length;
  const scorePercent = results
    ? Math.round((blockedCount / totalTested) * 100)
    : 0;

  return (
    <div className="space-y-4">
      {/* Switcher Mode Tes */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-800 bg-[#111827] p-1.5 shadow-sm">
        <button
          type="button"
          onClick={() => setSubMode("adblock")}
          className={`rounded-xl py-2 text-xs font-semibold transition-all duration-200 ${
            subMode === "adblock"
              ? "bg-sky-500 text-slate-950"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          Tes Blokir Iklan
        </button>
        <button
          type="button"
          onClick={() => setSubMode("speed")}
          className={`rounded-xl py-2 text-xs font-semibold transition-all duration-200 ${
            subMode === "speed"
              ? "bg-sky-500 text-slate-950"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          Kecepatan &amp; Cache HP
        </button>
      </div>

      {subMode === "adblock" ? (
        <section className="rounded-2xl border border-slate-800 bg-[#111827] p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400 border border-sky-500/25">
              <PulseCheckIcon className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-white">
                Tes Status Blokir Iklan
              </h1>
              <p className="text-xs text-slate-400">
                Cek apakah Private DNS atau pemblokir iklan di HP Anda sudah aktif
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={runProtectionTest}
            disabled={testing}
            className="w-full rounded-xl bg-emerald-500 px-4 py-3 text-sm font-semibold text-slate-950 transition-all duration-200 hover:bg-emerald-400 active:scale-[0.99] disabled:opacity-60"
          >
            {testing
              ? "Sedang Menguji Koneksi Iklan..."
              : "Mulai Tes Blokir Iklan"}
          </button>

          {results && (
            <div className="space-y-3 pt-1">
              <div
                className={`rounded-xl border p-4 ${
                  blockedCount === totalTested
                    ? "border-emerald-500/30 bg-emerald-950/30"
                    : blockedCount > 0
                      ? "border-amber-500/30 bg-amber-950/30"
                      : "border-rose-500/30 bg-rose-950/30"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldCheckIcon
                      className={`w-5 h-5 ${
                        blockedCount === totalTested
                          ? "text-emerald-400"
                          : blockedCount > 0
                            ? "text-amber-400"
                            : "text-rose-400"
                      }`}
                    />
                    <span className="text-sm font-bold text-white">
                      {blockedCount === totalTested
                        ? "Terlindungi Penuh"
                        : blockedCount > 0
                          ? "Terlindungi Sebagian"
                          : "Proteksi Belum Aktif"}
                    </span>
                  </div>
                  <span className="rounded-lg bg-slate-900/90 px-2.5 py-1 text-xs font-bold text-white border border-slate-700">
                    {scorePercent}% ({blockedCount}/{totalTested})
                  </span>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  {blockedCount === totalTested
                    ? "Mantap! Semua domain iklan uji coba berhasil diblokir oleh perangkat Anda."
                    : "Jika masih ada yang tembus, pastikan Private DNS di menu Beranda sudah dipasang dan disimpan di Pengaturan HP Anda."}
                </p>

                {savedCode && (
                  <p className="mt-2 text-[11px] font-mono text-slate-400">
                    Tercatat di database: {savedCode}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                {results.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#0B1120] px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-100">
                        {item.label}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {item.category}
                      </p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                        item.blocked
                          ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/25"
                          : "bg-rose-500/15 text-rose-300 border border-rose-500/25"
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
      ) : (
        <div className="space-y-4">
          {/* Kartu Tes Kecepatan & Latensi HP */}
          <section className="rounded-2xl border border-slate-800 bg-[#111827] p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400 border border-sky-500/25">
                <RefreshIcon className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-base font-bold text-white">
                  Cek Kecepatan Koneksi HP
                </h1>
                <p className="text-xs text-slate-400">
                  Ukur respons jaringan dan info perangkat Anda secara langsung
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={runSpeedTest}
              disabled={testingSpeed}
              className="w-full rounded-xl bg-sky-500 px-4 py-3 text-sm font-semibold text-slate-950 transition-all duration-200 hover:bg-sky-400 active:scale-[0.99] disabled:opacity-60"
            >
              {testingSpeed
                ? "Mengukur Kecepatan..."
                : "Ukur Kecepatan Sekarang"}
            </button>

            {speedResult && (
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-3">
                  <p className="text-[11px] text-slate-400">Latensi Rata-rata</p>
                  <p className="mt-0.5 text-lg font-bold text-white">
                    {speedResult.avgLatencyMs} ms
                  </p>
                  <p className="text-[11px] font-semibold text-emerald-400">
                    {speedResult.avgLatencyMs < 150
                      ? "Sangat Responsif"
                      : speedResult.avgLatencyMs < 350
                        ? "Normal"
                        : "Agak Lambat"}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-3">
                  <p className="text-[11px] text-slate-400">Tipe Jaringan</p>
                  <p className="mt-0.5 text-lg font-bold text-white">
                    {speedResult.networkType}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Estimasi: {speedResult.downlinkMbps}
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* Kartu Pembersih Cache Aplikasi & Panduan Cache HP */}
          <section className="rounded-2xl border border-slate-800 bg-[#111827] p-5 shadow-sm space-y-3.5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/25">
                <TrashIcon className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white">
                  Hapus Cache Aplikasi &amp; HP
                </h2>
                <p className="text-xs text-slate-400">
                  Segarkan penyimpanan sementara agar aplikasi tetap ringan
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClearAppCache}
              disabled={clearingCache}
              className="w-full rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-4 py-2.5 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/25 disabled:opacity-60"
            >
              {clearingCache
                ? "Membersihkan..."
                : "Bersihkan Cache BersihGuard Sekarang"}
            </button>

            {cacheClearedCount !== null && (
              <p className="text-xs font-medium text-emerald-400">
                Cache aplikasi BersihGuard telah dibersihkan ({cacheClearedCount}{" "}
                item lokal).
              </p>
            )}

            <div className="rounded-xl bg-[#0B1120] p-3.5 space-y-2 border border-slate-800">
              <p className="text-xs font-bold text-slate-100">
                Cara Hapus Cache Aplikasi Lain di Android (Aman Tanpa Aplikasi
                Tambahan):
              </p>
              <ol className="list-decimal pl-4 space-y-1.5 text-xs text-slate-300 leading-relaxed">
                <li>
                  Buka <strong className="text-white">Pengaturan (Settings)</strong>{" "}
                  HP Anda, lalu pilih{" "}
                  <strong className="text-white">Aplikasi (Apps)</strong>.
                </li>
                <li>
                  Pilih aplikasi yang terasa berat (misalnya Chrome, TikTok,
                  Instagram, atau YouTube).
                </li>
                <li>
                  Ketuk{" "}
                  <strong className="text-white">Penyimpanan (Storage)</strong>,
                  lalu tekan{" "}
                  <strong className="text-white">
                    Hapus Cache (Clear Cache)
                  </strong>{" "}
                  — jangan pilih Hapus Data agar akun tidak keluar.
                </li>
              </ol>
              <p className="pt-1 text-[11px] text-amber-300/90 leading-relaxed">
                <strong>Info Keamanan:</strong> Sistem Android melarang aplikasi
                web menghapus cache milik aplikasi lain secara otomatis demi
                keamanan privasi Anda. Hindari aplikasi &ldquo;RAM Booster&rdquo;
                yang justru menampilkan iklan baru.
              </p>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
