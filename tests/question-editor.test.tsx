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
  it("refreshes the question list after creating a question", async () => {
    const savedQuestion: Question = {
      id: 1042,
      subject: "Math",
      content: "What is 2 + 2?",
      answerA: "4",
      answerB: "",
      answerC: "",
      answerD: "",
      correctAnswer: "A",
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

    fireEvent.change(screen.getByRole("textbox", { name: /Question content/ }), {
      target: { value: savedQuestion.content },
    });
    fireEvent.change(screen.getByRole("textbox", { name: /Answer A/ }), {
      target: { value: savedQuestion.answerA },
    });
    fireEvent.change(screen.getByRole("combobox", { name: /Correct answer/ }), {
      target: { value: savedQuestion.correctAnswer },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create Question" }));

    await waitFor(() => {
      expect(push).toHaveBeenCalledWith("/");
    });
    expect(api.listQuestions).toHaveBeenCalledTimes(1);
    expect(store.getState().questions.items).toEqual([savedQuestion]);
  });
});
