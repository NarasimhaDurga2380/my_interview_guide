import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import type { CreateTopicInput, UpdateTopicInput } from "@/lib/api/schemas";
import { markdownToRichText } from "@/lib/rich-text";

export const topicInclude = {
  tech: { select: { slug: true, name: true, category: true } },
  tags: { select: { slug: true, label: true } },
  questions: { orderBy: { position: "asc" } },
  snippets: { orderBy: { position: "asc" } },
  resources: { orderBy: { position: "asc" } },
  practiceItems: { orderBy: { position: "asc" } },
  prerequisites: { select: { slug: true, title: true } },
  related: { select: { slug: true, title: true } },
} satisfies Prisma.TopicInclude;

export function sanitizeTopicRecord<T extends {
  details: Prisma.JsonValue;
  analogy: Prisma.JsonValue;
  questions: Array<{ explanation: string }>;
  snippets: Array<{ explanation: string; pitfall: string | null }>;
  practiceItems: Array<{ explanation: string }>;
}>(topic: T): T {
  const details = Array.isArray(topic.details)
    ? topic.details.map((section) => {
        if (typeof section !== "object" || section === null || Array.isArray(section)) return section;
        const body = "body" in section ? section.body : undefined;
        return typeof body === "string" ? { ...section, body: markdownToRichText(body) } : section;
      })
    : topic.details;
  const analogy =
    typeof topic.analogy === "object" && topic.analogy !== null && !Array.isArray(topic.analogy)
      ? {
          ...topic.analogy,
          ...("realWorld" in topic.analogy && typeof topic.analogy.realWorld === "string"
            ? { realWorld: markdownToRichText(topic.analogy.realWorld) }
            : {}),
          ...("genericExample" in topic.analogy && typeof topic.analogy.genericExample === "string"
            ? { genericExample: markdownToRichText(topic.analogy.genericExample) }
            : {}),
        }
      : topic.analogy;

  return {
    ...topic,
    details,
    analogy,
    questions: topic.questions.map((question) => ({
      ...question,
      explanation: markdownToRichText(question.explanation),
    })),
    snippets: topic.snippets.map((snippet) => ({
      ...snippet,
      explanation: markdownToRichText(snippet.explanation),
      pitfall: snippet.pitfall ? markdownToRichText(snippet.pitfall) : snippet.pitfall,
    })),
    practiceItems: topic.practiceItems.map((item) => ({
      ...item,
      explanation: markdownToRichText(item.explanation),
    })),
  } as T;
}

function withPosition<T>(items: T[]) {
  return items.map((item, index) => ({ ...item, position: index }));
}

function sanitizeTopicRichText<T extends CreateTopicInput | UpdateTopicInput>(input: T): T {
  return {
    ...input,
    details: input.details?.map((section) => ({ ...section, body: markdownToRichText(section.body) })),
    analogy: input.analogy
      ? {
          ...input.analogy,
          realWorld: markdownToRichText(input.analogy.realWorld),
          genericExample: markdownToRichText(input.analogy.genericExample),
        }
      : input.analogy,
    questions: input.questions?.map((question) => ({
      ...question,
      explanation: markdownToRichText(question.explanation),
    })),
    snippets: input.snippets?.map((snippet) => ({
      ...snippet,
      explanation: markdownToRichText(snippet.explanation),
      pitfall: snippet.pitfall ? markdownToRichText(snippet.pitfall) : snippet.pitfall,
    })),
    practice: input.practice?.map((item) => ({
      ...item,
      explanation: markdownToRichText(item.explanation),
    })),
  } as T;
}

async function connectTags(tx: Prisma.TransactionClient, tags: string[]) {
  await tx.tag.createMany({
    data: tags.map((slug) => ({ slug, label: slug.replace(/-/g, " ") })),
    skipDuplicates: true,
  });
  return tags.map((slug) => ({ slug }));
}

export async function createTopic(input: CreateTopicInput) {
  input = sanitizeTopicRichText(input);
  return prisma.$transaction(async (tx) => {
    const tech = await tx.tech.findUniqueOrThrow({ where: { slug: input.techSlug } });
    return tx.topic.create({
      data: {
        slug: input.slug,
        techId: tech.id,
        title: input.title,
        summary: input.summary,
        difficulty: input.difficulty,
        position: input.position,
        published: input.published,
        details: input.details,
        analogy: input.analogy ?? Prisma.JsonNull,
        tags: { connect: await connectTags(tx, input.tags) },
        prerequisites: { connect: input.prerequisites.map((slug) => ({ techId_slug: { techId: tech.id, slug } })) },
        related: { connect: input.related.map((slug) => ({ techId_slug: { techId: tech.id, slug } })) },
        questions: { create: withPosition(input.questions) },
        snippets: { create: withPosition(input.snippets) },
        resources: { create: withPosition(input.resources) },
        practiceItems: { create: withPosition(input.practice) },
      },
      include: topicInclude,
    });
  }, { maxWait: 15_000, timeout: 15_000 });
}

export async function updateTopic(techSlug: string, topicSlug: string, input: UpdateTopicInput) {
  input = sanitizeTopicRichText(input);
  return prisma.$transaction(async (tx) => {
    const sourceTech = await tx.tech.findUniqueOrThrow({ where: { slug: techSlug } });
    const existing = await tx.topic.findUniqueOrThrow({
      where: { techId_slug: { techId: sourceTech.id, slug: topicSlug } },
      select: { id: true },
    });
    const targetTech = input.techSlug
      ? await tx.tech.findUniqueOrThrow({ where: { slug: input.techSlug } })
      : sourceTech;

    return tx.topic.update({
      where: { id: existing.id },
      data: {
        techId: targetTech.id,
        slug: input.slug,
        title: input.title,
        summary: input.summary,
        difficulty: input.difficulty,
        position: input.position,
        published: input.published,
        details: input.details,
        analogy: input.analogy === undefined ? undefined : (input.analogy ?? Prisma.JsonNull),
        tags: input.tags ? { set: await connectTags(tx, input.tags) } : undefined,
        prerequisites: input.prerequisites
          ? { set: input.prerequisites.map((slug) => ({ techId_slug: { techId: targetTech.id, slug } })) }
          : undefined,
        related: input.related
          ? { set: input.related.map((slug) => ({ techId_slug: { techId: targetTech.id, slug } })) }
          : undefined,
        questions: input.questions
          ? { deleteMany: {}, create: withPosition(input.questions) }
          : undefined,
        snippets: input.snippets
          ? { deleteMany: {}, create: withPosition(input.snippets) }
          : undefined,
        resources: input.resources
          ? { deleteMany: {}, create: withPosition(input.resources) }
          : undefined,
        practiceItems: input.practice
          ? { deleteMany: {}, create: withPosition(input.practice) }
          : undefined,
      },
      include: topicInclude,
    });
  }, { maxWait: 15_000, timeout: 15_000 });
}
