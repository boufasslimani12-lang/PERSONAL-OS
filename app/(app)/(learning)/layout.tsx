import { getNavAreas } from "@/lib/server/life-areas";
import { LEARNING_PAGES } from "@/lib/nav";
import { SectionTabs } from "@/components/layout/section-tabs";

// Education, Languages and Skills share one "Learning" entry; these tabs switch between them (URLs unchanged).
export default async function LearningLayout({ children }: { children: React.ReactNode }) {
  const { hiddenHrefs } = await getNavAreas();
  const pages = LEARNING_PAGES.filter((p) => !hiddenHrefs.includes(p.href));
  return (
    <>
      {pages.length > 1 && <SectionTabs label="Learning" pages={pages} />}
      {children}
    </>
  );
}
