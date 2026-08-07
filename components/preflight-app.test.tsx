import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { PreflightApp } from "@/components/preflight-app";

afterEach(cleanup);

describe("PreflightApp browser surface", () => {
  it("explains the evidence boundary before upload", () => {
    render(<PreflightApp />);
    expect(screen.getByRole("heading", { name: /submission-ready plan/i })).toBeInTheDocument();
    expect(screen.getByText("Export-derived")).toBeInTheDocument();
    expect(screen.getByText("Source-artwork only")).toBeInTheDocument();
    expect(screen.getByText("BioRender concept")).toBeInTheDocument();
    expect(screen.getByText("Primary-source verified")).toBeInTheDocument();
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
