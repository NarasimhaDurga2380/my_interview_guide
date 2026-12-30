import { VocabularyEntryForm } from "@/components/vocabulary-entry-form";

export default async function NewVocabularyPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const { date } = await searchParams;
  return <VocabularyEntryForm initialDate={date} />;
}
