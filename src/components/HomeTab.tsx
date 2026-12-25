"use client";

import React, { useState } from "react";
import {
  CheckIcon,
  CopyIcon,
  RefreshIcon,
  ShieldCheckIcon,
} from "./Icons";
import { InstallPwaBanner } from "./InstallPwaBanner";

export interface DnsServerItem {
  id: number;
  code: string;
  name: string;
  hostname: string;
  description: string;
  isRecommended: boolean;
}

export interface OverviewStats {
  blockedDomains: number;
  whitelistedDomains: number;
  totalChecks: number;
}

interface HomeTabProps {
  dnsServers: DnsServerItem[];
  stats: OverviewStats | null;
  loading: boolean;
  onRefresh: () => void;
  onToast: (message: string, type?: "success" | "error") => void;
  onGoToTest: () => void;
}

type BrandKey = "umum" | "samsung" | "xiaomi" | "oppo";

const BRAND_GUIDES: Record<
  BrandKey,
  { label: string; steps: string[] }
> = {
  umum: {
    label: "Android Umum",
    steps: [
      "Buka Pengaturan (Settings) di HP Android Anda.",
      "Pilih menu Jaringan & Internet (Network & Internet), lalu ketuk DNS Pribadi (Private DNS).",
      "Pilih 'Nama host penyedia DNS pribadi', tempel alamat DNS di atas, lalu ketuk Simpan.",
    ],
  },
  samsung: {
    label: "Samsung",
    steps: [
      "Buka Pengaturan (Settings) > Koneksi (Connections).",
      "Ketuk Pengaturan koneksi lainnya (More connection settings) > DNS Pribadi.",
      "Pilih 'Nama host penyedia DNS pribadi', tempel alamat DNS di atas, lalu Simpan.",
    ],
  },
  xiaomi: {
    label: "Xiaomi / Redmi",
    steps: [
      "Buka Setelan (Settings) > Koneksi & berbagi (Connection & sharing).",
      "Ketuk DNS Pribadi (Private DNS).",
      "Pilih 'Nama host penyedia DNS pribadi', tempel alamat DNS di atas, lalu ketuk Simpan.",
    ],
  },
  oppo: {
    label: "Oppo / Realme / Vivo",
    steps: [
      "Buka Pengaturan > Jaringan Seluler / Koneksi & Berbagi (atau cari 'DNS' di kolom pencarian Pengaturan).",
      "Ketuk DNS Pribadi (Private DNS).",
      "Pilih 'DNS Pribadi Khusus', tempel alamat DNS di atas, lalu tekan Simpan.",
    ],
  },
};

export function HomeTab({
  dnsServers,
  stats,
  loading,
  onRefresh,
  onToast,
  onGoToTest,
}: HomeTabProps) {
  const [selectedBrand, setSelectedBrand] = useState<BrandKey>("umum");
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const primaryDns =
    dnsServers.find((d) => d.isRecommended) ?? dnsServers[0] ?? null;

  async function handleCopy(server: DnsServerItem) {
    try {
      await navigator.clipboard.writeText(server.hostname);
      setCopiedId(server.id);
      onToast(`Alamat "${server.hostname}" berhasil disalin!`, "success");
      setTimeout(() => setCopiedId(null), 2200);
    } catch {
      onToast(
        "Gagal menyalin otomatis. Silakan salin teks secara manual.",
        "error"
      );
    }
  }

  return (
    <div className="space-y-4">
      {/* Hero Security Status Card */}
      <section className="rounded-2xl border border-emerald-500/25 bg-gradient-to-br from-[#0F172A] via-[#111827] to-[#0B1F1A] p-5 text-slate-100 shadow-lg">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              <ShieldCheckIcon className="w-6 h-6" />
            </div>
            <div>
              <span className="inline-flex items-center rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300 border border-emerald-500/20">
                Tanpa Root • Aman &amp; Gratis
              </span>
              <h1 className="mt-1 text-lg font-bold tracking-tight text-white">
                Blokir Iklan di HP Android
              </h1>
            </div>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            title="Segarkan data"
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white disabled:opacity-50"
          >
            <RefreshIcon className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-slate-300">
          Cukup pasang alamat{" "}
          <strong className="text-emerald-300">Private DNS</strong> di
          pengaturan HP Anda. Iklan pop-up browser, banner, pelacak, dan iklan
          game ringan otomatis tersaring sebelum masuk ke HP.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onGoToTest}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition-all duration-200 hover:bg-emerald-400 active:scale-95"
          >
            Cek Status HP Sekarang
          </button>
        </div>
      </section>

      {/* Grid 2 Kolom Metrik (Anti-Tumpuk Vertikal) */}
      <section className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-slate-800 bg-[#111827] p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-400">Domain Diblokir</p>
          <p className="mt-1 text-2xl font-bold text-white">
            {loading && !stats ? "..." : stats?.blockedDomains ?? 0}
          </p>
          <p className="mt-0.5 text-[11px] text-emerald-400 font-medium">
            Tersimpan di Kamus
          </p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#111827] p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-400">Total Tes Proteksi</p>
          <p className="mt-1 text-2xl font-bold text-white">
            {loading && !stats ? "..." : stats?.totalChecks ?? 0}
          </p>
          <p className="mt-0.5 text-[11px] text-sky-400 font-medium">
            Pengecekan perangkat
          </p>
        </div>
      </section>

      {/* Banner Install PWA */}
      <InstallPwaBanner />

      {/* Langkah 1: Pilih & Salin Alamat Private DNS */}
      <section className="rounded-2xl border border-slate-800 bg-[#111827] p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
              Langkah 1
            </span>
            <h2 className="text-base font-bold text-white">
              Salin Alamat Private DNS
            </h2>
          </div>
          {primaryDns && (
            <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 border border-emerald-500/20">
              Siap Pakai
            </span>
          )}
        </div>

        {loading && dnsServers.length === 0 ? (
          <div className="space-y-2">
            <div className="h-16 animate-pulse rounded-xl bg-slate-800" />
            <div className="h-16 animate-pulse rounded-xl bg-slate-800" />
          </div>
        ) : dnsServers.length === 0 ? (
          <p className="text-xs text-slate-400">
            Belum ada server DNS aktif di database.
          </p>
        ) : (
          <div className="space-y-2.5">
            {dnsServers.map((server) => {
              const isCopied = copiedId === server.id;
              return (
                <div
                  key={server.id}
                  className={`rounded-xl border p-3.5 transition-all duration-200 ${
                    server.isRecommended
                      ? "border-emerald-500/35 bg-emerald-950/25"
                      : "border-slate-800 bg-[#0B1120]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="text-sm font-semibold text-white">
                          {server.name}
                        </h3>
                        {server.isRecommended && (
                          <span className="rounded-md bg-emerald-500 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                            Utama
                          </span>
                        )}
                      </div>
                      <p className="mt-1 font-mono text-xs font-semibold text-emerald-300 break-all">
                        {server.hostname}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(server)}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all duration-200 active:scale-95 ${
                        isCopied
                          ? "bg-emerald-500 text-slate-950"
                          : "bg-slate-800 text-slate-100 hover:bg-slate-700 border border-slate-700"
                      }`}
                    >
                      {isCopied ? (
                        <>
                          <CheckIcon className="w-3.5 h-3.5" />
                          Tersalin
                        </>
                      ) : (
                        <>
                          <CopyIcon className="w-3.5 h-3.5" />
                          Salin
                        </>
                      )}
                    </button>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">
                    {server.description}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Langkah 2: Panduan 3 Langkah Sesuai Merek HP */}
      <section className="rounded-2xl border border-slate-800 bg-[#111827] p-4 shadow-sm space-y-3">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
            Langkah 2
          </span>
          <h2 className="text-base font-bold text-white">
            Pasang di Pengaturan HP Anda
          </h2>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(BRAND_GUIDES) as BrandKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setSelectedBrand(key)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all duration-200 ${
                selectedBrand === key
                  ? "bg-emerald-500 text-slate-950"
                  : "bg-[#0B1120] text-slate-300 border border-slate-800 hover:border-slate-700"
              }`}
            >
              {BRAND_GUIDES[key].label}
            </button>
          ))}
        </div>

        <ol className="space-y-2.5 pt-1">
          {BRAND_GUIDES[selectedBrand].steps.map((step, idx) => (
            <li
              key={idx}
              className="flex items-start gap-3 rounded-xl bg-[#0B1120] border border-slate-800/80 p-3 text-xs leading-relaxed text-slate-300"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-[11px] font-bold text-emerald-300 border border-emerald-500/30">
                {idx + 1}
              </span>
              <span className="pt-0.5">{step}</span>
            </li>
          ))}
        </ol>

        <div className="rounded-xl border border-amber-500/25 bg-amber-950/25 p-3 text-[11px] leading-relaxed text-amber-200">
          <strong>Catatan Jujur:</strong> Private DNS efektif memblokir iklan di
          browser, situs berita, pop-up, dan banyak game ringan. Namun untuk iklan
          yang menyatu di server video utama (seperti iklan di aplikasi YouTube
          resmi), sistem DNS tidak bisa memisahkan iklan dari videonya.
        </div>
      </section>
    </div>
  );
}
