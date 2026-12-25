import { count } from "drizzle-orm";
import { db } from "@/db";
import { dnsServersTable, filterDomainsTable } from "@/db/schema";

const INITIAL_DNS_SERVERS = [
  {
    code: "DNS-202612-001",
    name: "AdGuard DNS (Rekomendasi)",
    hostname: "dns.adguard-dns.com",
    description:
      "Paling stabil untuk HP Android di Indonesia. Memblokir iklan banner, pop-up browser, dan iklan game ringan tanpa memperlambat internet.",
    isRecommended: true,
    isActive: true,
  },
  {
    code: "DNS-202612-002",
    name: "Mullvad AdBlock DNS",
    hostname: "adblock.dns.mullvad.net",
    description:
      "Fokus privasi tinggi tanpa pencatatan log. Efektif memblokir jaringan iklan dan pelacak tersembunyi.",
    isRecommended: false,
    isActive: true,
  },
  {
    code: "DNS-202612-003",
    name: "AdGuard Family Protection",
    hostname: "family.adguard-dns.com",
    description:
      "Selain memblokir iklan & pelacak, juga otomatis menyaring situs dewasa dan mengaktifkan SafeSearch untuk HP anak.",
    isRecommended: false,
    isActive: true,
  },
];

const INITIAL_FILTER_DOMAINS = [
  {
    code: "DOM-202612-001",
    domain: "doubleclick.net",
    category: "ads",
    ruleType: "block",
    notes: "Jaringan iklan banner & pop-up Google DoubleClick",
  },
  {
    code: "DOM-202612-002",
    domain: "pagead2.googlesyndication.com",
    category: "ads",
    ruleType: "block",
    notes: "Server penayang iklan AdSense di berbagai situs & artikel",
  },
  {
    code: "DOM-202612-003",
    domain: "adservice.google.com",
    category: "ads",
    ruleType: "block",
    notes: "Layanan pengirim skrip iklan otomatis di browser HP",
  },
  {
    code: "DOM-202612-004",
    domain: "ads.pubmatic.com",
    category: "ads",
    ruleType: "block",
    notes: "Jaringan iklan programatik pihak ketiga",
  },
  {
    code: "DOM-202612-005",
    domain: "google-analytics.com",
    category: "tracker",
    ruleType: "block",
    notes: "Pelacak aktivitas kunjungan halaman web",
  },
  {
    code: "DOM-202612-006",
    domain: "app-measurement.com",
    category: "tracker",
    ruleType: "block",
    notes: "Pelacak telemetri & perilaku di dalam aplikasi HP",
  },
  {
    code: "DOM-202612-007",
    domain: "graph.facebook.com",
    category: "tracker",
    ruleType: "block",
    notes: "Pelacak SDK aplikasi (catatan: bisa memengaruhi login FB di game)",
  },
  {
    code: "DOM-202612-008",
    domain: "ad.doubleclick.net",
    category: "ads",
    ruleType: "block",
    notes: "Subdomain pengarah klik iklan & pelacakan konversi",
  },
  {
    code: "DOM-202612-009",
    domain: "popads.net",
    category: "malware",
    ruleType: "block",
    notes: "Iklan pop-under agresif yang sering membuka tab baru sendiri",
  },
  {
    code: "DOM-202612-010",
    domain: "propellerads.com",
    category: "malware",
    ruleType: "block",
    notes: "Jaringan iklan redirect & notifikasi spam di Android",
  },
  {
    code: "DOM-202612-011",
    domain: "whatsapp.net",
    category: "whitelist",
    ruleType: "allow",
    notes: "Domain inti WhatsApp agar pesan & panggilan tetap lancar",
  },
  {
    code: "DOM-202612-012",
    domain: "bca.co.id",
    category: "whitelist",
    ruleType: "allow",
    notes: "Domain perbankan agar aplikasi m-banking tidak terganggu",
  },
];

let seedPromise: Promise<void> | null = null;

/**
 * Mengisi data awal secara idempoten hanya jika tabel masih kosong.
 */
export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = (async () => {
      const [dnsCount] = await db
        .select({ total: count() })
        .from(dnsServersTable);

      if ((dnsCount?.total ?? 0) === 0) {
        await db
          .insert(dnsServersTable)
          .values(INITIAL_DNS_SERVERS)
          .onConflictDoNothing();
      }

      const [domainCount] = await db
        .select({ total: count() })
        .from(filterDomainsTable);

      if ((domainCount?.total ?? 0) === 0) {
        await db
          .insert(filterDomainsTable)
          .values(INITIAL_FILTER_DOMAINS)
          .onConflictDoNothing();
      }
    })().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }

  return seedPromise;
}
