import { VocabularyList } from "@/components/vocabulary-list";

export default async function VocabularyPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const { date } = await searchParams;
  return <VocabularyList initialDate={date} />;
}
