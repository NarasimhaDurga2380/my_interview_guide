import { LearningEntryForm } from "@/components/learning-entry-form";

export default async function EditLearningEntryPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ date?: string }>;
}) {
  const [{ id }, { date }] = await Promise.all([params, searchParams]);
  return <LearningEntryForm entryId={id} initialDate={date} />;
}
