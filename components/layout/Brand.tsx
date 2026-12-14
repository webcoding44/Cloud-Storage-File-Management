import Link from "next/link";
import { Cloud } from "lucide-react";

export function Brand() {
  return (
    <Link
      href="/dashboard"
      aria-label="CloudNest dashboard"
      className="sidebar-brand group flex items-center gap-2.5 rounded-xl px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300"
    >
      <span className="inline-flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-700 text-white shadow-lg shadow-brand-600/30 transition-[transform,box-shadow] duration-200 group-hover:scale-105 group-hover:shadow-brand-500/40 motion-reduce:transform-none motion-reduce:transition-none">
        <Cloud aria-hidden="true" className="size-[18px] fill-white" />
      </span>
      <span className="sidebar-brand-copy flex flex-col text-white">
        <span className="text-[17px] font-bold leading-5 tracking-tight">CloudNest</span>
        <span className="mt-0.5 text-[10px] font-semibold tracking-[0.12em] text-zinc-400">CLOUD STORAGE</span>
      </span>
    </Link>
  );
}
