import {
  LayoutDashboard, Target, ListChecks, Repeat, CalendarDays, Dumbbell, GraduationCap, Briefcase, Moon, Wallet, Sprout,
  NotebookPen, BarChart3, type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  group: "today" | "plan" | "life" | "insights";
  /** Pages this entry covers (it is active on any of them, and hidden only when all of them are hidden). */
  pages?: string[];
}

export const LEARNING_PAGES = [
  { href: "/education", label: "Education" },
  { href: "/languages", label: "Languages" },
  { href: "/skills/hard", label: "Hard skills" },
  { href: "/skills/soft", label: "Soft skills" },
];

export const NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, group: "today" },
  { href: "/goals", label: "Goals", icon: Target, group: "plan" },
  { href: "/tasks", label: "Tasks & Projects", icon: ListChecks, group: "plan" },
  { href: "/habits", label: "Habits", icon: Repeat, group: "plan" },
  { href: "/calendar", label: "Calendar", icon: CalendarDays, group: "plan" },
  { href: "/fitness", label: "Health", icon: Dumbbell, group: "life" },
  { href: "/education", label: "Learning", icon: GraduationCap, group: "life", pages: LEARNING_PAGES.map((p) => p.href) },
  { href: "/career", label: "Career & Business", icon: Briefcase, group: "life" },
  { href: "/finance", label: "Finance", icon: Wallet, group: "life" },
  { href: "/religion", label: "Religion", icon: Moon, group: "life" },
  { href: "/growth", label: "Personal Growth", icon: Sprout, group: "life" },
  { href: "/journal", label: "Journal", icon: NotebookPen, group: "life" },
  { href: "/analytics", label: "Analytics", icon: BarChart3, group: "insights" },
];

export const NAV_GROUPS: { key: NavItem["group"]; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "plan", label: "Plan" },
  { key: "life", label: "Life" },
  { key: "insights", label: "Insights" },
];

export const MOBILE_PRIMARY = ["/dashboard", "/tasks", "/habits", "/calendar"];

export function isOnPage(path: string, href: string) {
  return path === href || path.startsWith(href + "/");
}

/** Navigation after hiding inactive areas' pages. A grouped entry points at its first visible page. */
export function visibleNav(hidden: string[]): NavItem[] {
  return NAV.flatMap((n) => {
    if (!n.pages) return hidden.includes(n.href) ? [] : [n];
    const visible = n.pages.filter((p) => !hidden.includes(p));
    return visible.length ? [{ ...n, href: visible[0], pages: visible }] : [];
  });
}

export { AREA_HREF } from "./life-areas";
