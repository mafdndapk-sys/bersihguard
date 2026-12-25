"use client";

import React, { useEffect, useState } from "react";
import { DownloadIcon, ListFilterIcon, SearchIcon } from "./Icons";

export interface FilterDomainItem {
  id: number;
  code: string;
  domain: string;
  category: string;
  ruleType: string;
  notes: string;
}

export interface DomainPageResponse {
  items: FilterDomainItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface FilterTabProps {
  cachedKey: string | null;
  cachedData: DomainPageResponse | null;
  onCacheUpdate: (key: string, data: DomainPageResponse) => void;
}

const CATEGORIES = [
  { key: "all", label: "Semua" },
  { key: "ads", label: "Iklan" },
  { key: "tracker", label: "Pelacak" },
  { key: "malware", label: "Malware" },
  { key: "whitelist", label: "Whitelist" },
];

export function FilterTab({
  cachedKey,
  cachedData,
  onCacheUpdate,
}: FilterTabProps) {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<DomainPageResponse | null>(cachedData);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const requestKey = `${debouncedQuery}|${category}|${page}`;
  const activeData =
    cachedKey === requestKey && cachedData ? cachedData : data;

  useEffect(() => {
    if (cachedKey === requestKey && cachedData) {
      return;
    }

    let cancelled = false;
    async function loadDomains() {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          q: debouncedQuery,
          category,
          page: String(page),
          limit: "8",
        });
        const res = await fetch(`/api/domains?${params.toString()}`);
        if (!res.ok) return;
        const json = (await res.json()) as DomainPageResponse;
        if (!cancelled) {
          setData(json);
          onCacheUpdate(requestKey, json);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadDomains();
    return () => {
      cancelled = true;
    };
  }, [
    requestKey,
    debouncedQuery,
    category,
    page,
    cachedKey,
    cachedData,
    onCacheUpdate,
  ]);

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-slate-800 bg-[#111827] p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/25">
              <ListFilterIcon className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-base font-bold text-white">
                Kamus &amp; Filter Domain
              </h1>
              <p className="text-xs text-slate-400">
                Total {activeData?.total ?? 0} aturan tersimpan di database
              </p>
            </div>
          </div>
        </div>

        {/* Tombol Ekspor .txt */}
        <div className="grid grid-cols-2 gap-2">
          <a
            href="/api/domains/export?format=adguard"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#0B1120] px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-800"
          >
            <DownloadIcon className="w-3.5 h-3.5 text-amber-400" />
            Unduh AdGuard (.txt)
          </a>
          <a
            href="/api/domains/export?format=hosts"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#0B1120] px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-800"
          >
            <DownloadIcon className="w-3.5 h-3.5 text-amber-400" />
            Unduh Hosts (.txt)
          </a>
        </div>

        {/* Search Input */}
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari domain iklan atau keterangan..."
            className="w-full rounded-xl border border-slate-800 bg-[#0B1120] py-2.5 pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
          />
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.key}
              type="button"
              onClick={() => {
                setCategory(cat.key);
                setPage(1);
              }}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all duration-200 ${
                category === cat.key
                  ? "bg-amber-400 text-slate-950"
                  : "bg-[#0B1120] text-slate-300 border border-slate-800 hover:border-slate-700"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* List Domain (Wrap rapi, anti terpotong) */}
        {loading && !activeData ? (
          <div className="space-y-2 pt-1">
            <div className="h-14 animate-pulse rounded-xl bg-slate-800" />
            <div className="h-14 animate-pulse rounded-xl bg-slate-800" />
          </div>
        ) : !activeData || activeData.items.length === 0 ? (
          <div className="rounded-xl bg-[#0B1120] border border-slate-800 p-6 text-center text-xs text-slate-400">
            Tidak ada domain yang cocok dengan pencarian Anda.
          </div>
        ) : (
          <div className="space-y-2 pt-1">
            {activeData.items.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-800 bg-[#0B1120] p-3 transition-colors hover:border-slate-700"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-bold text-slate-100 break-all">
                      {item.domain}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {item.notes}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase ${
                      item.ruleType === "allow"
                        ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/25"
                        : "bg-slate-800 text-slate-300 border border-slate-700"
                    }`}
                  >
                    {item.ruleType === "allow" ? "Izin" : item.category}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {activeData && activeData.totalPages > 1 && (
          <div className="flex items-center justify-between pt-2 border-t border-slate-800">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-xl border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 disabled:opacity-40 hover:bg-slate-800"
            >
              Sebelumnya
            </button>
            <span className="text-xs font-medium text-slate-400">
              Hal {activeData.page} / {activeData.totalPages}
            </span>
            <button
              type="button"
              disabled={page >= activeData.totalPages || loading}
              onClick={() =>
                setPage((p) => Math.min(activeData.totalPages, p + 1))
              }
              className="rounded-xl border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 disabled:opacity-40 hover:bg-slate-800"
            >
              Berikutnya
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
