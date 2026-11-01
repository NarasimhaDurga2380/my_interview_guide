import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/api/auth";
import { handleError, fail, ok } from "@/lib/api/responses";
import { learningEntrySchema } from "@/lib/api/schemas";
import { markdownToRichText } from "@/lib/rich-text";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    const userId = await requireUser();
    const { id } = await params;
    const entry = await prisma.learningEntry.findFirst({ where: { id, userId } });
    if (!entry) return fail("Learning entry not found", 404);
    return ok({ ...entry, notes: markdownToRichText(entry.notes) });
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(request: Request, { params }: Context) {
  try {
    const userId = await requireUser();
    const { id } = await params;
    const input = learningEntrySchema.parse(await request.json());
    const result = await prisma.learningEntry.updateMany({
      where: { id, userId },
      data: {
        ...input,
        notes: markdownToRichText(input.notes),
        learningDate: new Date(`${input.learningDate}T00:00:00.000Z`),
      },
    });

    if (result.count === 0) return fail("Learning entry not found", 404);
    const entry = await prisma.learningEntry.findFirstOrThrow({ where: { id, userId } });
    return ok({ ...entry, notes: markdownToRichText(entry.notes) });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const userId = await requireUser();
    const { id } = await params;
    const result = await prisma.learningEntry.deleteMany({ where: { id, userId } });
    if (result.count === 0) return fail("Learning entry not found", 404);
    return new Response(null, { status: 204 });
  } catch (error) {
    return handleError(error);
  }
}
