export type CorrectAnswer = "A" | "B" | "C" | "D" | "E";

export interface Question {
  id: number;
  subject: string;
  content: string;
  answerA: string;
  answerB: string;
  answerC: string;
  answerD: string;
  answerE: string;
  correctAnswer: CorrectAnswer;
  updateAt: string;
  note: string;
}

export interface QuestionInput {
  subject: string;
  content: string;
  answerA: string;
  answerB: string;
  answerC: string;
  answerD: string;
  answerE: string;
  correctAnswer: CorrectAnswer;
  note: string;
}

export interface QuestionListResponse {
  items: Question[];
  total: number;
}
