import Image from "next/image";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  Code2,
  Cpu,
  FileText,
  Gauge,
  Globe,
  Layers,
  LayoutGrid,
  Lock,
  LogIn,
  Mail,
  Plug,
  Rocket,
  Settings,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";

const FEATURES = [
  {
    title: "Pemrosesan Kilat",
    description:
      "Engine kompresi dan pengolahan cerdas memproses file PDF multi-halaman dalam hitungan detik langsung di browser Anda.",
    icon: Zap,
    iconBg: "bg-[#FFE4E6] text-[#B91C1C]",
  },
  {
    title: "Privasi Tanpa Kompromi",
    description:
      "Berkas Anda tidak pernah dimonetisasi atau dikirim ke server. Seluruh proses berlangsung secara lokal di memori perangkat Anda.",
    icon: Lock,
    iconBg: "bg-[#DCFCE7] text-[#059669]",
  },
  {
    title: "Dukungan Multi-Format",
    description:
      "Mendukung penggabungan, ekstraksi, rotasi, dan kompresi PDF, JPG, PNG, hingga WEBP secara konsisten tanpa merusak tata letak.",
    icon: LayoutGrid,
    iconBg: "bg-[#E0E7FF] text-[#2563EB]",
  },
  {
    title: "Akses Langsung Tanpa Daftar",
    description:
      "Langsung gunakan semua fitur esensial tanpa verifikasi email, tanpa aplikasi tambahan, dan tanpa biaya tersembunyi.",
    icon: Plug,
    iconBg: "bg-[#EFF4FF] text-slate-700",
  },
];

const DESKTOP_FEATURES = [
  {
    title: "Pemrosesan Kilat",
    description:
      "Kompresi, gabung, dan konversi dokumen selesai dalam hitungan detik berkat eksekusi lokal berkecepatan tinggi.",
    icon: Gauge,
    iconBg: "bg-[#FFF1F2] text-[#E11D48]",
  },
  {
    title: "Privasi Tanpa Kompromi",
    description:
      "Berkas Anda diproses secara terenkripsi dan otomatis dihapus dari memori segera setelah sesi selesai.",
    icon: ShieldCheck,
    iconBg: "bg-[#DCFCE7] text-[#059669]",
  },
  {
    title: "Dukungan Multi-Format",
    description:
      "Mendukung penuh PDF, JPG, PNG, WebP, hingga konversi gambar ke PDF dengan hasil presisi tinggi.",
    icon: Layers,
    iconBg: "bg-[#EEF2FF] text-[#1D4ED8]",
  },
  {
    title: "Akses Langsung Tanpa Daftar",
    description:
      "Langsung unggah dan olah dokumen Anda tanpa perlu membuat akun, verifikasi email, atau instalasi aplikasi.",
    icon: LogIn,
    iconBg: "bg-[#F1F5F9] text-[#0F172A]",
  },
];

const ARCHITECTURE = [
  {
    title: "Client-Side PDF & Canvas",
    subtitle: "Komputasi sisi klien ultra-cepat",
    badge: "Edge CPU",
    badgeTone: "bg-[#F1F5FF] text-slate-700",
    icon: Cpu,
    iconColor: "text-[#B91C1C]",
  },
  {
    title: "Zero-Upload Architecture",
    subtitle: "Tanpa transfer server, latensi nol",
    badge: "100% Lokal",
    badgeTone: "bg-[#E0E7FF] text-[#1D4ED8]",
    icon: Globe,
    iconColor: "text-[#2563EB]",
  },
  {
    title: "Proteksi Memori Browser",
    subtitle: "Data tetap aman di perangkat Anda",
    badge: "Strict Privacy",
    badgeTone: "bg-[#DCFCE7] text-[#065F46]",
    icon: ShieldCheck,
    iconColor: "text-[#059669]",
  },
];

const DESKTOP_ARCHITECTURE = [
  {
    title: "WebAssembly Wasm",
    badge: "CLIENT-SIDE",
    description:
      "Menjalankan mesin pemrosesan dokumen langsung di peramban dengan kecepatan mendekati aplikasi desktop native.",
    icon: Cpu,
    iconBg: "bg-[#FFF1F2] text-[#E11D48]",
  },
  {
    title: "Cloudflare Edge Network",
    badge: "GLOBAL EDGE",
    description:
      "Distribusi aset dan komputasi tepi di lebih dari 300 kota di seluruh dunia untuk latensi minimal di mana pun Anda berada.",
    icon: Globe,
    iconBg: "bg-[#EEF2FF] text-[#1D4ED8]",
  },
  {
    title: "Enkripsi TLS 1.3 256-bit",
    badge: "ZERO-KNOWLEDGE",
    description:
      "Seluruh transmisi data dilindungi oleh protokol enkripsi standar perbankan TLS 1.3 dan AES-256 untuk kerahasiaan mutlak.",
    icon: Lock,
    iconBg: "bg-[#DCFCE7] text-[#059669]",
  },
];

export default function AboutPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-6 pb-16 sm:px-6 sm:py-8 lg:max-w-6xl">
      {/* =====================================================================
          MOBILE / TABLET LAYOUT (< lg) — unchanged
         ===================================================================== */}
      <div className="space-y-5 lg:hidden">
        {/* Hero Card */}
        <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-xs sm:p-6">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#F1F5FF] px-3 py-1 text-[11px] font-bold text-slate-700">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Versi v2.4.0 • Edisi Lokal &amp; Web
          </span>

          <h1 className="mt-3.5 text-[24px] font-extrabold leading-tight tracking-tight text-[#0F172A] sm:text-[28px]">
            DocuFlow: Solusi Cepat, Andal &amp; Aman untuk Segala Kebutuhan Dokumen Anda
          </h1>

          <p className="mt-3 text-[13px] leading-relaxed text-[#64748B]">
            Misi kami adalah mendemokratisasi produktivitas berkas digital. Tanpa unduhan software
            berat, tanpa login rumit—hanya pengolahan PDF dan dokumen gambar yang instan, elegan,
            dan privat.
          </p>

          <div className="mt-5 grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl bg-[#F4F7FF] p-3 text-center">
              <p className="text-lg font-extrabold tracking-tight text-[#B91C1C] sm:text-xl">5+</p>
              <p className="mt-0.5 text-[10px] font-semibold text-slate-500">Alat PDF Praktis</p>
            </div>
            <div className="rounded-2xl bg-[#F4F7FF] p-3 text-center">
              <p className="text-lg font-extrabold tracking-tight text-[#0F172A] sm:text-xl">
                100%
              </p>
              <p className="mt-0.5 text-[10px] font-semibold text-slate-500">Proses Lokal</p>
            </div>
            <div className="rounded-2xl bg-[#F4F7FF] p-3 text-center">
              <p className="text-lg font-extrabold tracking-tight text-[#2563EB] sm:text-xl">
                Gratis
              </p>
              <p className="mt-0.5 text-[10px] font-semibold text-slate-500">Tanpa Watermark</p>
            </div>
          </div>
        </section>

        {/* Komitmen Kualitas Card */}
        <section className="flex items-center gap-3.5 rounded-2xl border border-slate-100 bg-white p-4 shadow-xs">
          <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl border border-slate-100 bg-white shadow-sm">
            <Image
              src="/assets/Logo.png"
              alt="DocuFlow Logo"
              width={44}
              height={44}
              className="object-contain"
            />
          </div>
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1 text-[10px] font-extrabold tracking-wider text-[#B91C1C] uppercase">
              <CheckCircle2 size={11} /> Komitmen Kualitas
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
              Dirancang dengan presisi demi memastikan alur kerja dokumen Anda tetap cepat, rapi,
              dan terjaga privasinya.
            </p>
          </div>
        </section>

        {/* Fitur Utama & Keunggulan */}
        <section aria-labelledby="fitur-unggulan-heading-mobile" className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-4 w-1 rounded-full bg-[#B91C1C]" />
              <h2
                id="fitur-unggulan-heading-mobile"
                className="text-[15px] font-extrabold tracking-tight text-[#0F172A]"
              >
                Fitur Utama &amp; Keunggulan
              </h2>
            </div>
            <span className="text-[11px] font-semibold text-slate-400">Standar Industri</span>
          </div>

          <div className="space-y-2.5">
            {FEATURES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3.5 rounded-2xl border border-slate-100 bg-white p-4 shadow-xs"
                >
                  <span
                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${item.iconBg}`}
                  >
                    <Icon size={18} />
                  </span>
                  <div>
                    <h3 className="text-sm font-extrabold text-[#0F172A]">{item.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Arsitektur & Teknologi Canggih */}
        <section className="rounded-3xl bg-[#EFF4FF] p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <Settings size={16} className="text-[#B91C1C]" />
            <h2 className="text-[15px] font-extrabold tracking-tight text-[#0F172A]">
              Arsitektur &amp; Teknologi Canggih
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#64748B]">
            Infrastruktur modern yang dibangun untuk performa real-time dan keandalan tinggi.
          </p>

          <div className="mt-3.5 space-y-2.5">
            {ARCHITECTURE.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-white p-3.5 shadow-2xs"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-50 ${item.iconColor}`}
                    >
                      <Icon size={18} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold text-[#0F172A]">{item.title}</p>
                      <p className="truncate text-[11px] text-[#64748B]">{item.subtitle}</p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${item.badgeTone}`}
                  >
                    {item.badge}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* DocuFlow Engineering Team */}
        <section className="space-y-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gradient-to-br from-slate-800 to-slate-900 text-sm font-extrabold text-white">
              DF
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-[#0F172A]">DocuFlow Engineering Team</h2>
              <p className="truncate text-[11px] text-[#64748B]">
                Dedikasi untuk utilitas produktivitas bebas hambatan
              </p>
            </div>
          </div>

          <a
            href="mailto:bantuan@docuflow.id"
            className="flex items-center justify-between rounded-xl bg-[#F8FAFF] px-3.5 py-2.5 text-xs font-bold text-[#0F172A] transition-colors hover:bg-[#EFF4FF]"
          >
            <span className="flex items-center gap-2.5">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-[#FFE4E6] text-[#B91C1C]">
                <Mail size={14} />
              </span>
              bantuan@docuflow.id
            </span>
            <ArrowRight size={15} className="text-slate-400" />
          </a>

          <div className="grid grid-cols-2 gap-2.5">
            <Link
              href="/terms"
              className="flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#F4F7FF] text-xs font-bold text-[#0F172A] transition-colors hover:bg-[#E0E7FF]"
            >
              <Code2 size={14} className="text-slate-600" /> Ketentuan
            </Link>
            <Link
              href="/privacy"
              className="flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#F4F7FF] text-xs font-bold text-[#0F172A] transition-colors hover:bg-[#E0E7FF]"
            >
              <ShieldCheck size={14} className="text-[#2563EB]" /> Privasi
            </Link>
          </div>
        </section>

        {/* Bottom CTAs */}
        <div className="space-y-2.5">
          <Link
            href="/"
            className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#D91B24] px-6 text-sm font-bold text-white shadow-md shadow-red-600/20 transition-colors hover:bg-[#B8141C]"
          >
            <Rocket size={17} /> Mulai Olah Dokumen Sekarang
          </Link>

          <Link
            href="/privacy"
            className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-[#EFF4FF] px-6 text-xs font-bold text-[#0F172A] transition-colors hover:bg-[#E0E7FF]"
          >
            <ShieldCheck size={16} className="text-emerald-600" /> Lihat Kebijakan Privasi &amp;
            Keamanan
          </Link>
        </div>
      </div>

      {/* =====================================================================
          DESKTOP LAYOUT (lg+) — Redesigned About & Architecture Showcase
         ===================================================================== */}
      <div className="hidden space-y-10 lg:block">
        {/* Top 2-Column Hero */}
        <section className="grid grid-cols-12 items-center gap-8 pt-2">
          {/* Left Hero Copy (7/12) */}
          <div className="col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF1F2] px-3 py-1 text-[11px] font-bold text-[#E11D48]">
              <CheckCircle2 size={12} /> Versi v2.5 • Edisi Lokal &amp; Web
            </span>

            <h1 className="mt-4 text-[36px] font-extrabold leading-[1.15] tracking-tight text-[#0F172A]">
              DocuFlow: Solusi Cepat, Andal &amp; Aman untuk Segala Kebutuhan Dokumen Anda
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#64748B]">
              Misi kami adalah menyederhanakan pengelolaan dokumen digital—mulai dari kompresi PDF,
              konversi format, hingga penggabungan berkas—dengan kecepatan tinggi langsung di
              peramban Anda tanpa mengorbankan privasi maupun kualitas.
            </p>

            <div className="mt-6 flex items-center gap-3">
              <a
                href="#arsitektur-desktop"
                className="inline-flex items-center gap-2 rounded-xl bg-[#E11D48] px-5 py-3 text-xs font-bold text-white shadow-md shadow-rose-600/20 transition-colors hover:bg-[#BE123C]"
              >
                <span>Pelajari Arsitektur Kami</span>
                <ArrowDown size={14} />
              </a>
              <a
                href="#kontak-tim-desktop"
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-3 text-xs font-bold text-[#0F172A] shadow-2xs transition-colors hover:bg-slate-50"
              >
                Hubungi Tim
              </a>
            </div>
          </div>

          {/* Right Stacked Stat Cards (5/12) */}
          <div className="col-span-5 space-y-3.5">
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200/70 bg-white px-5 py-4 shadow-xs">
              <div>
                <p className="text-[26px] font-extrabold leading-none tracking-tight text-[#E11D48]">
                  4.8M+
                </p>
                <p className="mt-1.5 text-xs font-extrabold text-[#0F172A]">Dokumen Diproses</p>
                <p className="mt-0.5 text-[11px] text-[#64748B]">
                  Dipercaya oleh jutaan pengguna &amp; tim profesional
                </p>
              </div>
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#FFF1F2] text-[#E11D48]">
                <FileText size={20} />
              </span>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200/70 bg-white px-5 py-4 shadow-xs">
              <div>
                <p className="text-[26px] font-extrabold leading-none tracking-tight text-[#059669]">
                  99.9%
                </p>
                <p className="mt-1.5 text-xs font-extrabold text-[#0F172A]">Waktu Aktif</p>
                <p className="mt-0.5 text-[11px] text-[#64748B]">
                  Ketersediaan layanan global tanpa henti 24/7
                </p>
              </div>
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#DCFCE7] text-[#059669]">
                <Zap size={20} />
              </span>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200/70 bg-white px-5 py-4 shadow-xs">
              <div>
                <p className="text-[26px] font-extrabold leading-none tracking-tight text-[#1D4ED8]">
                  100%
                </p>
                <p className="mt-1.5 text-xs font-extrabold text-[#0F172A]">Gratis &amp; Bersih</p>
                <p className="mt-0.5 text-[11px] text-[#64748B]">
                  Tanpa watermark, tanpa iklan mengganggu
                </p>
              </div>
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#EEF2FF] text-[#1D4ED8]">
                <Sparkles size={20} />
              </span>
            </div>
          </div>
        </section>

        {/* Keunggulan Inti — 4-Column Feature Grid */}
        <section aria-labelledby="fitur-unggulan-heading-desktop">
          <p className="text-[10px] font-extrabold tracking-widest text-[#E11D48] uppercase">
            Keunggulan Inti
          </p>
          <h2
            id="fitur-unggulan-heading-desktop"
            className="mt-1 text-2xl font-extrabold tracking-tight text-[#0F172A]"
          >
            Fitur Utama &amp; Keunggulan
          </h2>
          <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[#64748B]">
            Dirancang untuk efisiensi maksimal dengan standar keamanan modern di setiap langkah
            pemrosesan berkas.
          </p>

          <div className="mt-5 grid grid-cols-4 gap-4">
            {DESKTOP_FEATURES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-xs"
                >
                  <span
                    className={`grid h-10 w-10 place-items-center rounded-xl ${item.iconBg}`}
                  >
                    <Icon size={19} />
                  </span>
                  <h3 className="mt-4 text-sm font-extrabold text-[#0F172A]">{item.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Fondasi Teknis — Arsitektur & Teknologi Canggih */}
        <section
          id="arsitektur-desktop"
          className="scroll-mt-24 rounded-3xl border border-[#DCE7FF] bg-[#F4F7FF] p-8"
        >
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-[10px] font-extrabold tracking-widest text-[#1D4ED8] uppercase">
                Fondasi Teknis
              </p>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#0F172A]">
                Arsitektur &amp; Teknologi Canggih
              </h2>
              <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-[#64748B]">
                Dibangun di atas infrastruktur modern untuk menjamin performa native dan keamanan
                tingkat enterprise.
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#DCFCE7] px-3.5 py-1.5 text-xs font-bold text-[#059669]">
              <ShieldCheck size={14} /> Zero-Latency Core
            </span>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-5">
            {DESKTOP_ARCHITECTURE.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-slate-200/60 bg-white p-5 shadow-2xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`grid h-10 w-10 place-items-center rounded-xl ${item.iconBg}`}
                    >
                      <Icon size={19} />
                    </span>
                    <span className="rounded-md bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-slate-600 uppercase">
                      {item.badge}
                    </span>
                  </div>
                  <h3 className="mt-4 text-[15px] font-extrabold text-[#0F172A]">{item.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Bottom Team & CTA Card */}
        <section
          id="kontak-tim-desktop"
          className="scroll-mt-24 flex items-center justify-between gap-8 rounded-3xl border border-slate-200/70 bg-white p-8 shadow-xs"
        >
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F7FF] px-3 py-1 text-[11px] font-bold text-[#1D4ED8]">
              <Code2 size={12} /> DocuFlow Engineering Team
            </span>
            <h2 className="mt-3 text-xl font-extrabold tracking-tight text-[#0F172A]">
              Butuh Bantuan atau Integrasi Khusus?
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
              Tim teknis kami siap membantu kebutuhan integrasi, pertanyaan keamanan, maupun
              masukan fitur baru. Hubungi kami langsung atau pelajari kebijakan privasi kami.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-5 text-xs font-bold">
              <a
                href="mailto:bantuan@docuflow.id"
                className="inline-flex items-center gap-1.5 text-[#0F172A] transition-colors hover:text-[#E11D48]"
              >
                <Mail size={14} className="text-[#E11D48]" />
                <span>bantuan@docuflow.id</span>
              </a>
              <Link
                href="/privacy"
                className="inline-flex items-center gap-1.5 text-[#1D4ED8] transition-colors hover:text-[#1E40AF]"
              >
                <ShieldCheck size={14} />
                <span>Privasi &amp; Keamanan</span>
              </Link>
              <Link
                href="/terms"
                className="inline-flex items-center gap-1.5 text-slate-600 transition-colors hover:text-[#0F172A]"
              >
                <FileText size={14} />
                <span>Ketentuan Layanan</span>
              </Link>
            </div>
          </div>

          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#E11D48] px-6 py-3.5 text-xs font-bold text-white shadow-md shadow-rose-600/20 transition-colors hover:bg-[#BE123C]"
          >
            <span>Mulai Olah Dokumen Sekarang</span>
            <ArrowRight size={15} />
          </Link>
        </section>
      </div>
    </main>
  );
}
