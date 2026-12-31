import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/api/auth";
import { handleError, ok } from "@/lib/api/responses";
import { learningDateSchema, vocabularyEntrySchema } from "@/lib/api/schemas";

export async function GET(request: Request) {
  try {
    const userId = await requireUser();
    const dateParam = new URL(request.url).searchParams.get("date");
    const date = dateParam === "all" ? "all" : learningDateSchema.parse(dateParam);
    const entries = await prisma.vocabularyEntry.findMany({
      where: {
        userId,
        ...(date === "all" ? {} : { learningDate: new Date(`${date}T00:00:00.000Z`) }),
      },
      orderBy: date === "all" ? [{ learningDate: "desc" }, { createdAt: "asc" }] : { createdAt: "asc" },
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
        field: input.field ?? null,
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
