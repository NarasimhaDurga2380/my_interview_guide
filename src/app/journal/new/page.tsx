import { LearningEntryForm } from "@/components/learning-entry-form";

export default async function NewLearningEntryPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const { date } = await searchParams;
  return <LearningEntryForm initialDate={date} />;
}
