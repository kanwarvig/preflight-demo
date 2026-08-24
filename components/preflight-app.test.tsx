import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { PreflightApp } from "@/components/preflight-app";

afterEach(cleanup);

describe("PreflightApp browser surface", () => {
  it("explains the evidence boundary before upload", () => {
    render(<PreflightApp />);
    expect(screen.getByRole("heading", { name: /evidence-backed preflight/i })).toBeInTheDocument();
    expect(screen.getByText("Observed + computed")).toBeInTheDocument();
    expect(screen.getByText("Filename + source review")).toBeInTheDocument();
    expect(screen.getByText("Screening + BioRender concept")).toBeInTheDocument();
    expect(screen.getByText("Primary-source profile")).toBeInTheDocument();
    expect(screen.getByTestId("guided-preexport")).toHaveTextContent("Pre-export concept · Mock");
    expect(screen.getByText("Not a live BioRender connection")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /see the 10-second catch/i })).toBeInTheDocument();
  });

  it("opens the file chooser from the visible action", () => {
    render(<PreflightApp />);
    const input = screen.getByLabelText("Choose scientific figure images") as HTMLInputElement;
    let clicked = false;
    input.click = () => { clicked = true; };
    fireEvent.click(screen.getByRole("button", { name: /choose files/i }));
    expect(clicked).toBe(true);
  });
});
