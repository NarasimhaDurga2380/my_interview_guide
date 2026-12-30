import { VocabularyEntryForm } from "@/components/vocabulary-entry-form";

export default async function EditVocabularyEntryPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ date?: string }>;
}) {
  const [{ id }, { date }] = await Promise.all([params, searchParams]);
  return <VocabularyEntryForm entryId={id} initialDate={date} />;
}
