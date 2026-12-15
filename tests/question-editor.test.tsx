import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { afterEach, describe, expect, it, vi } from "vitest";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

vi.mock("@/api", () => ({
  api: {
    listQuestions: vi.fn(),
    getQuestion: vi.fn(),
    createQuestion: vi.fn(),
    updateQuestion: vi.fn(),
    deleteQuestion: vi.fn(),
  },
}));

import { api } from "@/api";
import { QuestionEditor } from "@/components/QuestionEditor";
import { makeStore } from "@/store/store";
import type { Question } from "@/types/question";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("QuestionEditor", () => {
  it("creates a new question from the selected duplicate source", async () => {
    const sourceQuestion: Question = {
      id: 21,
      subject: "Math",
      content: "What is 2 + 2?",
      answerA: "4",
      answerB: "3",
      answerC: "",
      answerD: "",
      answerE: "",
      correctAnswer: "A",
      updateAt: "2026-12-14 22:00",
      note: "Original note",
    };
    const duplicateQuestion: Question = { ...sourceQuestion, id: 22 };
    const incompleteSourceQuestion = { ...sourceQuestion };
    Reflect.deleteProperty(incompleteSourceQuestion, "answerE");
    vi.mocked(api.getQuestion).mockResolvedValue(incompleteSourceQuestion);
    vi.mocked(api.createQuestion).mockResolvedValue(duplicateQuestion);
    vi.mocked(api.listQuestions).mockResolvedValue({
      items: [sourceQuestion, duplicateQuestion],
      total: 2,
    });

    render(
      <Provider store={makeStore()}>
        <QuestionEditor duplicateQuestionId={sourceQuestion.id} />
      </Provider>,
    );

    await waitFor(() => {
      expect(
        screen.getByRole("textbox", { name: /Question content/ }),
      ).toHaveValue(sourceQuestion.content);
    });
    const correctAnswerCheckbox = screen.getByRole("checkbox", {
      name: "Correct answer A",
    });
    expect(correctAnswerCheckbox).toBeChecked();
    expect(correctAnswerCheckbox.closest(".answer-option")).toHaveClass(
      "answer-option--correct",
    );
    expect(api.getQuestion).toHaveBeenCalledWith(sourceQuestion.id);
    fireEvent.click(screen.getByRole("button", { name: "Create Question" }));

    await waitFor(() => {
      expect(api.createQuestion).toHaveBeenCalledWith({
        subject: sourceQuestion.subject,
        content: sourceQuestion.content,
        answerA: sourceQuestion.answerA,
        answerB: sourceQuestion.answerB,
        answerC: sourceQuestion.answerC,
        answerD: sourceQuestion.answerD,
        answerE: sourceQuestion.answerE,
        correctAnswer: sourceQuestion.correctAnswer,
        note: sourceQuestion.note,
      });
    });
    expect(api.updateQuestion).not.toHaveBeenCalled();
  });

  it("refreshes the question list after creating a question", async () => {
    const savedQuestion: Question = {
      id: 1042,
      subject: "Math",
      content: "What is 2 + 2?",
      answerA: "4",
      answerB: "",
      answerC: "",
      answerD: "",
      answerE: "5",
      correctAnswer: "E",
      updateAt: "2026-12-14 22:00",
      note: "",
    };
    vi.mocked(api.createQuestion).mockResolvedValue(savedQuestion);
    vi.mocked(api.listQuestions).mockResolvedValue({
      items: [savedQuestion],
      total: 1,
    });
    const store = makeStore();

    render(
      <Provider store={store}>
        <QuestionEditor />
      </Provider>,
    );

    expect(
      screen
        .getByRole("link", { name: /Back to Questions/ })
        .closest(".editor-actions"),
    ).not.toBeNull();

    fireEvent.change(screen.getByRole("textbox", { name: /Question content/ }), {
      target: { value: savedQuestion.content },
    });
    fireEvent.change(screen.getByRole("textbox", { name: /Answer A/ }), {
      target: { value: savedQuestion.answerA },
    });
    fireEvent.change(screen.getByRole("textbox", { name: /Answer E/ }), {
      target: { value: savedQuestion.answerE },
    });
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Correct answer E" }),
    );
    const correctAnswerCheckbox = screen.getByRole("checkbox", {
      name: "Correct answer E",
    });
    expect(correctAnswerCheckbox).toBeChecked();
    expect(correctAnswerCheckbox.closest(".answer-option")).toHaveClass(
      "answer-option--correct",
    );
    fireEvent.click(screen.getByRole("button", { name: "Create Question" }));

    await waitFor(() => {
      expect(push).toHaveBeenCalledWith("/");
    });
    expect(api.createQuestion).toHaveBeenCalledWith(
      expect.objectContaining({ subject: "Math" }),
    );
    expect(api.listQuestions).toHaveBeenCalledTimes(1);
    expect(store.getState().questions.items).toEqual([savedQuestion]);
  });
});
