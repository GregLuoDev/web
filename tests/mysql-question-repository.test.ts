// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

const { createPool, query } = vi.hoisted(() => {
  const query = vi.fn().mockResolvedValue([[], []]);
  const createPool = vi.fn(() => ({ query }));
  return { createPool, query };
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
});
