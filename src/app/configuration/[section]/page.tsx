import { notFound } from "next/navigation";
import { SectionContent } from "@/features/configuration/section-content";
import { sections } from "@/features/configuration/sections";
import type { Section } from "@/features/configuration/sections";

export function generateStaticParams() {
  return Object.keys(sections).filter((section) => section !== "territoires").map((section) => ({ section }));
}

export const dynamicParams = false;

export default async function ConfigurationSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (!Object.hasOwn(sections, section) || section === "territoires") notFound();
  return <SectionContent section={section as Section} />;
}
