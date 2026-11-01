import { LearningJournal } from "@/components/learning-journal";

export default async function JournalPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const { date } = await searchParams;
  return <LearningJournal initialDate={date} />;
}
