"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { isOnPage } from "@/lib/nav";

/** Link tabs for a group of related pages (e.g. Learning). */
export function SectionTabs({ label, pages }: { label: string; pages: { href: string; label: string }[] }) {
  const path = usePathname();
  return (
    <nav aria-label={label} className="-mt-1 mb-6 flex items-center gap-1 overflow-x-auto border-b border-border">
      <span className="mr-2 hidden text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground sm:inline">{label}</span>
      {pages.map((p) => {
        const active = isOnPage(path, p.href);
        return (
          <Link key={p.href} href={p.href} aria-current={active ? "page" : undefined}
            className={cn("-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm transition-colors", active ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
            {p.label}
          </Link>
        );
      })}
    </nav>
  );
}
