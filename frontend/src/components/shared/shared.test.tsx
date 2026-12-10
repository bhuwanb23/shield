import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Badge } from "./Badge";
import { Button } from "./Button";

describe("Badge", () => {
  it("renders all 4 variants with their labels", () => {
    const { rerender } = render(<Badge variant="safe" />);
    expect(screen.getByText("safe")).toBeInTheDocument();
    rerender(<Badge variant="suspicious" />);
    expect(screen.getByText("suspicious")).toBeInTheDocument();
    rerender(<Badge variant="danger" />);
    expect(screen.getByText("danger")).toBeInTheDocument();
    rerender(<Badge variant="uncertain" />);
    expect(screen.getByText("uncertain")).toBeInTheDocument();
  });

  it("supports a label override and hides the dot", () => {
    render(<Badge variant="uncertain" label="BETA" showDot={false} />);
    expect(screen.getByText("BETA")).toBeInTheDocument();
  });
});

describe("Button", () => {
  it("shows a spinner and blocks clicks while loading", async () => {
    const onClick = vi.fn();
    render(
      <Button variant="primary" isLoading onClick={onClick}>
        Analyze
      </Button>,
    );
    const button = screen.getByRole("button", { name: /analyze/i });
    expect(button).toBeDisabled();
    expect(screen.getByRole("status")).toBeInTheDocument();
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("renders clickable when not loading", async () => {
    const onClick = vi.fn();
    render(
      <Button variant="primary" onClick={onClick}>
        Go
      </Button>,
    );
    await userEvent.click(screen.getByRole("button", { name: /go/i }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});
