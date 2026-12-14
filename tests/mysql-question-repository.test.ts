// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

const { createPool, execute, query } = vi.hoisted(() => {
  const query = vi.fn().mockResolvedValue([[], []]);
  const execute = vi.fn();
  const createPool = vi.fn(() => ({ query, execute }));
  return { createPool, execute, query };
});

vi.mock("mysql2/promise", () => ({
  default: { createPool },
}));

describe("MySqlQuestionRepository", () => {
  const originalDatabaseSsl = process.env.DATABASE_SSL;

  afterEach(() => {
    if (originalDatabaseSsl === undefined) {
      delete process.env.DATABASE_SSL;
    } else {
      process.env.DATABASE_SSL = originalDatabaseSsl;
    }
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("uses verified TLS when DATABASE_SSL is enabled", async () => {
    process.env.DATABASE_SSL = "true";
    const { MySqlQuestionRepository } = await import(
      "@/lib/mysql-question-repository"
    );

    await new MySqlQuestionRepository().healthCheck();

    expect(createPool).toHaveBeenCalledWith(
      expect.objectContaining({
        ssl: { rejectUnauthorized: true },
      }),
    );
    expect(query).toHaveBeenCalledWith("SELECT 1");
  });

  it("persists and reads answer E", async () => {
    const input = {
      subject: "Math",
      content: "What is 2 + 2?",
      answerA: "1",
      answerB: "2",
      answerC: "3",
      answerD: "5",
      answerE: "4",
      correctAnswer: "E" as const,
      note: "",
    };
    const row = {
      id: 7,
      ...input,
      answerA: input.answerA,
      answerB: input.answerB,
      answerC: input.answerC,
      answerD: input.answerD,
      answerE: input.answerE,
      updateAt: "2026-12-14 22:00",
    };
    execute.mockResolvedValueOnce([{ insertId: row.id }, []]);
    query.mockResolvedValueOnce([[row], []]);
    const { MySqlQuestionRepository } = await import(
      "@/lib/mysql-question-repository"
    );

    const saved = await new MySqlQuestionRepository().create(input);

    expect(execute).toHaveBeenCalledWith(
      expect.stringContaining("answer_e"),
      [
        input.subject,
        input.content,
        input.answerA,
        input.answerB,
        input.answerC,
        input.answerD,
        input.answerE,
        input.correctAnswer,
        input.note,
      ],
    );
    expect(saved.answerE).toBe("4");
    expect(saved.correctAnswer).toBe("E");
  });
});
