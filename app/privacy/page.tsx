"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  Cpu,
  EyeOff,
  Laptop,
  Lock,
  Mail,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Zap,
} from "lucide-react";

const PILLARS = [
  {
    title: "Pemrosesan Lokal (Client-Side)",
    description:
      "Seluruh penggabungan, ekstraksi, rotasi, dan kompresi PDF maupun gambar berjalan langsung di browser Anda tanpa mengirim data ke server.",
    note: "Nol konsumsi bandwidth server",
    noteColor: "text-[#B91C1C]",
    icon: Laptop,
    iconBg: "bg-[#FFE4E6] text-[#B91C1C]",
  },
  {
    title: "Zero Data Retention / Tanpa Intip Berkas",
    description:
      "Kami tidak pernah membuka, membaca, menganalisis, atau menyimpan isi dokumen Anda untuk pelatihan model AI atau pihak ketiga mana pun.",
    note: "Akses eksternal mustahil secara teknis",
    noteColor: "text-[#2563EB]",
    icon: EyeOff,
    iconBg: "bg-[#E0E7FF] text-[#2563EB]",
  },
  {
    title: "Tanpa Cookie Pelacak & Iklan",
    description:
      "Kami tidak menggunakan cookie pelacak pihak ketiga atau alat analitik yang mengidentifikasi profil pengguna secara individu.",
    note: "Bebas pelacak & analitik invasif",
    noteColor: "text-[#059669]",
    icon: ShieldCheck,
    iconBg: "bg-[#DCFCE7] text-[#059669]",
  },
  {
    title: "Kontrol Penuh di Memori Perangkat",
    description:
      "Dokumen hanya berada di RAM browser selama sesi aktif. Saat tab ditutup atau halaman dimuat ulang, seluruh data sementara langsung dilepaskan.",
    note: "Pembersihan memori otomatis",
    noteColor: "text-slate-600",
    icon: Lock,
    iconBg: "bg-[#EFF4FF] text-slate-700",
  },
];

const DESKTOP_PILLARS = [
  {
    title: "Penghapusan Otomatis 2 Jam",
    description:
      "Seluruh berkas sementara yang diproses akan dibersihkan secara permanen dari memori sesi tanpa cadangan eksternal.",
    icon: Trash2,
    iconBg: "bg-[#FFF1F2] text-[#E11D48]",
  },
  {
    title: "Enkripsi End-to-End TLS 256-bit",
    description:
      "Setiap koneksi antara perangkat Anda dan aplikasi kami diamankan menggunakan protokol TLS 1.3 berstandar perbankan.",
    icon: Lock,
    iconBg: "bg-[#EEF2FF] text-[#1D4ED8]",
  },
  {
    title: "Zero Data Retention / Tanpa Intip Berkas",
    description:
      "Kami tidak pernah membaca, menganalisis, melatih model AI, atau menyimpan isi dokumen Anda. Sistem beroperasi sepenuhnya otomatis.",
    icon: EyeOff,
    iconBg: "bg-[#ECFDF5] text-[#059669]",
  },
  {
    title: "Pemrosesan Lokal (Client-Side)",
    description:
      "Seluruh alat kompresi, penggabungan, ekstraksi, dan konversi berjalan langsung di peramban Anda sehingga berkas tidak pernah meninggalkan perangkat.",
    icon: Cpu,
    iconBg: "bg-[#F1F5F9] text-[#0F172A]",
  },
];

const POLICY_ITEMS = [
  {
    title: "Data Apa Saja yang Kami Kumpulkan?",
    desktopTitle: "Pengumpulan & Penggunaan Data Minimal",
    content:
      "DocuFlow tidak mewajibkan pembuatan akun dan tidak menyimpan isi dokumen Anda. Seluruh pemrosesan berkas dilakukan langsung di perangkat Anda, dan kami tidak menjual data pengguna kepada pihak ketiga mana pun.",
  },
  {
    title: "Bagaimana Cara Kerja Pemrosesan PDF & Gambar?",
    desktopTitle: "Keamanan Pemrosesan WebAssembly (Wasm) & Enkripsi",
    content:
      "Browser Anda menjalankan pustaka client-side (pdf-lib, PDF.js, dan Canvas API) secara lokal di sandbox peramban untuk menggabungkan, mengompres, mengekstrak, dan mengonversi halaman tanpa unggahan ke server.",
  },
  {
    title: "Hak Pengguna & Penghapusan Data Sesi",
    desktopTitle: "Kepatuhan GDPR, ISO 27001 & Hak Subjek Data",
    content:
      "Karena tidak ada dokumen yang disimpan di server, Anda memegang kendali penuh sejak awal hingga akhir. Menutup tab atau menekan tombol Reset langsung melepaskan seluruh berkas dari memori sesi.",
  },
  {
    title: "Penggunaan Cookie & Pelacak Pihak Ketiga",
    desktopTitle: "Audit Keamanan Independen & Pelaporan Kerentanan",
    content:
      "Kami tidak memasang cookie pelacakan iklan maupun skrip analitik invasif pihak ketiga. Jika Anda menemukan celah keamanan, silakan laporkan langsung melalui kontak resmi DPO kami.",
  },
];

export default function PrivacyPage() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText("dpo@docuflow.id");
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-6 pb-16 sm:px-6 sm:py-8 lg:max-w-6xl">
      {/* =====================================================================
          MOBILE / TABLET LAYOUT (< lg) — unchanged
         ===================================================================== */}
      <div className="space-y-5 lg:hidden">
        {/* Hero Card */}
        <section className="rounded-3xl border border-slate-100 bg-gradient-to-b from-white to-[#ECFDF5]/60 p-5 shadow-xs sm:p-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#86EFAC]/50 px-3 py-1 text-[10px] font-extrabold text-[#065F46]">
            <CheckCircle2 size={12} /> 100% Client-Side &amp; Privasi Terjamin
          </span>

          <h1 className="mt-3 text-[24px] font-extrabold leading-tight tracking-tight text-[#0F172A] sm:text-[27px]">
            Privasi &amp; Keamanan Dokumen Anda adalah Prioritas Utama Kami
          </h1>

          <p className="mt-2.5 flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
            <Clock size={12} /> Terakhir diperbarui: 27 November 2026
          </p>

          <div className="mt-4 flex items-center justify-between rounded-2xl border border-emerald-100 bg-white px-3.5 py-2.5 shadow-2xs">
            <span className="flex items-center gap-2 text-xs font-bold text-[#0F172A]">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Protokol Keamanan Aktif
            </span>
            <span className="rounded-full bg-[#86EFAC]/50 px-2.5 py-0.5 text-[10px] font-extrabold text-[#065F46]">
              Zero-Upload
            </span>
          </div>
        </section>

        {/* 4 Pilar Utama Jaminan Keamanan */}
        <section aria-labelledby="pilar-keamanan-heading-mobile" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2
              id="pilar-keamanan-heading-mobile"
              className="text-[15px] font-extrabold tracking-tight text-[#0F172A]"
            >
              4 Pilar Utama Jaminan Keamanan
            </h2>
            <span className="text-[10px] font-extrabold tracking-wider text-[#B91C1C] uppercase">
              100% Transparan
            </span>
          </div>

          <div className="space-y-2.5">
            {PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="flex items-start gap-3.5 rounded-2xl border border-slate-100 bg-white p-4 shadow-xs"
                >
                  <span
                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${pillar.iconBg}`}
                  >
                    <Icon size={18} />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-extrabold text-[#0F172A]">{pillar.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                      {pillar.description}
                    </p>
                    <p
                      className={`mt-2 inline-flex items-center gap-1 text-[10px] font-bold ${pillar.noteColor}`}
                    >
                      <Zap size={10} /> {pillar.note}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Rincian Kebijakan & Tata Kelola */}
        <section aria-labelledby="rincian-kebijakan-heading-mobile" className="space-y-3">
          <div>
            <h2
              id="rincian-kebijakan-heading-mobile"
              className="text-[15px] font-extrabold tracking-tight text-[#0F172A]"
            >
              Rincian Kebijakan &amp; Tata Kelola
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Ketuk topik di bawah untuk melihat rincian operasional kami.
            </p>
          </div>

          <div className="space-y-2">
            {POLICY_ITEMS.map((item, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div
                  key={item.title}
                  className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-xs"
                >
                  <button
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-3 p-3.5 text-left"
                  >
                    <div className="flex items-center gap-3">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#F1F5FF] text-xs font-extrabold text-slate-700">
                        {idx + 1}
                      </span>
                      <span className="text-xs font-bold text-[#0F172A] sm:text-[13px]">
                        {item.title}
                      </span>
                    </div>
                    <ChevronDown
                      size={16}
                      className={`shrink-0 text-slate-400 transition-transform ${
                        isOpen ? "rotate-180 text-[#B91C1C]" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-slate-100 bg-[#F8FAFF] px-4 py-3 pl-14 text-xs leading-relaxed text-[#64748B]">
                      {item.content}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Siklus Hidup Berkas di DocuFlow */}
        <section className="rounded-3xl bg-[#EFF4FF] p-4 sm:p-5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-[#DCFCE7] text-[#059669]">
              <Clock size={16} />
            </span>
            <div>
              <h2 className="text-sm font-extrabold text-[#0F172A]">
                Siklus Hidup Berkas di DocuFlow
              </h2>
              <p className="text-[11px] text-[#64748B]">Linimasa perlindungan dokumen Anda</p>
            </div>
          </div>

          <div className="mt-3.5 space-y-3.5 rounded-2xl bg-white p-4 shadow-2xs">
            <div className="flex items-start gap-3">
              <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500" />
              <div>
                <p className="text-xs font-extrabold text-[#0F172A]">
                  Langkah 1: Pilih Berkas Lokal
                </p>
                <p className="mt-0.5 text-[11px] text-[#64748B]">
                  Dokumen dibaca langsung dari perangkat Anda ke memori browser tanpa unggahan.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[#B91C1C]" />
              <div>
                <p className="text-xs font-extrabold text-[#0F172A]">
                  Langkah 2: Pemrosesan Aman
                </p>
                <p className="mt-0.5 text-[11px] text-[#64748B]">
                  Berkas digabung, dikompres, atau diekstrak secara lokal di sandbox browser Anda.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-slate-500" />
              <div>
                <p className="text-xs font-extrabold text-[#0F172A]">
                  Langkah 3: Unduh &amp; Bersihkan Memori
                </p>
                <p className="mt-0.5 text-[11px] text-[#64748B]">
                  Hasil diunduh ke perangkat Anda dan seluruh data sementara dilepaskan otomatis.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Petugas Perlindungan Data (DPO) */}
        <section className="space-y-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-xs">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#FFE4E6] text-[#B91C1C]">
              <ShieldAlert size={19} />
            </span>
            <div>
              <p className="text-[10px] font-extrabold tracking-wider text-[#B91C1C] uppercase">
                Perlindungan Data Resmi
              </p>
              <h2 className="text-sm font-extrabold text-[#0F172A]">
                Petugas Perlindungan Data (DPO)
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                Punya pertanyaan spesifik tentang kepatuhan privasi atau keamanan DocuFlow?
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-xl bg-[#F8FAFF] px-3.5 py-2.5">
            <span className="flex items-center gap-2 text-xs font-bold text-[#0F172A]">
              <Mail size={14} className="text-slate-500" />
              dpo@docuflow.id
            </span>
            <button
              type="button"
              onClick={handleCopyEmail}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
            >
              {copied ? (
                <>
                  <Check size={12} className="text-emerald-600" /> Tersalin
                </>
              ) : (
                <>
                  <Copy size={12} /> Salin
                </>
              )}
            </button>
          </div>

          <div className="space-y-2">
            <a
              href="mailto:dpo@docuflow.id"
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#D91B24] px-4 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#B8141C]"
            >
              <ShieldCheck size={15} /> Hubungi Tim Keamanan
            </a>
            <Link
              href="/"
              className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-[#EFF4FF] px-4 text-xs font-bold text-[#0F172A] transition-colors hover:bg-[#E0E7FF]"
            >
              <ArrowLeft size={14} /> Kembali ke Beranda
            </Link>
          </div>
        </section>

        {/* Bottom Verified Shield */}
        <div className="pt-1 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-3 py-1 text-[10px] font-extrabold tracking-wider text-[#065F46] uppercase">
            <Sparkles size={11} /> DocuFlow Security Shield Verified
          </span>
          <p className="mt-1.5 text-[10px] text-slate-400">
            Pemrosesan 100% lokal di browser Anda tanpa unggahan ke server mana pun.
          </p>
        </div>
      </div>

      {/* =====================================================================
          DESKTOP LAYOUT (lg+) — Redesigned Privacy & Security Center
         ===================================================================== */}
      <div className="hidden space-y-8 lg:block">
        {/* Hero Card */}
        <section className="relative overflow-hidden rounded-3xl border border-slate-200/70 bg-white p-9 shadow-xs">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-[#FFE4E6]/50 blur-3xl"
          />
          <div className="relative">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF2FF] px-3 py-1 text-[11px] font-bold text-[#1D4ED8]">
                <ShieldCheck size={13} /> ISO 27001 &amp; GDPR Compliant
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-3 py-1 text-[11px] font-bold text-[#059669]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#059669]" />
                Protokol Keamanan Aktif: 256-bit TLS
              </span>
            </div>

            <h1 className="mt-4 max-w-3xl text-[34px] font-extrabold leading-tight tracking-tight text-[#0F172A]">
              Privasi &amp; Keamanan Dokumen Anda adalah Prioritas Utama Kami
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#64748B]">
              Setiap dokumen yang Anda proses di DocuFlow dilindungi oleh arsitektur
              zero-knowledge, pemrosesan lokal berbasis WebAssembly, dan penghapusan otomatis tanpa
              jejak.
            </p>

            <p className="mt-5 inline-flex items-center gap-2 text-xs text-[#64748B]">
              <Calendar size={14} className="text-[#E11D48]" />
              <span>
                Pembaruan Terakhir:{" "}
                <strong className="font-bold text-[#0F172A]">27 November 2026</strong>
              </span>
            </p>
          </div>
        </section>

        {/* 4 Pilar Utama Jaminan Keamanan — 2x2 Grid */}
        <section aria-labelledby="pilar-keamanan-heading-desktop">
          <div>
            <h2
              id="pilar-keamanan-heading-desktop"
              className="text-xl font-extrabold tracking-tight text-[#0F172A]"
            >
              4 Pilar Utama Jaminan Keamanan
            </h2>
            <p className="mt-1 text-xs text-[#64748B]">
              Standar perlindungan teknis yang diterapkan pada setiap berkas Anda.
            </p>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4">
            {DESKTOP_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="flex items-start gap-4 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-xs"
                >
                  <span
                    className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${pillar.iconBg}`}
                  >
                    <Icon size={20} />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-[15px] font-extrabold text-[#0F172A]">{pillar.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
                      {pillar.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Bottom 2-Column Layout: Policy Accordion (7/12) + Lifecycle & DPO (5/12) */}
        <div className="grid grid-cols-12 items-start gap-6">
          {/* Left Column (7/12): Rincian Kebijakan & Tata Kelola */}
          <section aria-labelledby="rincian-kebijakan-heading-desktop" className="col-span-7">
            <div>
              <h2
                id="rincian-kebijakan-heading-desktop"
                className="text-xl font-extrabold tracking-tight text-[#0F172A]"
              >
                Rincian Kebijakan &amp; Tata Kelola
              </h2>
              <p className="mt-1 text-xs text-[#64748B]">
                Pelajari bagaimana kami mengelola, melindungi, dan menghormati hak privasi Anda.
              </p>
            </div>

            <div className="mt-4 space-y-3">
              {POLICY_ITEMS.map((item, idx) => {
                const isOpen = openIndex === idx;
                return (
                  <div
                    key={item.desktopTitle}
                    className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-xs transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenIndex(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                    >
                      <div className="flex items-center gap-3.5">
                        <span
                          className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg text-[11px] font-extrabold ${
                            isOpen
                              ? "bg-[#FFF1F2] text-[#E11D48]"
                              : "bg-[#F1F5F9] text-slate-600"
                          }`}
                        >
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <span className="text-sm font-extrabold text-[#0F172A]">
                          {item.desktopTitle}
                        </span>
                      </div>
                      <ChevronDown
                        size={17}
                        className={`shrink-0 text-slate-400 transition-transform ${
                          isOpen ? "rotate-180 text-[#E11D48]" : ""
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-slate-100 px-5 py-4 text-xs leading-relaxed text-[#64748B]">
                        {item.content}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Right Column (5/12 — Sticky): Lifecycle Timeline + DPO Contact */}
          <aside className="col-span-5 space-y-5 lg:sticky lg:top-24">
            {/* Siklus Hidup Berkas */}
            <section className="rounded-2xl border border-slate-200/70 bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-[#0F172A]">
                  Siklus Hidup Berkas di DocuFlow
                </h2>
                <Activity size={17} className="shrink-0 text-[#E11D48]" />
              </div>

              <div className="relative mt-5 space-y-5 pl-6 before:absolute before:top-2 before:bottom-2 before:left-[7px] before:w-[2px] before:bg-slate-100">
                <div className="relative">
                  <span className="absolute top-1 -left-6 grid h-4 w-4 place-items-center rounded-full bg-[#E11D48] ring-4 ring-[#FFF1F2]">
                    <span className="h-1.5 w-1.5 rounded-full bg-white" />
                  </span>
                  <p className="text-[10px] font-extrabold tracking-wider text-[#E11D48] uppercase">
                    00 Menit Unggah
                  </p>
                  <p className="mt-0.5 text-sm font-extrabold text-[#0F172A]">
                    Koneksi Terenkripsi
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                    Berkas dimuat langsung ke memori lokal peramban Anda melalui jalur aman tanpa
                    pengiriman ke server pihak ketiga.
                  </p>
                </div>

                <div className="relative">
                  <span className="absolute top-1 -left-6 grid h-4 w-4 place-items-center rounded-full bg-[#1D4ED8] ring-4 ring-[#EEF2FF]">
                    <span className="h-1.5 w-1.5 rounded-full bg-white" />
                  </span>
                  <p className="text-[10px] font-extrabold tracking-wider text-[#1D4ED8] uppercase">
                    01 Menit Pemrosesan
                  </p>
                  <p className="mt-0.5 text-sm font-extrabold text-[#0F172A]">
                    Eksekusi Terisolasi
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                    Konversi, penggabungan, ekstraksi, atau kompresi selesai dalam hitungan detik di
                    sandbox browser tanpa akses eksternal.
                  </p>
                </div>

                <div className="relative">
                  <span className="absolute top-1 -left-6 grid h-4 w-4 place-items-center rounded-full bg-[#059669] ring-4 ring-[#DCFCE7]">
                    <Check size={9} strokeWidth={3.5} className="text-white" />
                  </span>
                  <p className="text-[10px] font-extrabold tracking-wider text-[#059669] uppercase">
                    Pembersihan Otomatis
                  </p>
                  <p className="mt-0.5 text-sm font-extrabold text-[#0F172A]">
                    Pembersihan Permanen
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                    Setelah unduhan selesai atau tab ditutup, seluruh fragmen berkas dan Object URL
                    langsung dilepaskan dari memori perangkat.
                  </p>
                </div>
              </div>
            </section>

            {/* Kontak Resmi DPO */}
            <section className="space-y-4 rounded-2xl border border-[#DCE7FF] bg-[#F4F7FF] p-5">
              <div className="flex items-start gap-3.5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-[#E11D48] shadow-2xs">
                  <ShieldAlert size={19} />
                </span>
                <div>
                  <p className="text-[10px] font-extrabold tracking-wider text-[#64748B] uppercase">
                    Kontak Resmi DPO
                  </p>
                  <h3 className="text-sm font-extrabold text-[#0F172A]">
                    Data Protection Officer
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                    Punya pertanyaan terkait kepatuhan, permintaan penghapusan data, atau laporan
                    keamanan?
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void handleCopyEmail()}
                className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200/70 bg-white px-3.5 py-2.5 text-left transition-colors hover:bg-slate-50"
              >
                <span className="flex items-center gap-2 text-xs font-bold text-[#0F172A]">
                  <Mail size={14} className="text-[#E11D48]" />
                  dpo@docuflow.id
                </span>
                <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[10px] font-bold text-[#059669]">
                  {copied ? "Tersalin ✓" : "Resmi"}
                </span>
              </button>

              <a
                href="mailto:dpo@docuflow.id"
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#E11D48] px-4 text-xs font-bold text-white shadow-md shadow-rose-600/20 transition-colors hover:bg-[#BE123C]"
              >
                <ShieldCheck size={15} /> Hubungi Tim Keamanan
              </a>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
