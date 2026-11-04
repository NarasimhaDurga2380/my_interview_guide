import { LearningEntryView } from "@/components/learning-entry-view";

export default async function LearningEntryPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ date?: string }>;
}) {
  const [{ id }, { date }] = await Promise.all([params, searchParams]);
  return <LearningEntryView entryId={id} initialDate={date} />;
}
