"use client";

import React, { useCallback, useEffect, useState } from "react";
import { LockKeyIcon, TrashIcon } from "./Icons";
import type { DnsServerItem } from "./HomeTab";
import type { FilterDomainItem } from "./FilterTab";

interface CheckLogItem {
  id: number;
  checkCode: string;
  status: string;
  blockedCount: number;
  totalTested: number;
  deviceHint: string;
  createdAt: string;
}

interface AdminTabProps {
  onMutateData: () => void;
  onToast: (message: string, type?: "success" | "error") => void;
}

export function AdminTab({ onMutateData, onToast }: AdminTabProps) {
  const [checkingSession, setCheckingSession] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [submittingPin, setSubmittingPin] = useState(false);

  const [subTab, setSubTab] = useState<"domains" | "dns" | "logs">("domains");
  const [domains, setDomains] = useState<FilterDomainItem[]>([]);
  const [servers, setServers] = useState<DnsServerItem[]>([]);
  const [logs, setLogs] = useState<CheckLogItem[]>([]);

  // Form Domain
  const [newDomain, setNewDomain] = useState("");
  const [newCategory, setNewCategory] = useState("ads");
  const [newNotes, setNewNotes] = useState("");
  const [savingDomain, setSavingDomain] = useState(false);

  // Form DNS
  const [dnsName, setDnsName] = useState("");
  const [dnsHost, setDnsHost] = useState("");
  const [dnsDesc, setDnsDesc] = useState("");
  const [dnsRec, setDnsRec] = useState(false);
  const [savingDns, setSavingDns] = useState(false);

  const loadAdminData = useCallback(async () => {
    try {
      const [domRes, dnsRes, logRes] = await Promise.all([
        fetch("/api/domains?limit=30&page=1"),
        fetch("/api/admin/dns"),
        fetch("/api/checks"),
      ]);

      if (domRes.ok) {
        const d = (await domRes.json()) as { items?: FilterDomainItem[] };
        setDomains(d.items ?? []);
      }
      if (dnsRes.ok) {
        const s = (await dnsRes.json()) as { servers?: DnsServerItem[] };
        setServers(s.servers ?? []);
      }
      if (logRes.ok) {
        const l = (await logRes.json()) as { checks?: CheckLogItem[] };
        setLogs(l.checks ?? []);
      }
    } catch {
      onToast("Gagal memuat data admin.", "error");
    }
  }, [onToast]);

  useEffect(() => {
    let cancelled = false;
    async function checkAuth() {
      try {
        const res = await fetch("/api/admin/session");
        const json = (await res.json()) as { authenticated?: boolean };
        if (!cancelled) {
          const isAuth = Boolean(json.authenticated);
          setAuthenticated(isAuth);
          if (isAuth) {
            await loadAdminData();
          }
        }
      } finally {
        if (!cancelled) setCheckingSession(false);
      }
    }
    checkAuth();
    return () => {
      cancelled = true;
    };
  }, [loadAdminData]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!pinInput.trim()) return;
    setSubmittingPin(true);
    try {
      const res = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: pinInput.trim() }),
      });
      const json = (await res.json()) as {
        authenticated?: boolean;
        error?: string;
      };
      if (!res.ok) {
        onToast(json.error ?? "PIN salah.", "error");
        return;
      }
      setAuthenticated(true);
      setPinInput("");
      onToast("Berhasil masuk sebagai Admin.", "success");
      await loadAdminData();
    } catch {
      onToast("Terjadi kesalahan koneksi.", "error");
    } finally {
      setSubmittingPin(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/session", { method: "DELETE" });
    setAuthenticated(false);
    onToast("Sesi Admin ditutup.", "success");
  }

  async function handleAddDomain(e: React.FormEvent) {
    e.preventDefault();
    setSavingDomain(true);
    try {
      const res = await fetch("/api/admin/domains", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domain: newDomain.trim(),
          category: newCategory,
          notes: newNotes.trim(),
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        onToast(json.error ?? "Gagal menambah domain.", "error");
        return;
      }
      setNewDomain("");
      setNewNotes("");
      onToast("Domain berhasil ditambahkan ke Neon DB!", "success");
      onMutateData();
      await loadAdminData();
    } catch {
      onToast("Koneksi gagal saat menambah domain.", "error");
    } finally {
      setSavingDomain(false);
    }
  }

  async function handleDeleteDomain(id: number) {
    try {
      const res = await fetch(`/api/admin/domains?id=${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        onToast("Gagal menghapus domain.", "error");
        return;
      }
      onToast("Domain dihapus.", "success");
      onMutateData();
      await loadAdminData();
    } catch {
      onToast("Koneksi gagal.", "error");
    }
  }

  async function handleAddDns(e: React.FormEvent) {
    e.preventDefault();
    setSavingDns(true);
    try {
      const res = await fetch("/api/admin/dns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: dnsName.trim(),
          hostname: dnsHost.trim(),
          description: dnsDesc.trim(),
          isRecommended: dnsRec,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        onToast(json.error ?? "Gagal menambah DNS server.", "error");
        return;
      }
      setDnsName("");
      setDnsHost("");
      setDnsDesc("");
      setDnsRec(false);
      onToast("Server DNS berhasil ditambahkan!", "success");
      onMutateData();
      await loadAdminData();
    } catch {
      onToast("Koneksi gagal saat menambah DNS.", "error");
    } finally {
      setSavingDns(false);
    }
  }

  async function handleDeleteDns(id: number) {
    try {
      const res = await fetch(`/api/admin/dns?id=${id}`, { method: "DELETE" });
      if (!res.ok) {
        onToast("Gagal menghapus server DNS.", "error");
        return;
      }
      onToast("Server DNS dihapus.", "success");
      onMutateData();
      await loadAdminData();
    } catch {
      onToast("Koneksi gagal.", "error");
    }
  }

  if (checkingSession) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-[#111827] p-6 text-center text-xs text-slate-400">
        Memeriksa sesi Admin...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <section className="rounded-2xl border border-slate-800 bg-[#111827] p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400 border border-violet-500/25">
            <LockKeyIcon className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-white">Panel Admin</h1>
            <p className="text-xs text-slate-400">
              Masukkan PIN Admin untuk mengelola daftar blokir &amp; DNS
            </p>
          </div>
        </div>

        <form onSubmit={handleLogin} className="space-y-3">
          <input
            type="password"
            inputMode="numeric"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder="Masukkan PIN Admin..."
            required
            className="w-full rounded-xl border border-slate-800 bg-[#0B1120] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-violet-400/60 focus:outline-none"
          />
          <button
            type="submit"
            disabled={submittingPin}
            className="w-full rounded-xl bg-violet-500 px-4 py-2.5 text-xs font-semibold text-white transition-all hover:bg-violet-400 disabled:opacity-60"
          >
            {submittingPin ? "Memverifikasi..." : "Masuk ke Panel Admin"}
          </button>
        </form>
      </section>
    );
  }

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-slate-800 bg-[#111827] p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h1 className="text-base font-bold text-white">
            Kelola BersihGuard
          </h1>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:bg-slate-800"
          >
            Keluar
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              ["domains", "Domain"],
              ["dns", "Server DNS"],
              ["logs", "Riwayat Tes"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSubTab(key)}
              className={`rounded-xl py-2 text-xs font-semibold transition-all ${
                subTab === key
                  ? "bg-violet-500 text-white"
                  : "bg-[#0B1120] text-slate-400 border border-slate-800 hover:text-slate-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {subTab === "domains" && (
        <section className="rounded-2xl border border-slate-800 bg-[#111827] p-4 shadow-sm space-y-4">
          <form onSubmit={handleAddDomain} className="space-y-2.5">
            <h2 className="text-sm font-bold text-white">Tambah Domain Baru</h2>
            <input
              type="text"
              value={newDomain}
              onChange={(e) => setNewDomain(e.target.value)}
              placeholder="Contoh: ads.example.com"
              required
              className="w-full rounded-xl border border-slate-800 bg-[#0B1120] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-violet-400/60 focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="rounded-xl border border-slate-800 bg-[#0B1120] px-3 py-2 text-xs text-slate-100 focus:border-violet-400/60 focus:outline-none"
              >
                <option value="ads">Iklan (Block)</option>
                <option value="tracker">Pelacak (Block)</option>
                <option value="malware">Malware (Block)</option>
                <option value="whitelist">Whitelist (Izinkan)</option>
              </select>
              <input
                type="text"
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                placeholder="Keterangan singkat..."
                className="rounded-xl border border-slate-800 bg-[#0B1120] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-violet-400/60 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={savingDomain}
              className="w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
            >
              {savingDomain ? "Menyimpan..." : "Simpan Domain"}
            </button>
          </form>

          <div className="space-y-2 border-t border-slate-800 pt-3">
            {domains.map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#0B1120] px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="font-mono text-xs font-semibold text-slate-100 break-all">
                    {d.domain}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {d.code} • {d.category}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteDomain(d.id)}
                  className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-950/60"
                  title="Hapus domain"
                >
                  <TrashIcon className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {subTab === "dns" && (
        <section className="rounded-2xl border border-slate-800 bg-[#111827] p-4 shadow-sm space-y-4">
          <form onSubmit={handleAddDns} className="space-y-2.5">
            <h2 className="text-sm font-bold text-white">
              Tambah Server Private DNS
            </h2>
            <input
              type="text"
              value={dnsName}
              onChange={(e) => setDnsName(e.target.value)}
              placeholder="Nama layanan (misal: Control D Ads)"
              required
              className="w-full rounded-xl border border-slate-800 bg-[#0B1120] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-violet-400/60 focus:outline-none"
            />
            <input
              type="text"
              value={dnsHost}
              onChange={(e) => setDnsHost(e.target.value)}
              placeholder="Hostname DNS (misal: p2.freedns.controld.com)"
              required
              className="w-full rounded-xl border border-slate-800 bg-[#0B1120] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-violet-400/60 focus:outline-none"
            />
            <input
              type="text"
              value={dnsDesc}
              onChange={(e) => setDnsDesc(e.target.value)}
              placeholder="Deskripsi singkat..."
              className="w-full rounded-xl border border-slate-800 bg-[#0B1120] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-violet-400/60 focus:outline-none"
            />
            <label className="flex items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={dnsRec}
                onChange={(e) => setDnsRec(e.target.checked)}
                className="rounded border-slate-700 bg-[#0B1120]"
              />
              Jadikan rekomendasi utama
            </label>
            <button
              type="submit"
              disabled={savingDns}
              className="w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
            >
              {savingDns ? "Menyimpan..." : "Simpan Server DNS"}
            </button>
          </form>

          <div className="space-y-2 border-t border-slate-800 pt-3">
            {servers.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#0B1120] px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-100">{s.name}</p>
                  <p className="font-mono text-[11px] text-emerald-300 break-all">
                    {s.hostname}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteDns(s.id)}
                  className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-950/60"
                  title="Hapus server"
                >
                  <TrashIcon className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {subTab === "logs" && (
        <section className="rounded-2xl border border-slate-800 bg-[#111827] p-4 shadow-sm space-y-2.5">
          <h2 className="text-sm font-bold text-white">
            Riwayat Tes Proteksi (20 Terbaru)
          </h2>
          {logs.length === 0 ? (
            <p className="text-xs text-slate-400">Belum ada riwayat tes.</p>
          ) : (
            logs.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#0B1120] px-3 py-2 text-xs"
              >
                <div>
                  <p className="font-mono font-semibold text-slate-100">
                    {log.checkCode}
                  </p>
                  <p className="text-[11px] text-slate-400">{log.deviceHint}</p>
                </div>
                <div className="text-right">
                  <span className="font-semibold text-emerald-300">
                    {log.blockedCount}/{log.totalTested} diblokir
                  </span>
                  <p className="text-[10px] text-slate-500">
                    {new Date(log.createdAt).toLocaleString("id-ID")}
                  </p>
                </div>
              </div>
            ))
          )}
        </section>
      )}
    </div>
  );
}
