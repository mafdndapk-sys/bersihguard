"use client";

import React, { useCallback, useRef, useState } from "react";
import {
  HomeIcon,
  ListFilterIcon,
  LockKeyIcon,
  PulseCheckIcon,
} from "./Icons";
import { HomeTab, type DnsServerItem, type OverviewStats } from "./HomeTab";
import { TestTab } from "./TestTab";
import { FilterTab, type DomainPageResponse } from "./FilterTab";
import { AdminTab } from "./AdminTab";

type NavTab = "home" | "test" | "filter" | "admin";

interface BersihGuardAppProps {
  initialDnsServers: DnsServerItem[];
  initialStats: OverviewStats;
}

const NAV_ITEMS = [
  {
    id: "home" as const,
    label: "Beranda",
    Icon: HomeIcon,
    activeColor: "text-emerald-300 bg-emerald-500/15 border-emerald-500/30",
    idleColor: "text-emerald-400/70 hover:text-emerald-300",
    iconGlow: "drop-shadow-[0_0_6px_rgba(52,211,153,0.45)]",
  },
  {
    id: "test" as const,
    label: "Tes",
    Icon: PulseCheckIcon,
    activeColor: "text-sky-300 bg-sky-500/15 border-sky-500/30",
    idleColor: "text-sky-400/70 hover:text-sky-300",
    iconGlow: "drop-shadow-[0_0_6px_rgba(56,189,248,0.45)]",
  },
  {
    id: "filter" as const,
    label: "Filter",
    Icon: ListFilterIcon,
    activeColor: "text-amber-300 bg-amber-500/15 border-amber-500/30",
    idleColor: "text-amber-400/70 hover:text-amber-300",
    iconGlow: "drop-shadow-[0_0_6px_rgba(251,191,36,0.45)]",
  },
  {
    id: "admin" as const,
    label: "Admin",
    Icon: LockKeyIcon,
    activeColor: "text-violet-300 bg-violet-500/15 border-violet-500/30",
    idleColor: "text-violet-400/70 hover:text-violet-300",
    iconGlow: "drop-shadow-[0_0_6px_rgba(167,139,250,0.45)]",
  },
];

export function BersihGuardApp({
  initialDnsServers,
  initialStats,
}: BersihGuardAppProps) {
  const [activeTab, setActiveTab] = useState<NavTab>("home");

  // Client-side in-memory cache untuk perpindahan menu instan
  const [dnsServers, setDnsServers] =
    useState<DnsServerItem[]>(initialDnsServers);
  const [stats, setStats] = useState<OverviewStats>(initialStats);
  const [loadingOverview, setLoadingOverview] = useState(false);

  const [domainCacheKey, setDomainCacheKey] = useState<string | null>(null);
  const [domainCacheData, setDomainCacheData] =
    useState<DomainPageResponse | null>(null);

  // Toast kustom (anti alert bawaan browser)
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback(
    (message: string, type: "success" | "error" = "success") => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      setToast({ message, type });
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
      }, 2800);
    },
    []
  );

  const refreshOverview = useCallback(async () => {
    setLoadingOverview(true);
    try {
      const res = await fetch("/api/overview", { cache: "no-store" });
      if (!res.ok) {
        showToast("Gagal menyegarkan data dari server.", "error");
        return;
      }
      const json = (await res.json()) as {
        dnsServers?: DnsServerItem[];
        stats?: OverviewStats;
      };
      if (json.dnsServers) setDnsServers(json.dnsServers);
      if (json.stats) setStats(json.stats);
    } catch {
      showToast("Koneksi jaringan bermasalah.", "error");
    } finally {
      setLoadingOverview(false);
    }
  }, [showToast]);

  const handleDomainCacheUpdate = useCallback(
    (key: string, data: DomainPageResponse) => {
      setDomainCacheKey(key);
      setDomainCacheData(data);
    },
    []
  );

  const handleInvalidateAll = useCallback(() => {
    setDomainCacheKey(null);
    setDomainCacheData(null);
    void refreshOverview();
  }, [refreshOverview]);

  return (
    <div className="min-h-dvh bg-[#090E17] text-slate-100 pb-24">
      {/* Top App Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#0B1120]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-md items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <img
              src="/icon.svg"
              alt="Logo Keamanan BersihGuard"
              width={34}
              height={34}
              className="h-8.5 w-8.5 rounded-xl shrink-0 ring-1 ring-emerald-500/30"
            />
            <div>
              <span className="text-sm font-bold tracking-tight text-white">
                BersihGuard
              </span>
              <span className="block text-[10px] font-medium text-slate-400">
                Keamanan &amp; Blokir Iklan
              </span>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-400 border border-emerald-500/25">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Proteksi Aktif
          </span>
        </div>
      </header>

      {/* Main Content (Mobile-First Container) */}
      <main className="mx-auto max-w-md px-4 pt-4">
        {activeTab === "home" && (
          <HomeTab
            dnsServers={dnsServers}
            stats={stats}
            loading={loadingOverview}
            onRefresh={() => void refreshOverview()}
            onToast={showToast}
            onGoToTest={() => setActiveTab("test")}
          />
        )}

        {activeTab === "test" && (
          <TestTab
            onCheckSaved={() => void refreshOverview()}
            onClearMemoryCache={handleInvalidateAll}
            onToast={showToast}
          />
        )}

        {activeTab === "filter" && (
          <FilterTab
            cachedKey={domainCacheKey}
            cachedData={domainCacheData}
            onCacheUpdate={handleDomainCacheUpdate}
          />
        )}

        {activeTab === "admin" && (
          <AdminTab onMutateData={handleInvalidateAll} onToast={showToast} />
        )}

        {/* Info Pengembang */}
        <footer className="mt-6 rounded-2xl border border-slate-800/80 bg-[#111827] px-4 py-3 text-center">
          <p className="text-xs font-semibold text-slate-200">
            BersihGuard • Keamanan &amp; Blokir Iklan Android
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            Dikembangkan oleh{" "}
            <span className="font-semibold text-emerald-400">Paul D&amp;D</span>{" "}
            • Dilindungi Enkripsi &amp; Rate-Limit
          </p>
        </footer>
      </main>

      {/* Floating Custom Toast */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2">
          <div
            className={`rounded-xl px-4 py-3 text-xs font-semibold text-white shadow-xl border transition-all ${
              toast.type === "error"
                ? "bg-rose-950/95 border-rose-500/40 text-rose-100"
                : "bg-slate-900/95 border-emerald-500/40 text-emerald-100"
            }`}
          >
            {toast.message}
          </div>
        </div>
      )}

      {/* Fixed Bottom Navigation (Vibrant Security Icons) */}
      <nav
        aria-label="Navigasi utama"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-800/90 bg-[#0B1120]/95 backdrop-blur-md"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 gap-1 px-2 py-1.5">
          {NAV_ITEMS.map(({ id, label, Icon, activeColor, idleColor, iconGlow }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-1.5 text-[11px] font-semibold transition-all duration-200 ${
                  active
                    ? activeColor
                    : `border-transparent ${idleColor}`
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? iconGlow : ""}`} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
