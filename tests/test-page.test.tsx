import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { afterEach, describe, expect, it, vi } from "vitest";
import TestPage from "@/app/test/page";
import { api } from "@/api";
import { fetchQuestions } from "@/store/questionsSlice";
import { makeStore } from "@/store/store";
import type { Question } from "@/types/question";

vi.mock("@/api", () => ({
  api: {
    listQuestions: vi.fn(),
  },
}));

const question: Question = {
  id: 1,
  subject: "Science",
  content: "Which choice is correct?",
  answerA: "Correct choice",
  answerB: "Choice B",
  answerC: "Choice C",
  answerD: "Choice D",
  correctAnswer: "A",
  updateAt: "2026-11-29",
  note: "",
};

const nextQuestion: Question = {
  ...question,
  id: 2,
  content: "Which choice comes next?",
};

async function renderTestPage(questions: Question[]) {
  vi.mocked(api.listQuestions).mockResolvedValue({
    items: questions,
    total: questions.length,
  });
  const store = makeStore();
  await store.dispatch(fetchQuestions());
  return render(
    <Provider store={store}>
      <TestPage />
    </Provider>,
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("TestPage", () => {
  it("checks the selected choice against the correct answer after shuffling", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    await renderTestPage([question]);

    const correctChoice = await screen.findByRole("button", {
      name: "D. Correct choice",
    });
    fireEvent.click(correctChoice);
    fireEvent.click(screen.getByRole("button", { name: "Submit answer" }));

    expect(await screen.findByText("Correct!")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeInTheDocument();
  });

  it("shows an empty state when there are no questions", async () => {
    await renderTestPage([]);

    expect(
      await screen.findByText("There are no questions available to test."),
    ).toBeInTheDocument();
  });

  it("moves to another question when Next is clicked", async () => {
    await renderTestPage([question, nextQuestion]);

    const firstQuestion = await screen.findByRole("heading", {
      name: /Which choice is correct\?|Which choice comes next\?/,
    });
    const initialContent = firstQuestion.textContent;

    fireEvent.click(screen.getByRole("button", { name: /^A\./ }));
    fireEvent.click(screen.getByRole("button", { name: "Submit answer" }));
    fireEvent.click(await screen.findByRole("button", { name: "Next" }));

    expect(await screen.findByRole("heading", { level: 2 })).not.toHaveTextContent(
      initialContent ?? "",
    );
    expect(screen.getByRole("button", { name: "Submit answer" })).toBeDisabled();
  });
});
