import Link from "next/link";
import { cn } from "@/lib/utils";

export const BRAND = "BFS Organisation";

// Geometry generated from one source (see public/brand/README.md). Do not edit by hand.
const PILLAR = "M11.5 6H15.5A2.5 2.5 0 0 1 18 8.5V39.5A2.5 2.5 0 0 1 15.5 42H11.5A2.5 2.5 0 0 1 9 39.5V8.5A2.5 2.5 0 0 1 11.5 6Z";
const TOP = "M22.5 6H26.75A8.25 8.25 0 0 1 26.75 22.5H22.5A2.5 2.5 0 0 1 20 20V8.5A2.5 2.5 0 0 1 22.5 6Z";
const BASE = "M22.5 25.5H30.75A8.25 8.25 0 0 1 30.75 42H22.5A2.5 2.5 0 0 1 20 39.5V28A2.5 2.5 0 0 1 22.5 25.5Z";

/**
 * The BFS symbol: a foundation pillar carrying two stacked modules — a "B" built like the platform,
 * one base holding every area of life. Colours follow the theme (--primary, --brand-accent).
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="9 6 30 36" className={cn("h-8 w-auto shrink-0", className)} aria-hidden focusable="false">
      <path d={PILLAR} fill="var(--primary)" />
      <path d={BASE} fill="var(--primary)" />
      <path d={TOP} fill="var(--brand-accent)" />
    </svg>
  );
}

/** Custom geometric "BFS" logotype (paths, no font dependency); uses the current text colour. */
export function BrandLogotype({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 55.2 24" className={cn("h-3.5 w-auto", className)} aria-hidden focusable="false">
      <g fill="currentColor" stroke="currentColor" strokeLinejoin="round">
        <rect x="0" y="0" width="4.6" height="24" stroke="none" />
        <path d="M2.3 2.3H9A4.85 4.85 0 0 1 9 12H2.3M2.3 12H10.4A4.85 4.85 0 0 1 10.4 21.7H2.3" fill="none" strokeWidth="4.6" />
        <rect x="21.15" y="0" width="4.6" height="24" stroke="none" />
        <path d="M23.45 2.3H35.65M23.45 12H33.15" fill="none" strokeWidth="4.6" />
        <path d="M53.85 2.3H45.8A4.85 4.85 0 0 0 45.8 12H48A4.85 4.85 0 0 1 48 21.7H38.65" fill="none" strokeWidth="4.6" />
      </g>
    </svg>
  );
}

const SIZES = {
  md: { mark: "h-8", gap: "gap-2.5", logo: "h-[15px]", desc: "mt-[5px] -mr-[0.3em] text-[8.5px] tracking-[0.3em]" },
  lg: { mark: "h-12", gap: "gap-3.5", logo: "h-[23px]", desc: "mt-[7px] -mr-[0.32em] text-[11px] tracking-[0.32em]" },
} as const;

/** Primary lockup: symbol + BFS logotype + ORGANISATION descriptor. */
export function BrandLockup({ size = "md", compact }: { size?: keyof typeof SIZES; compact?: boolean }) {
  const s = SIZES[size];
  return (
    <span className={cn("flex items-center", s.gap)}>
      <BrandMark className={s.mark} />
      {!compact && (
        <span className="flex flex-col items-start text-foreground">
          <BrandLogotype className={s.logo} />
          <span className={cn("block font-medium uppercase leading-none text-muted-foreground", s.desc)}>Organisation</span>
        </span>
      )}
    </span>
  );
}

/** Lockup linking to the dashboard (sidebar, mobile header). */
export function Brand({ compact }: { compact?: boolean }) {
  return (
    <Link href="/dashboard" className="flex items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2" aria-label={`${BRAND} — dashboard`}>
      <BrandLockup compact={compact} />
    </Link>
  );
}
