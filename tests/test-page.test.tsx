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
    deleteQuestion: vi.fn(),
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
  answerE: "Choice E",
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
      name: "E. Correct choice",
    });
    fireEvent.click(correctChoice);
    fireEvent.click(screen.getByRole("button", { name: "Submit answer" }));

    expect(await screen.findByText("Correct!")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeInTheDocument();
  });

  it("only shows answers with non-empty text", async () => {
    await renderTestPage([
      {
        ...question,
        answerB: "",
        answerC: "   ",
        answerD: "Visible choice",
        answerE: "",
      },
    ]);

    const choices = screen
      .getAllByRole("button")
      .filter((button) => button.hasAttribute("aria-pressed"));

    expect(choices).toHaveLength(2);
    expect(choices.map((button) => button.textContent)).toEqual(
      expect.arrayContaining(["Correct choice", "Visible choice"]),
    );
  });

  it("shows an empty state when there are no questions", async () => {
    await renderTestPage([]);

    expect(
      await screen.findByText("There are no questions available to test."),
    ).toBeInTheDocument();
  });

  it("renders pasted image markdown in a question", async () => {
    await renderTestPage([
      {
        ...question,
        content: "Identify this: ![Cell diagram](data:image/png;base64,aGVsbG8=)",
      },
    ]);

    expect(
      await screen.findByRole("img", { name: "Cell diagram" }),
    ).toHaveAttribute("src", "data:image/png;base64,aGVsbG8=");
  });

  it("shows and hides the current question note on demand", async () => {
    await renderTestPage([{ ...question, note: "Review this explanation." }]);

    expect(screen.queryByText("Review this explanation.")).not.toBeInTheDocument();
    fireEvent.click(await screen.findByRole("button", { name: "Show note" }));
    expect(screen.getByText("Review this explanation.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Hide note" }));
    expect(screen.queryByText("Review this explanation.")).not.toBeInTheDocument();
  });

  it("deletes the current question after confirmation", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    vi.mocked(api.deleteQuestion).mockResolvedValue({ success: true });
    await renderTestPage([question]);

    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(await screen.findByText("There are no questions available to test.")).toBeInTheDocument();
    expect(api.deleteQuestion).toHaveBeenCalledWith(question.id);
  });

  it("keeps answers matched to each question after deleting one", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    vi.spyOn(window, "confirm").mockReturnValue(true);
    vi.mocked(api.deleteQuestion).mockResolvedValue({ success: true });
    const deletedQuestion: Question = {
      ...nextQuestion,
      answerA: "Deleted answer A",
      answerB: "Deleted answer B",
      answerC: "Deleted answer C",
      answerD: "Deleted answer D",
      answerE: "Deleted answer E",
    };
    await renderTestPage([question, deletedQuestion]);

    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(await screen.findByRole("heading", { level: 2 })).toHaveTextContent(
      question.content,
    );
    const answerChoices = screen
      .getAllByRole("button")
      .filter((button) => button.hasAttribute("aria-pressed"));
    expect(answerChoices.map((button) => button.textContent)).toEqual(
      expect.arrayContaining([
        question.answerA,
        question.answerB,
        question.answerC,
        question.answerD,
        question.answerE,
      ]),
    );
    expect(answerChoices.map((button) => button.textContent)).not.toContain(
      deletedQuestion.answerA,
    );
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

  it("returns to the previous question when Previous is clicked", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    await renderTestPage([question, nextQuestion]);

    expect(await screen.findByRole("heading", { level: 2 })).toHaveTextContent(
      nextQuestion.content,
    );
    fireEvent.click(screen.getByRole("button", { name: "Previous" }));

    expect(await screen.findByRole("heading", { level: 2 })).toHaveTextContent(
      question.content,
    );
    expect(screen.getByRole("button", { name: "Submit answer" })).toBeDisabled();
  });
});
