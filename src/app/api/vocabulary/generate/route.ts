import { generateVocabulary } from "@/lib/api/ai";
import { requireUser } from "@/lib/api/auth";
import { handleError, ok } from "@/lib/api/responses";
import { generateVocabularySchema } from "@/lib/api/schemas";

export async function POST(request: Request) {
  try {
    await requireUser();
    const input = generateVocabularySchema.parse(await request.json());
    return ok(await generateVocabulary(input));
  } catch (error) {
    return handleError(error);
  }
}
