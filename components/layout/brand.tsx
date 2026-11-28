import Link from "next/link";

export const BRAND = "BFS Organisation";

/** Monogram + wordmark. */
export function Brand({ compact }: { compact?: boolean }) {
  return (
    <Link href="/dashboard" className="flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2" aria-label={`${BRAND} — dashboard`}>
      <span className="grid size-8 place-items-center rounded-[9px] bg-foreground text-[11px] font-bold tracking-[0.06em] text-background" aria-hidden>BFS</span>
      {!compact && (
        <span className="leading-none">
          <span className="block text-[14px] font-semibold tracking-tight">BFS</span>
          <span className="block text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">Organisation</span>
        </span>
      )}
    </Link>
  );
}
