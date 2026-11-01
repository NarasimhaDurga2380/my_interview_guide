import { requireUser } from "@/lib/api/auth";
import { enhanceLearningNotes } from "@/lib/api/ai";
import { handleError, ok } from "@/lib/api/responses";
import { enhanceLearningNotesSchema } from "@/lib/api/schemas";

export async function POST(request: Request) {
  try {
    await requireUser();
    const input = enhanceLearningNotesSchema.parse(await request.json());
    return ok(await enhanceLearningNotes(input));
  } catch (error) {
    return handleError(error);
  }
}
