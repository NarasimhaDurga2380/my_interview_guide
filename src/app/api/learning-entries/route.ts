import { prisma } from "@/lib/db";
import { handleError, ok } from "@/lib/api/responses";
import { requireUser } from "@/lib/api/auth";
import { learningDateSchema, learningEntrySchema } from "@/lib/api/schemas";
import { markdownToRichText } from "@/lib/rich-text";

export async function GET(request: Request) {
  try {
    const userId = await requireUser();
    const dateParam = new URL(request.url).searchParams.get("date");
    const date = dateParam === "all" ? "all" : learningDateSchema.parse(dateParam);
    const entries = await prisma.learningEntry.findMany({
      where: {
        userId,
        ...(date === "all" ? {} : { learningDate: new Date(`${date}T00:00:00.000Z`) }),
      },
      orderBy: date === "all" ? [{ learningDate: "desc" }, { createdAt: "asc" }] : { createdAt: "asc" },
    });

    return ok(entries.map((entry) => ({ ...entry, notes: markdownToRichText(entry.notes) })));
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    const userId = await requireUser();
    const input = learningEntrySchema.parse(await request.json());
    const entry = await prisma.learningEntry.create({
      data: {
        ...input,
        notes: markdownToRichText(input.notes),
        userId,
        learningDate: new Date(`${input.learningDate}T00:00:00.000Z`),
      },
    });

    return ok(entry, 201);
  } catch (error) {
    return handleError(error);
  }
}
