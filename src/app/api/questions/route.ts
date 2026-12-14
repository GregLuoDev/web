import { questionInputSchema } from "@/lib/question-schemas";
import { errorResponse, readJsonBody } from "@/lib/errors";
import { validateEmbeddedImages } from "@/lib/image-validation";
import { getQuestionRepository } from "@/lib/question-services";

export async function GET(): Promise<Response> {
  try {
    const result = await getQuestionRepository().list();
    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body = await readJsonBody(request);
    const parsed = questionInputSchema.safeParse(body);
    if (!parsed.success) return errorResponse(parsed.error);
    validateEmbeddedImages([
      parsed.data.content,
      parsed.data.answerA,
      parsed.data.answerB,
      parsed.data.answerC,
      parsed.data.answerD,
      parsed.data.answerE,
      parsed.data.note,
    ]);
    const question = await getQuestionRepository().create(parsed.data);
    return Response.json({ question }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
