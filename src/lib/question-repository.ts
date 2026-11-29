import type { Question, QuestionInput, QuestionListResponse } from "@shared/types/question";

export interface QuestionRepository {
  list(): Promise<QuestionListResponse>;
  getById(id: number): Promise<Question | null>;
  create(input: QuestionInput): Promise<Question>;
  update(id: number, input: QuestionInput): Promise<Question | null>;
  delete(id: number): Promise<boolean>;
  healthCheck(): Promise<void>;
}
