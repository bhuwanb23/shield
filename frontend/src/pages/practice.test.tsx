import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import PracticePage from "./PracticePage";

function renderPage() {
  return render(
    <MemoryRouter>
      <PracticePage />
    </MemoryRouter>,
  );
}

describe("PracticePage", () => {
  it("lists all three fake-chat stories", () => {
    renderPage();
    expect(screen.getByText("The Fake Job")).toBeInTheDocument();
    expect(screen.getByText("The Gift Card Prize")).toBeInTheDocument();
    expect(screen.getByText("The Fake Bank Message")).toBeInTheDocument();
    expect(screen.getByText(/safe practice game/i)).toBeInTheDocument();
    expect(screen.getByText(/Nothing you pick here is saved/i)).toBeInTheDocument();
  });

  it("shows safe feedback and reason when a safe reply is picked", async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getAllByRole("button", { name: /start practice/i })[0] as HTMLElement);

    expect(screen.getByText(/earn \$50 a day/i)).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: /Who is your company/i }),
    );

    expect(screen.getByText("Safe reply")).toBeInTheDocument();
    expect(screen.getByText(/You asked who they are/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /next message/i })).toBeInTheDocument();
  });

  it("shows a risky warning when an unsafe reply is picked", async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getAllByRole("button", { name: /start practice/i })[0] as HTMLElement);
    await user.click(
      screen.getByRole("button", { name: /where do I sign up/i }),
    );

    expect(screen.getByText("Risky reply")).toBeInTheDocument();
    expect(screen.getByText(/Real employers do not pay you just to like videos/i)).toBeInTheDocument();
  });

  it("shows the score card after the last moment of a story", async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getAllByRole("button", { name: /start practice/i })[0] as HTMLElement);

    await user.click(screen.getByRole("button", { name: /Who is your company/i }));
    await user.click(screen.getByRole("button", { name: /next message/i }));

    await user.click(screen.getByRole("button", { name: /A fee to get paid/i }));
    await user.click(screen.getByRole("button", { name: /next message/i }));

    await user.click(screen.getByRole("button", { name: /Pressure means scam/i }));
    await user.click(screen.getByRole("button", { name: /see my score/i }));

    expect(screen.getByText("Your score card")).toBeInTheDocument();
    expect(screen.getByText("Scam-proof. You spotted every trap.")).toBeInTheDocument();
    expect(screen.getAllByText(/Real jobs never ask you to pay first/i).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: /try this story again/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /now try a real scan/i })).toBeInTheDocument();
  });
});
