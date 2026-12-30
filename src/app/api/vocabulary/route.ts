import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/api/auth";
import { handleError, ok } from "@/lib/api/responses";
import { learningDateSchema, vocabularyEntrySchema } from "@/lib/api/schemas";

export async function GET(request: Request) {
  try {
    const userId = await requireUser();
    const date = learningDateSchema.parse(new URL(request.url).searchParams.get("date"));
    const entries = await prisma.vocabularyEntry.findMany({
      where: { userId, learningDate: new Date(`${date}T00:00:00.000Z`) },
      orderBy: { createdAt: "asc" },
    });

    return ok(entries);
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    const userId = await requireUser();
    const input = vocabularyEntrySchema.parse(await request.json());
    const entry = await prisma.vocabularyEntry.create({
      data: {
        ...input,
        ownExample: input.ownExample ?? null,
        userId,
        learningDate: new Date(`${input.learningDate}T00:00:00.000Z`),
      },
    });

    return ok(entry, 201);
  } catch (error) {
    return handleError(error);
  }
}
