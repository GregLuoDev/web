import { QuestionEditor } from "@/components/QuestionEditor";

export default async function NewQuestionPage({
  searchParams,
}: {
  searchParams: Promise<{ duplicate?: string | string[] }>;
}) {
  const { duplicate } = await searchParams;
  const duplicateId =
    typeof duplicate === "string" ? Number(duplicate) : undefined;
  const duplicateQuestionId =
    duplicateId !== undefined &&
    Number.isSafeInteger(duplicateId) &&
    duplicateId > 0
      ? duplicateId
      : undefined;

  return <QuestionEditor duplicateQuestionId={duplicateQuestionId} />;
}
