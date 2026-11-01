import { Prisma, PrismaClient } from "@prisma/client";
import { markdownToRichText } from "../src/lib/rich-text";

const prisma = new PrismaClient();
const apply = process.argv.includes("--apply");
const backupConfirmed = process.argv.includes("--backup-confirmed");

function isRecord(value: Prisma.JsonValue): value is Prisma.JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function convertDetails(value: Prisma.JsonValue) {
  if (!Array.isArray(value)) return { value, converted: 0 };
  let converted = 0;
  const sections = value.map((section) => {
    if (!isRecord(section) || typeof section.body !== "string") return section;
    const body = markdownToRichText(section.body);
    if (body !== section.body) converted += 1;
    return { ...section, body };
  });
  return { value: sections, converted };
}

function convertAnalogy(value: Prisma.JsonValue) {
  if (!isRecord(value)) return { value, converted: 0 };
  let converted = 0;
  const analogy = { ...value };

  for (const key of ["realWorld", "genericExample"] as const) {
    const content = analogy[key];
    if (typeof content !== "string") continue;
    const html = markdownToRichText(content);
    if (html !== content) converted += 1;
    analogy[key] = html;
  }

  return { value: analogy, converted };
}

async function main() {
  if (apply && !backupConfirmed) {
    throw new Error("Create a database backup first, then pass --backup-confirmed with --apply.");
  }

  const [topics, questions, snippets, practiceItems, entries] = await Promise.all([
    prisma.topic.findMany({ select: { id: true, details: true, analogy: true } }),
    prisma.question.findMany({ select: { id: true, explanation: true } }),
    prisma.snippet.findMany({ select: { id: true, explanation: true, pitfall: true } }),
    prisma.practiceItem.findMany({ select: { id: true, explanation: true } }),
    prisma.learningEntry.findMany({ select: { id: true, notes: true } }),
  ]);

  let convertedFields = 0;
  let changedRecords = 0;

  for (const topic of topics) {
    const details = convertDetails(topic.details);
    const analogy = convertAnalogy(topic.analogy);
    const count = details.converted + analogy.converted;
    if (count === 0) continue;

    convertedFields += count;
    changedRecords += 1;
    if (apply) {
      await prisma.topic.update({
        where: { id: topic.id },
        data: {
          details: details.value as Prisma.InputJsonValue,
          ...(topic.analogy === null ? {} : { analogy: analogy.value as Prisma.InputJsonValue }),
        },
      });
    }
  }

  for (const question of questions) {
    const explanation = markdownToRichText(question.explanation);
    if (explanation === question.explanation) continue;

    convertedFields += 1;
    changedRecords += 1;
    if (apply) {
      await prisma.question.update({ where: { id: question.id }, data: { explanation } });
    }
  }

  for (const snippet of snippets) {
    const explanation = markdownToRichText(snippet.explanation);
    const pitfall = snippet.pitfall === null ? null : markdownToRichText(snippet.pitfall);
    const changed = explanation !== snippet.explanation || pitfall !== snippet.pitfall;
    if (!changed) continue;

    convertedFields += Number(explanation !== snippet.explanation) + Number(pitfall !== snippet.pitfall);
    changedRecords += 1;
    if (apply) {
      await prisma.snippet.update({
        where: { id: snippet.id },
        data: { explanation, pitfall },
      });
    }
  }

  for (const item of practiceItems) {
    const explanation = markdownToRichText(item.explanation);
    if (explanation === item.explanation) continue;

    convertedFields += 1;
    changedRecords += 1;
    if (apply) {
      await prisma.practiceItem.update({ where: { id: item.id }, data: { explanation } });
    }
  }

  for (const entry of entries) {
    const notes = markdownToRichText(entry.notes);
    if (notes === entry.notes) continue;

    convertedFields += 1;
    changedRecords += 1;
    if (apply) {
      await prisma.learningEntry.update({ where: { id: entry.id }, data: { notes } });
    }
  }

  console.log(
    `${apply ? "Applied" : "Dry run"}: ${changedRecords} records contain ${convertedFields} rich-text fields to convert.`
  );
  if (!apply) {
    console.log("Review the count and create a database backup before applying with --apply --backup-confirmed.");
  }
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
