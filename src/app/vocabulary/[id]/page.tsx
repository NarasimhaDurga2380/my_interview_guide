import { VocabularyEntryView } from "@/components/vocabulary-entry-view";

export default async function VocabularyEntryPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ date?: string }>;
}) {
  const [{ id }, { date }] = await Promise.all([params, searchParams]);
  return <VocabularyEntryView entryId={id} initialDate={date} />;
}
