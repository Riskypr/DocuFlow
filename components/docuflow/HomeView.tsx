"use client";

import { useState } from "react";
import { useDropzone } from "react-dropzone";
import {
  ArrowRight,
  CheckCircle2,
  Cloud,
  Combine,
  Download,
  FileImage,
  FileText,
  History,
  ImagePlus,
  MoreVertical,
  Plus,
  RotateCw,
  Scissors,
  Search,
  Share2,
  ShieldCheck,
  Shrink,
  Sparkles,
  UploadCloud,
  X,
  Zap,
} from "lucide-react";
import { formatFileSize } from "@/lib/pdf-utils";
import type { HistoryItem, ViewMode } from "./types";

interface HomeViewProps {
  history: HistoryItem[];
  totalSavedBytes: number;
  onNavigate: (view: ViewMode) => void;
  onQuickFiles: (files: File[]) => void;
}

const TOOL_CARDS = [
  {
    id: "merge" as const,
    targetView: "merge" as ViewMode,
    title: "Gabung PDF",
    description: "Satukan beberapa file PDF jadi satu urutan rapi",
    desktopDescription: "Satukan beberapa dokumen PDF menjadi satu berkas rapi sesuai urutan.",
    cta: "Mulai Gabung",
    ctaColor: "text-[#B91C1C]",
    badge: "Populer",
    badgeTone: "border border-red-100 bg-[#FFF1F2] text-[#B91C1C]",
    iconBg: "bg-[#FFE4E6] text-[#B91C1C]",
    desktopIconBg: "bg-[#FFE4E6] text-[#D91B24]",
    icon: Combine,
    keywords: "gabung merge satukan pdf",
    desktopPrimary: true,
  },
  {
    id: "image-to-pdf" as const,
    targetView: "image-to-pdf" as ViewMode,
    title: "Gambar ke PDF",
    description: "Ubah foto JPG, PNG, WEBP jadi dokumen PDF rapi",
    desktopDescription: "Ubah foto JPG, PNG, atau WEBP menjadi dokumen PDF siap cetak.",
    cta: "Konversi PDF",
    ctaColor: "text-[#B91C1C]",
    badge: "Baru",
    badgeTone: "border border-red-100 bg-[#FFF1F2] text-[#B91C1C]",
    iconBg: "bg-[#FFE4E6] text-[#B91C1C]",
    desktopIconBg: "bg-[#FFF1F2] text-[#D91B24]",
    icon: ImagePlus,
    keywords: "gambar foto jpg jpeg png webp convert ubah pdf",
    desktopPrimary: false,
  },
  {
    id: "compress" as const,
    targetView: "compress" as ViewMode,
    title: "Kompres Berkas",
    description: "Perkecil ukuran PDF, JPG, PNG tanpa pecah",
    desktopDescription: "Perkecil ukuran file PDF & gambar tanpa mengorbankan ketajaman teks.",
    cta: "Optimasi",
    ctaColor: "text-slate-900",
    badge: "Hemat 85%",
    badgeTone: "bg-[#ECFDF5] text-[#059669]",
    iconBg: "bg-[#E2E8F0]/80 text-slate-800",
    desktopIconBg: "bg-[#DCFCE7] text-[#059669]",
    icon: Shrink,
    keywords: "kompres compress perkecil pdf jpg png webp gambar foto",
    desktopPrimary: true,
  },
  {
    id: "extract" as const,
    targetView: "extract-rotate" as ViewMode,
    title: "Ekstrak Halaman",
    mobileTitle: "Ekstrak & Putar",
    description: "Ambil, pisahkan, atau putar orientasi halaman",
    desktopDescription: "Ambil halaman tertentu dari dokumen PDF besar menjadi file terpisah.",
    cta: "Pilih Halaman",
    ctaColor: "text-slate-900",
    badge: null,
    badgeTone: "",
    iconBg: "bg-[#E0E7FF]/80 text-slate-800",
    desktopIconBg: "bg-[#E0E7FF] text-[#2563EB]",
    icon: Scissors,
    keywords: "ekstrak extract pisahkan putar rotate orientasi halaman pdf",
    desktopPrimary: true,
    mobileVisible: true,
  },
  {
    id: "rotate" as const,
    targetView: "extract-rotate" as ViewMode,
    title: "Putar Halaman",
    description: "Ubah orientasi 90° portrait atau landscape",
    desktopDescription: "Perbaiki orientasi halaman PDF yang miring atau terbalik dengan satu klik.",
    cta: "Atur Arah",
    ctaColor: "text-slate-900",
    badge: null,
    badgeTone: "",
    iconBg: "bg-[#F1ECE6] text-[#57534E]",
    desktopIconBg: "bg-[#EFF4FF] text-[#334155]",
    icon: RotateCw,
    keywords: "putar rotate orientasi halaman pdf",
    desktopPrimary: true,
    mobileVisible: false,
  },
];

export default function HomeView({
  history,
  totalSavedBytes,
  onNavigate,
  onQuickFiles,
}: HomeViewProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop: (accepted) => {
      if (accepted.length > 0) onQuickFiles(accepted);
    },
    accept: {
      "application/pdf": [".pdf"],
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png": [".png"],
      "image/webp": [".webp"],
    },
    maxFiles: 20,
    noClick: true,
  });

  const trimmedQuery = searchQuery.trim().toLowerCase();

  const filteredCards = TOOL_CARDS.filter((card) => {
    if (!trimmedQuery) return true;
    return `${card.title} ${card.description} ${card.desktopDescription} ${card.keywords}`
      .toLowerCase()
      .includes(trimmedQuery);
  });

  const mobileCards = filteredCards.filter((card) => card.id !== "rotate");

  const desktopCards = trimmedQuery
    ? filteredCards
    : TOOL_CARDS.filter((card) => card.desktopPrimary);

  return (
    <div>
      {/* Single shared hidden file input for both mobile and desktop quick dropzones */}
      <input {...getInputProps()} />

      {/* =====================================================================
          MOBILE / TABLET LAYOUT (< lg) — unchanged
         ===================================================================== */}
      <div className="space-y-5 lg:hidden">
        {/* Greeting Header */}
        <section className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-[26px] font-extrabold tracking-tight text-[#0F172A] leading-tight">
              Selamat Datang! <span aria-hidden="true">👋</span>
            </h1>
            <p className="mt-1 max-w-xs text-[13px] leading-relaxed text-[#64748B] sm:max-w-md">
              Pilih alat cepat untuk memproses dokumen atau foto Anda hari ini
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("compress")}
            title="Kompres Cepat"
            className="relative grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#E8EEFF] text-[#B91C1C] transition-transform hover:scale-105"
          >
            <Zap size={20} className="fill-[#B91C1C]" />
            <span className="absolute top-0.5 right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#F8FAFC] bg-emerald-500" />
          </button>
        </section>

        {/* Quick Stats Pills */}
        <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
          <div className="inline-flex shrink-0 items-center gap-2 rounded-full border border-slate-100 bg-white px-3 py-1.5 text-[11px] shadow-xs">
            <span className="grid h-5 w-5 place-items-center rounded-full bg-[#FFE4E6] text-[#B91C1C]">
              <CheckCircle2 size={12} />
            </span>
            <strong className="font-bold text-slate-800">
              {history.length} Dokumen Diproses
            </strong>
            <span className="rounded-full bg-[#EEF2FF] px-2 py-0.5 text-[10px] font-semibold text-slate-600">
              Sesi Ini
            </span>
          </div>

          <div className="inline-flex shrink-0 items-center gap-2 rounded-full border border-slate-100 bg-white px-3 py-1.5 text-[11px] shadow-xs">
            <span className="grid h-5 w-5 place-items-center rounded-full bg-[#E0E7FF] text-slate-700">
              <Cloud size={12} />
            </span>
            <strong className="font-bold text-slate-800">
              {totalSavedBytes > 0 ? formatFileSize(totalSavedBytes) : "0 MB"}
            </strong>
            <span className="text-[10px] font-bold text-emerald-600">Dihemat</span>
          </div>
        </div>

        {/* Search Bar */}
        <label className="flex h-12 items-center gap-3 rounded-2xl border border-slate-100 bg-white px-4 shadow-xs transition-all focus-within:border-[#B91C1C]/40 focus-within:ring-3 focus-within:ring-red-500/10">
          <Search size={18} className="shrink-0 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari alat PDF atau format file..."
            aria-label="Cari alat PDF atau format file"
            className="w-full min-w-0 border-0 bg-transparent text-[13px] text-slate-800 placeholder:text-slate-400 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Hapus pencarian"
              className="grid h-7 w-7 place-items-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X size={15} />
            </button>
          )}
        </label>

        {/* Alat Utama 2x2 Grid */}
        <section aria-labelledby="alat-utama-heading-mobile">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Sparkles size={15} className="text-[#B91C1C]" />
              <h2
                id="alat-utama-heading-mobile"
                className="text-[15px] font-extrabold tracking-tight text-[#0F172A]"
              >
                Alat Utama
              </h2>
            </div>
            <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              4 Pilihan Cepat
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {mobileCards.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => onNavigate(card.targetView)}
                  className="group relative flex min-h-[168px] flex-col rounded-2xl border border-slate-100 bg-white p-3.5 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:border-red-100 hover:shadow-md sm:p-4"
                >
                  <div className="flex items-start justify-between gap-1.5">
                    <span className={`grid h-10 w-10 place-items-center rounded-full ${card.iconBg}`}>
                      <Icon size={19} />
                    </span>
                    {card.badge && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[9px] font-bold sm:px-2.5 sm:text-[10px] ${card.badgeTone}`}
                      >
                        {card.badge}
                      </span>
                    )}
                  </div>

                  <div className="mt-3">
                    <h3 className="text-[14px] font-bold tracking-tight text-[#0F172A]">
                      {"mobileTitle" in card && card.mobileTitle ? card.mobileTitle : card.title}
                    </h3>
                    <p className="mt-1 text-[11px] leading-snug text-[#64748B]">
                      {card.description}
                    </p>
                  </div>

                  <div
                    className={`mt-auto flex items-center justify-between pt-3 text-[11px] font-bold ${card.ctaColor}`}
                  >
                    <span>{card.cta}</span>
                    <ArrowRight
                      size={14}
                      className="transition-transform group-hover:translate-x-1"
                    />
                  </div>
                </button>
              );
            })}
            {mobileCards.length === 0 && (
              <div className="col-span-2 rounded-2xl border border-dashed border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
                Tidak ada alat yang cocok dengan “{searchQuery}”.
              </div>
            )}
          </div>
        </section>

        {/* Dukungan Format Lengkap */}
        <section className="rounded-2xl bg-[#EFF4FF] p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 size={15} className="text-slate-700" />
              <h2 className="text-xs font-extrabold text-[#0F172A]">Dukungan Format Lengkap</h2>
            </div>
            <span className="text-[10px] font-bold text-[#059669]">100% Native</span>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            <span className="rounded-xl bg-white px-3 py-1.5 text-[11px] font-extrabold text-[#B91C1C] shadow-2xs">
              PDF
            </span>
            {["JPG / JPEG", "PNG", "WEBP"].map((fmt) => (
              <span
                key={fmt}
                className="rounded-xl bg-white px-3 py-1.5 text-[11px] font-bold text-slate-700 shadow-2xs"
              >
                {fmt}
              </span>
            ))}
          </div>
        </section>

        {/* Seret & Proses Cepat */}
        <div
          {...getRootProps()}
          className={`flex items-center justify-between gap-3 rounded-2xl border bg-white p-3.5 shadow-xs transition-colors ${
            isDragActive
              ? "border-[#B91C1C] bg-red-50/50"
              : "border-slate-100 hover:border-slate-200"
          }`}
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#FFE4E6] text-[#B91C1C]">
              <UploadCloud size={19} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-bold text-[#0F172A]">
                {isDragActive ? "Lepaskan file di sini" : "Seret & Proses Cepat"}
              </p>
              <p className="truncate text-[11px] text-[#64748B]">
                Ketuk untuk pilih dokumen lokal Anda
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={open}
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#A8141E] px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#8E1019]"
          >
            Pilih <Plus size={14} />
          </button>
        </div>

        {/* Riwayat Terakhir */}
        <section aria-labelledby="riwayat-heading-mobile" className="space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <History size={15} className="text-slate-700" />
              <h2 id="riwayat-heading-mobile" className="text-sm font-extrabold text-[#0F172A]">
                Riwayat Terakhir
              </h2>
            </div>
            <span className="text-[11px] font-bold text-[#B91C1C]">
              {history.length > 0 ? `${history.length} Berkas` : "Sesi Ini"}
            </span>
          </div>

          {history.length === 0 ? (
            <div className="rounded-2xl border border-slate-100 bg-white px-4 py-5 text-center text-xs text-slate-500 shadow-xs">
              Belum ada file diproses. Pilih alat di atas untuk memulai.
            </div>
          ) : (
            <div className="space-y-2">
              {history.slice(0, 4).map((item, idx) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white px-3.5 py-2.5 shadow-xs"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                        idx === 0
                          ? "bg-[#FFE4E6] text-[#B91C1C]"
                          : "bg-[#EFF4FF] text-slate-700"
                      }`}
                    >
                      <FileText size={18} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-900">{item.name}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {item.sizeLabel} •{" "}
                        <span
                          className={`font-bold ${
                            item.actionLabel === "Diekstrak"
                              ? "text-[#B91C1C]"
                              : "text-emerald-600"
                          }`}
                        >
                          {item.actionLabel}
                        </span>{" "}
                        • {item.timestampLabel}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5 text-slate-500">
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-[#EFF4FF]">
                      <Download size={14} />
                    </span>
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-[#EFF4FF]">
                      {idx === 0 ? <Share2 size={14} /> : <MoreVertical size={14} />}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Privasi Dijamin Aman */}
        <section className="flex items-start gap-3 rounded-2xl bg-[#EFF4FF] p-4">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#DCFCE7] text-[#059669]">
            <ShieldCheck size={19} />
          </span>
          <div>
            <h3 className="text-[13px] font-extrabold text-[#0F172A]">Privasi Dijamin Aman</h3>
            <p className="mt-0.5 text-[11px] leading-relaxed text-[#64748B]">
              Semua file diproses langsung di browser Anda secara lokal tanpa pernah diunggah ke
              server mana pun.
            </p>
          </div>
        </section>
      </div>

      {/* =====================================================================
          DESKTOP LAYOUT (lg+) — Redesigned Workspace Dashboard
         ===================================================================== */}
      <div className="hidden space-y-6 lg:block">
        {/* Hero Card */}
        <section className="rounded-3xl border border-slate-200/70 bg-white p-7 shadow-xs">
          <div className="flex items-start justify-between gap-8">
            {/* Left Greeting */}
            <div className="max-w-lg">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-3 py-1 text-[11px] font-bold text-[#2563EB]">
                <Zap size={12} className="fill-[#2563EB]" /> Pemrosesan Lokal Cepat
              </span>
              <h1 className="mt-3 text-[32px] font-extrabold tracking-tight text-[#0F172A] leading-tight">
                Selamat Datang! <span aria-hidden="true">👋</span>
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                Kelola, kompres, dan konversi dokumen Anda secara instan tanpa mengunggah ke
                server.
              </p>
            </div>

            {/* Right Stats Cards */}
            <div className="flex shrink-0 items-stretch gap-3.5">
              <div className="flex min-w-[205px] items-center gap-3.5 rounded-2xl border border-slate-100 bg-[#F8FAFC] px-4 py-3.5">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#FFE4E6] text-[#D91B24]">
                  <FileText size={20} />
                </span>
                <div>
                  <p className="text-[15px] font-extrabold leading-snug text-[#0F172A]">
                    {history.length} Dokumen
                    <br />
                    Diproses
                  </p>
                  <p className="mt-0.5 text-[11px] font-medium text-[#64748B]">Sesi ini</p>
                </div>
              </div>

              <div className="flex min-w-[205px] items-center gap-3.5 rounded-2xl border border-slate-100 bg-[#F8FAFC] px-4 py-3.5">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#DCFCE7] text-[#059669]">
                  <Shrink size={20} />
                </span>
                <div>
                  <p className="text-[15px] font-extrabold leading-snug text-[#0F172A]">
                    {totalSavedBytes > 0 ? formatFileSize(totalSavedBytes) : "0 MB"}
                    <br />
                    Terkompresi
                  </p>
                  <p className="mt-0.5 text-[11px] font-bold text-[#059669]">Ruang dihemat</p>
                </div>
              </div>
            </div>
          </div>

          {/* Search Bar inside Hero */}
          <label className="mt-6 flex h-12 items-center gap-3 rounded-xl border border-slate-200/80 bg-[#F8FAFC] px-4 transition-all focus-within:border-[#D91B24]/40 focus-within:bg-white focus-within:ring-3 focus-within:ring-red-500/10">
            <Search size={17} className="shrink-0 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari alat PDF atau format file (contoh: Gabung PDF, Kompres, JPG ke PDF)..."
              aria-label="Cari alat PDF atau format file"
              className="w-full min-w-0 border-0 bg-transparent text-[13px] text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Hapus pencarian"
                className="grid h-7 w-7 place-items-center rounded-full text-slate-400 hover:bg-slate-200/60 hover:text-slate-700"
              >
                <X size={15} />
              </button>
            )}
          </label>
        </section>

        {/* Alat Utama — 4 Column Grid */}
        <section aria-labelledby="alat-utama-heading-desktop">
          <div className="mb-3.5 flex items-center justify-between">
            <h2
              id="alat-utama-heading-desktop"
              className="text-[18px] font-extrabold tracking-tight text-[#0F172A]"
            >
              Alat Utama
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("image-to-pdf")}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8] transition-colors hover:text-[#1E40AF]"
            >
              <FileImage size={14} />
              <span>Ubah Gambar ke PDF</span>
              <ArrowRight size={13} />
            </button>
          </div>

          <div className="grid grid-cols-4 gap-4">
            {desktopCards.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => onNavigate(card.targetView)}
                  className="group flex min-h-[158px] flex-col rounded-2xl border border-slate-200/70 bg-white p-5 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`grid h-11 w-11 place-items-center rounded-xl transition-transform group-hover:scale-105 ${card.desktopIconBg}`}
                    >
                      <Icon size={20} />
                    </span>
                    {card.badge && (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${card.badgeTone}`}
                      >
                        {card.badge}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-4 text-[15px] font-extrabold tracking-tight text-[#0F172A]">
                    {card.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
                    {card.desktopDescription}
                  </p>
                </button>
              );
            })}
            {desktopCards.length === 0 && (
              <div className="col-span-4 rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
                Tidak ada alat yang cocok dengan “{searchQuery}”.
              </div>
            )}
          </div>
        </section>

        {/* Bottom 2-Column Asymmetric Grid */}
        <div className="grid grid-cols-12 gap-5">
          {/* Left Column (7/12): Format Support + Dropzone */}
          <div className="col-span-7 flex flex-col gap-5">
            {/* Dukungan Format Lengkap */}
            <section className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[15px] font-extrabold text-[#0F172A]">
                  Dukungan Format Lengkap
                </h2>
                <span className="text-xs font-medium text-[#64748B]">Siap diproses offline</span>
              </div>
              <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
                <span className="rounded-xl bg-[#0F172A] px-4 py-1.5 text-xs font-bold text-white">
                  PDF
                </span>
                {["JPG / JPEG", "PNG", "WEBP"].map((fmt) => (
                  <span
                    key={fmt}
                    className="rounded-xl bg-[#F1F5F9] px-4 py-1.5 text-xs font-semibold text-slate-700"
                  >
                    {fmt}
                  </span>
                ))}
                <button
                  type="button"
                  onClick={() => onNavigate("image-to-pdf")}
                  className="rounded-xl bg-[#EFF6FF] px-4 py-1.5 text-xs font-bold text-[#1D4ED8] transition-colors hover:bg-[#DBEAFE]"
                >
                  Gambar ke PDF
                </button>
              </div>
            </section>

            {/* Seret & Proses Cepat (Large Dashed Dropzone) */}
            <div
              {...getRootProps()}
              className={`flex flex-1 flex-col items-center justify-center rounded-2xl border-2 border-dashed bg-white px-8 py-10 text-center shadow-xs transition-colors ${
                isDragActive
                  ? "border-[#D91B24] bg-red-50/40"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-[#FFE4E6] text-[#D91B24]">
                <UploadCloud size={26} />
              </span>
              <h3 className="mt-4 text-[16px] font-extrabold text-[#0F172A]">
                {isDragActive ? "Lepaskan berkas di sini" : "Seret & Proses Cepat"}
              </h3>
              <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-[#64748B]">
                Tarik dan lepas berkas PDF atau gambar (JPG, PNG, WEBP) Anda di sini, atau klik
                untuk memilih dari perangkat.
              </p>
              <button
                type="button"
                onClick={open}
                className="mt-5 inline-flex items-center justify-center rounded-xl bg-[#D91B24] px-6 py-2.5 text-xs font-bold text-white shadow-sm shadow-red-600/20 transition-colors hover:bg-[#B8141C]"
              >
                Pilih Berkas dari Komputer
              </button>
            </div>
          </div>

          {/* Right Column (5/12): Riwayat Terakhir + Privasi Dijamin Aman */}
          <div className="col-span-5 flex flex-col gap-5">
            {/* Riwayat Terakhir */}
            <section
              aria-labelledby="riwayat-heading-desktop"
              className="flex flex-1 flex-col rounded-2xl border border-slate-200/70 bg-white p-5 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <h2
                  id="riwayat-heading-desktop"
                  className="text-[15px] font-extrabold text-[#0F172A]"
                >
                  Riwayat Terakhir
                </h2>
                <span className="text-xs font-bold text-[#D91B24]">
                  {history.length > 0 ? `${history.length} Berkas` : "Sesi ini"}
                </span>
              </div>

              {history.length === 0 ? (
                <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-xl bg-[#F8FAFC] px-4 py-8 text-center">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-slate-200/70 text-slate-500">
                    <History size={18} />
                  </span>
                  <p className="mt-3 text-xs font-bold text-slate-700">Belum ada riwayat</p>
                  <p className="mt-1 max-w-[220px] text-[11px] leading-relaxed text-slate-500">
                    Dokumen yang Anda gabung, kompres, ekstrak, atau konversi akan muncul di sini.
                  </p>
                </div>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {history.slice(0, 3).map((item) => {
                    const isImageFile = /\.(jpe?g|png|webp)$/i.test(item.name);
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-xl bg-[#F8FAFC] px-3.5 py-3 transition-colors hover:bg-slate-100/80"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${
                              isImageFile
                                ? "bg-[#E0E7FF] text-[#2563EB]"
                                : "bg-[#FFE4E6] text-[#D91B24]"
                            }`}
                          >
                            {isImageFile ? <FileImage size={17} /> : <FileText size={17} />}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-[#0F172A]">
                              {item.name}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#64748B]">
                              {item.sizeLabel} • {item.actionLabel}
                            </p>
                          </div>
                        </div>

                        {item.savedBytes && item.savedBytes > 0 ? (
                          <span className="shrink-0 rounded-full bg-[#DCFCE7] px-2.5 py-1 text-[10px] font-bold text-[#059669]">
                            Hemat {formatFileSize(item.savedBytes)}
                          </span>
                        ) : (
                          <span className="shrink-0 text-[10px] font-semibold text-slate-400">
                            {item.timestampLabel}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Privasi Dijamin Aman */}
            <section className="rounded-2xl border border-[#DCE7FF] bg-[#EFF6FF] p-5">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#DCFCE7] text-[#059669]">
                  <ShieldCheck size={20} />
                </span>
                <div>
                  <h3 className="text-sm font-extrabold text-[#0F172A]">Privasi Dijamin Aman</h3>
                  <p className="text-[11px] font-semibold text-[#059669]">
                    Pemrosesan 100% lokal &amp; bebas unggah server
                  </p>
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[#475569]">
                Semua pemrosesan berjalan langsung di browser Anda secara lokal. Dokumen sensitif
                Anda tidak pernah meninggalkan perangkat.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
