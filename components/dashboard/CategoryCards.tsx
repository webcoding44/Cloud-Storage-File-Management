"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  AudioLines,
  Cloud,
  FileStack,
  FolderArchive,
  FolderOpen,
  Images,
  Play,
  type LucideIcon,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Folder from "@/components/Folder";
import { MOTION } from "@/components/motion/tokens";
import { AnimatedMetric } from "@/components/motion/AnimatedMetric";
import { useStorageStats } from "@/components/storage/useStorageStats";
import { formatBytes, formatFileCount } from "@/lib/format";
import { filesUpdatedEvent } from "@/src/files-updated";

type FileCategory = "images" | "videos" | "audio" | "documents" | "other-files";

interface DashboardFile {
  id: string;
  name: string;
  category: FileCategory;
  contentType: string;
  size: number;
  createdAt: string;
}

interface FolderEntry {
  title?: string;
  description?: string;
  content?: ReactNode;
}

const MAX_FOLDER_ITEMS = 6;
const FOLDER_NAVIGATION_DELAY = 520;

const CATEGORIES: {
  name: string;
  href: string;
  apiCategory: FileCategory;
  Icon: LucideIcon;
  color: string;
}[] = [
  { name: "Images", href: "/images", apiCategory: "images", Icon: Images, color: "#2563eb" },
  { name: "Videos", href: "/video", apiCategory: "videos", Icon: Play, color: "#7c3aed" },
  { name: "Audio", href: "/audio", apiCategory: "audio", Icon: AudioLines, color: "#0d9488" },
  { name: "Documents", href: "/files", apiCategory: "documents", Icon: FileStack, color: "#b66c16" },
  { name: "Other files", href: "/other-files", apiCategory: "other-files", Icon: FolderArchive, color: "#64748b" },
];

function formatFileDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function FolderPlaceholder({
  title,
  description,
  Icon = FolderOpen,
}: {
  title: string;
  description: string;
  Icon?: LucideIcon;
}) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-3 text-center text-slate-600">
      <Icon aria-hidden="true" className="size-6 text-slate-400" strokeWidth={1.7} />
      <span className="text-[12px] font-semibold leading-tight">{title}</span>
      <span className="text-[10px] leading-tight text-slate-500">{description}</span>
    </div>
  );
}

export function CategoryCards() {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const { stats, error, loading } = useStorageStats();
  const [filesByCategory, setFilesByCategory] = useState<Record<FileCategory, DashboardFile[]>>({
    images: [],
    videos: [],
    audio: [],
    documents: [],
    "other-files": [],
  });
  const [filesLoaded, setFilesLoaded] = useState(false);
  const [filesError, setFilesError] = useState<string | null>(null);
  const navigationTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let active = true;

    async function loadFiles() {
      try {
        const response = await fetch("/api/files", { cache: "no-store" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Unable to load your files.");

        const grouped = Object.fromEntries(
          CATEGORIES.map(({ apiCategory }) => [
            apiCategory,
            (result.files as DashboardFile[]).filter((file) => file.category === apiCategory),
          ]),
        ) as Record<FileCategory, DashboardFile[]>;

        if (active) {
          setFilesByCategory(grouped);
          setFilesError(null);
        }
      } catch (loadError) {
        if (active) {
          setFilesError(loadError instanceof Error ? loadError.message : "Unable to load your files.");
        }
      } finally {
        if (active) setFilesLoaded(true);
      }
    }

    void loadFiles();
    window.addEventListener(filesUpdatedEvent, loadFiles);
    return () => {
      active = false;
      window.removeEventListener(filesUpdatedEvent, loadFiles);
      if (navigationTimer.current) clearTimeout(navigationTimer.current);
    };
  }, []);

  const folderEntries = useMemo(() => {
    const entries = {} as Record<FileCategory, FolderEntry[]>;

    for (const category of CATEGORIES) {
      if (!filesLoaded) {
        entries[category.apiCategory] = [{
          content: <FolderPlaceholder title="Loading your files" description="Your latest uploads will appear here." />,
        }];
        continue;
      }

      if (filesError) {
        entries[category.apiCategory] = [{
          content: <FolderPlaceholder title="Files unavailable" description="Open this category to try again." />,
        }];
        continue;
      }

      const files = filesByCategory[category.apiCategory];
      entries[category.apiCategory] = files.length
        ? files.slice(0, MAX_FOLDER_ITEMS).map((file) => ({
            title: file.name,
            description: `${formatBytes(file.size)} · ${formatFileDate(file.createdAt)}`,
          }))
        : [{
            content: <FolderPlaceholder title="No files yet" description="Add a file to start this collection." Icon={category.Icon} />,
          }];
    }

    return entries;
  }, [filesByCategory, filesError, filesLoaded]);

  const usageByCategory = Object.fromEntries(
    (stats?.personal.categories ?? []).map((category) => [category.category, category]),
  );

  function handleFolderOpenChange(href: string, isOpen: boolean) {
    if (navigationTimer.current) clearTimeout(navigationTimer.current);
    navigationTimer.current = null;

    if (isOpen) {
      navigationTimer.current = setTimeout(() => router.push(href), FOLDER_NAVIGATION_DELAY);
    }
  }

  const metrics = [
    {
      label: "Your storage used",
      value: stats?.personal.usedBytes,
      format: "bytes" as const,
      detail: "Across your files",
      Icon: Cloud,
      tone: "blue",
    },
    {
      label: "Your files",
      value: stats?.personal.fileCount,
      format: "count" as const,
      detail: "In your library",
      Icon: FileStack,
      tone: "violet",
    },
    {
      label: "Added this month",
      value: stats?.personal.uploadedThisMonth,
      format: "count" as const,
      detail: "New uploads",
      Icon: ArrowUpRight,
      tone: "green",
    },
    {
      label: "Project storage used",
      value: stats?.projectPool.usedBytes,
      format: "bytes" as const,
      detail: stats ? `of ${formatBytes(stats.projectPool.capacityBytes)} shared capacity` : "Shared Neon project pool",
      Icon: Cloud,
      tone: "amber",
    },
  ];

  return (
    <section aria-labelledby="category-cards-title" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 id="category-cards-title" className="text-2xl font-bold tracking-tight text-zinc-900">Your files</h1>
          <p className="mt-1 text-sm text-zinc-500">Browse your cloud library by category.</p>
        </div>
        <span className="rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-500">5 categories</span>
      </div>

      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {filesError && <p role="status" aria-live="polite" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">File names are unavailable. Your category pages and storage totals are still available.</p>}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-2 2xl:grid-cols-4">
        {metrics.map(({ label, value, format, detail, Icon, tone }, index) => (
          <motion.article
            key={label}
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : MOTION.entrance, delay: reduceMotion ? 0 : index * MOTION.stagger, ease: MOTION.easing }}
            className={`premium-stat-card premium-stat-card--${tone} group min-h-[122px] rounded-2xl border p-3.5 sm:p-4`}
          >
            <div className="relative flex items-start justify-between gap-2">
              <span className="text-xs font-medium leading-snug text-zinc-600 sm:text-sm">{label}</span>
              <span className="premium-stat-card-icon grid size-8 shrink-0 place-items-center rounded-xl sm:size-9">
                <Icon aria-hidden="true" className="size-4" />
              </span>
            </div>
            <p className="relative mt-3 text-lg font-bold tracking-tight text-zinc-900 sm:text-xl">
              {value === undefined ? (loading ? "…" : "—") : <AnimatedMetric value={value} format={format} />}
            </p>
            <p className="relative mt-1 text-xs leading-snug text-zinc-600">{detail}</p>
          </motion.article>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-3">
        {CATEGORIES.map((category, index) => {
          const categoryStats = usageByCategory[category.apiCategory];
          const files = filesByCategory[category.apiCategory];
          const count = categoryStats?.fileCount ?? (filesLoaded && !filesError ? files.length : undefined);
          const bytes = categoryStats?.totalBytes ?? (filesLoaded && !filesError
            ? files.reduce((total, file) => total + file.size, 0)
            : undefined);
          const Icon = category.Icon;

          return (
            <motion.article
              key={category.name}
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: reduceMotion ? 0 : MOTION.entrance, delay: reduceMotion ? 0 : index * MOTION.stagger, ease: MOTION.easing }}
              whileHover={reduceMotion ? undefined : { y: -3, transition: { duration: MOTION.fast, ease: MOTION.easing } }}
              className="group flex min-h-[320px] flex-col rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-sm shadow-zinc-900/[0.03] transition-[border-color,box-shadow] duration-200 hover:border-brand-200 hover:shadow-lg hover:shadow-zinc-900/[0.08]"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-zinc-50" style={{ color: category.color }}>
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="truncate text-[15px] font-semibold text-zinc-900">{category.name}</h2>
                    <p className="mt-0.5 truncate text-xs text-zinc-500">
                      {count === undefined ? (filesLoaded ? "Count unavailable" : "Loading files…") : formatFileCount(count)}
                    </p>
                  </div>
                </div>
                <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: category.color }} aria-hidden="true" />
              </div>

              <div className="flex flex-1 items-center justify-center py-2">
                <Folder
                  items={folderEntries[category.apiCategory]}
                  label={category.name}
                  color={category.color}
                  paperColor="#ffffff"
                  layout="row"
                  size={1.03}
                  theme="light"
                  openOn="click"
                  onOpenChange={(isOpen: boolean) => handleFolderOpenChange(category.href, isOpen)}
                  className="category-folder"
                />
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-zinc-100 pt-3">
                <div className="min-w-0">
                  <p className="text-xs text-zinc-500">Storage used</p>
                  <p className="mt-0.5 truncate text-sm font-semibold text-zinc-800">
                    {bytes === undefined ? (loading ? "Loading…" : "Unavailable") : formatBytes(bytes)}
                  </p>
                </div>
                <Link
                  href={category.href}
                  className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                >
                  Browse <ArrowUpRight aria-hidden="true" className="size-4" />
                </Link>
              </div>
            </motion.article>
          );
        })}
      </div>
    </section>
  );
}
