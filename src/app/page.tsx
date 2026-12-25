import { Suspense } from "react";
import { connection } from "next/server";
import { count, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  dnsServersTable,
  filterDomainsTable,
  protectionChecksTable,
} from "@/db/schema";
import { ensureSeeded } from "@/db/seed";
import { BersihGuardApp } from "@/components/BersihGuardApp";

async function HomeContent() {
  await connection();
  await ensureSeeded();

  const [dnsServers, [blockedCountRow], [whitelistCountRow], [checksCountRow]] =
    await Promise.all([
      db
        .select({
          id: dnsServersTable.id,
          code: dnsServersTable.code,
          name: dnsServersTable.name,
          hostname: dnsServersTable.hostname,
          description: dnsServersTable.description,
          isRecommended: dnsServersTable.isRecommended,
        })
        .from(dnsServersTable)
        .where(eq(dnsServersTable.isActive, true))
        .orderBy(desc(dnsServersTable.isRecommended), dnsServersTable.id),
      db
        .select({ total: count() })
        .from(filterDomainsTable)
        .where(eq(filterDomainsTable.ruleType, "block")),
      db
        .select({ total: count() })
        .from(filterDomainsTable)
        .where(eq(filterDomainsTable.ruleType, "allow")),
      db.select({ total: count() }).from(protectionChecksTable),
    ]);

  return (
    <BersihGuardApp
      initialDnsServers={dnsServers}
      initialStats={{
        blockedDomains: blockedCountRow?.total ?? 0,
        whitelistedDomains: whitelistCountRow?.total ?? 0,
        totalChecks: checksCountRow?.total ?? 0,
      }}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-[#090E17] flex items-center justify-center p-6 text-xs font-medium text-slate-400">
          Memuat BersihGuard...
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
