import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/api/auth";
import { fail, handleError, ok } from "@/lib/api/responses";
import { vocabularyEntrySchema } from "@/lib/api/schemas";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    const userId = await requireUser();
    const { id } = await params;
    const entry = await prisma.vocabularyEntry.findFirst({ where: { id, userId } });
    if (!entry) return fail("Vocabulary entry not found", 404);
    return ok(entry);
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(request: Request, { params }: Context) {
  try {
    const userId = await requireUser();
    const { id } = await params;
    const input = vocabularyEntrySchema.parse(await request.json());
    const result = await prisma.vocabularyEntry.updateMany({
      where: { id, userId },
      data: {
        ...input,
        field: input.field ?? null,
        ownExample: input.ownExample ?? null,
        learningDate: new Date(`${input.learningDate}T00:00:00.000Z`),
      },
    });

    if (result.count === 0) return fail("Vocabulary entry not found", 404);
    const entry = await prisma.vocabularyEntry.findFirstOrThrow({ where: { id, userId } });
    return ok(entry);
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const userId = await requireUser();
    const { id } = await params;
    const result = await prisma.vocabularyEntry.deleteMany({ where: { id, userId } });
    if (result.count === 0) return fail("Vocabulary entry not found", 404);
    return new Response(null, { status: 204 });
  } catch (error) {
    return handleError(error);
  }
}
