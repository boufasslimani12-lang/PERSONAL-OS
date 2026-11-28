"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { LogOut, Menu, X, Settings } from "lucide-react";
import { NAV_GROUPS, MOBILE_PRIMARY, NAV, isOnPage, visibleNav, type NavItem } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { getSupabaseBrowser } from "@/lib/supabase/client";
import { ThemeToggle } from "./theme-toggle";
import { Brand } from "./brand";

const activeFor = (path: string, n: NavItem) => (n.pages ?? [n.href]).some((p) => isOnPage(path, p));

function NavLink({ n, path, onNavigate }: { n: NavItem; path: string; onNavigate?: () => void }) {
  const active = activeFor(path, n);
  return (
    <Link
      href={n.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group flex items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-[13px] transition-colors",
        active ? "bg-card font-medium text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.06)] ring-1 ring-border" : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      <n.icon className={cn("size-4 shrink-0", active ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
      {n.label}
    </Link>
  );
}

function NavList({ onNavigate, hiddenHrefs }: { onNavigate?: () => void; hiddenHrefs: string[] }) {
  const path = usePathname();
  const items = visibleNav(hiddenHrefs);
  return (
    <nav className="space-y-5" aria-label="Main">
      {NAV_GROUPS.filter((g) => items.some((n) => n.group === g.key)).map((g) => (
        <div key={g.key}>
          <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground/70">{g.label}</p>
          <ul className="space-y-0.5">
            {items.filter((n) => n.group === g.key).map((n) => <li key={n.label}><NavLink n={n} path={path} onNavigate={onNavigate} /></li>)}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function SignOut() {
  const router = useRouter();
  return (
    <button
      onClick={async () => {
        await getSupabaseBrowser().auth.signOut();
        router.replace("/login");
        router.refresh();
      }}
      className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
      aria-label="Sign out"
      title="Sign out"
    >
      <LogOut className="size-4" />
    </button>
  );
}

function SettingsLink({ onNavigate }: { onNavigate?: () => void }) {
  const path = usePathname();
  const active = isOnPage(path, "/settings");
  return (
    <Link href="/settings" onClick={onNavigate} aria-label="Settings" title="Settings" aria-current={active ? "page" : undefined}
      className={cn("grid size-8 place-items-center rounded-lg hover:bg-muted hover:text-foreground", active ? "bg-muted text-foreground" : "text-muted-foreground")}>
      <Settings className="size-4" />
    </Link>
  );
}

export function Sidebar({ name, hiddenHrefs }: { name: string; hiddenHrefs: string[] }) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-border bg-sidebar lg:flex">
      <div className="flex h-16 items-center px-4"><Brand /></div>
      <div className="flex-1 overflow-y-auto px-3 pb-4 pt-1">
        <NavList hiddenHrefs={hiddenHrefs} />
      </div>
      <div className="flex items-center gap-1 border-t border-border px-3 py-2.5">
        <span className="min-w-0 flex-1 truncate px-1 text-xs font-medium">{name}</span>
        <SettingsLink />
        <ThemeToggle />
        <SignOut />
      </div>
    </aside>
  );
}

export function MobileNav({ hiddenHrefs }: { hiddenHrefs: string[] }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const primary = NAV.filter((n) => MOBILE_PRIMARY.includes(n.href));
  return (
    <>
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background/85 px-4 backdrop-blur lg:hidden">
        <Brand />
        <div className="flex"><SettingsLink /><ThemeToggle /><SignOut /></div>
      </header>
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden" aria-label="Quick">
        {primary.map((n) => (
          <Link key={n.href} href={n.href} aria-current={isOnPage(path, n.href) ? "page" : undefined}
            className={cn("flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium", isOnPage(path, n.href) ? "text-primary" : "text-muted-foreground")}>
            <n.icon className="size-5" />
            {n.label.split(" ")[0]}
          </Link>
        ))}
        <button onClick={() => setOpen(true)} className="flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium text-muted-foreground">
          <Menu className="size-5" /> More
        </button>
      </nav>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal aria-label="Navigation">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 overflow-y-auto bg-sidebar p-4 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <Brand />
              <button onClick={() => setOpen(false)} className="rounded-md p-1 hover:bg-muted" aria-label="Close menu"><X className="size-5" /></button>
            </div>
            <NavList onNavigate={() => setOpen(false)} hiddenHrefs={hiddenHrefs} />
          </div>
        </div>
      )}
    </>
  );
}
