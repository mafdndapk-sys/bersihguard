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

export function BersihGuardApp({
  initialDnsServers,
  initialStats,
}: BersihGuardAppProps) {
  const [activeTab, setActiveTab] = useState<NavTab>("home");

  // Client-side in-memory cache untuk perpindahan menu instan
  const [dnsServers, setDnsServers] = useState<DnsServerItem[]>(initialDnsServers);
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
    <div className="min-h-dvh bg-slate-50 text-slate-900 pb-24">
      {/* Top App Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-md items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <img
              src="/icon.svg"
              alt="Logo Keamanan BersihGuard"
              width={34}
              height={34}
              className="h-8.5 w-8.5 rounded-xl shrink-0"
            />
            <div>
              <span className="text-sm font-bold tracking-tight text-slate-900">
                BersihGuard
              </span>
              <span className="block text-[10px] font-medium text-slate-500">
                Pemblokir Iklan Android
              </span>
            </div>
          </div>
          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 border border-emerald-200/60">
            Versi Ringan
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
          <AdminTab
            onMutateData={handleInvalidateAll}
            onToast={showToast}
          />
        )}

        {/* Info Pengembang */}
        <footer className="mt-6 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-center shadow-2xs">
          <p className="text-xs font-semibold text-slate-800">
            BersihGuard • Keamanan &amp; Blokir Iklan Android
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Dikembangkan oleh{" "}
            <span className="font-semibold text-slate-700">
              Petro Prabu Bangkit
            </span>{" "}
            • Dilindungi Enkripsi &amp; Rate-Limit
          </p>
        </footer>
      </main>

      {/* Floating Custom Toast */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2">
          <div
            className={`rounded-xl px-4 py-3 text-xs font-semibold text-white shadow-lg transition-all ${
              toast.type === "error" ? "bg-rose-600" : "bg-slate-900"
            }`}
          >
            {toast.message}
          </div>
        </div>
      )}

      {/* Fixed Bottom Navigation (Mobile-First Thumb Zone) */}
      <nav
        aria-label="Navigasi utama"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 px-2 py-1.5">
          {(
            [
              { id: "home", label: "Beranda", Icon: HomeIcon },
              { id: "test", label: "Tes", Icon: PulseCheckIcon },
              { id: "filter", label: "Filter", Icon: ListFilterIcon },
              { id: "admin", label: "Admin", Icon: LockKeyIcon },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold transition-all duration-200 ${
                  active
                    ? "text-emerald-700 bg-emerald-50/80"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
