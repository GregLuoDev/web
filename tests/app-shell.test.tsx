import { cleanup, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { afterEach, describe, expect, it, vi } from "vitest";

const { mockUsePathname } = vi.hoisted(() => ({
  mockUsePathname: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: mockUsePathname,
}));

vi.mock("@/api", () => ({
  api: {
    listQuestions: vi.fn(),
  },
}));

import { api } from "@/api";
import { AppShell } from "@/components/AppShell";
import { makeStore } from "@/store/store";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("AppShell", () => {
  it("hides the app bar on the test route", () => {
    mockUsePathname.mockReturnValue("/test");
    vi.mocked(api.listQuestions).mockResolvedValue({ items: [], total: 0 });

    render(
      <Provider store={makeStore()}>
        <AppShell>
          <div>Test page content</div>
        </AppShell>
      </Provider>,
    );

    expect(screen.queryByText("Exam Question Bank")).not.toBeInTheDocument();
    expect(screen.getByText("Test page content")).toBeInTheDocument();
  });

  it("keeps the app bar on other routes", () => {
    mockUsePathname.mockReturnValue("/");
    vi.mocked(api.listQuestions).mockResolvedValue({ items: [], total: 0 });

    render(
      <Provider store={makeStore()}>
        <AppShell>
          <div>Questions page content</div>
        </AppShell>
      </Provider>,
    );

    expect(screen.getByText("Exam Question Bank")).toBeInTheDocument();
  });
});
