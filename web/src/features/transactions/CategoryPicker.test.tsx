import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CategoryPicker } from "./CategoryPicker";

const options = [
  { value: "c1", label: "Food" },
  { value: "c2", label: "Rent" },
  { value: "c3", label: "Fun" },
];

describe("CategoryPicker", () => {
  it("renders one radio per category in a labelled group", () => {
    render(<CategoryPicker options={options} value={null} onChange={() => {}} />);
    const group = screen.getByRole("radiogroup", { name: "Category" });
    expect(group).toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(3);
    expect(screen.getByRole("radio", { name: "Food" })).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("radio", { name: "Rent" })).toHaveAttribute("tabindex", "-1");
  });

  it("selects on click", () => {
    const onChange = vi.fn();
    render(<CategoryPicker options={options} value="c2" onChange={onChange} />);
    expect(screen.getByRole("radio", { name: "Rent" })).toHaveAttribute("aria-checked", "true");
    fireEvent.click(screen.getByRole("radio", { name: "Fun" }));
    expect(onChange).toHaveBeenCalledWith("c3");
  });

  it("moves selection and focus with arrow, Home and End keys", () => {
    const onChange = vi.fn();
    render(<CategoryPicker options={options} value="c1" onChange={onChange} />);
    const group = screen.getByRole("radiogroup", { name: "Category" });
    fireEvent.keyDown(group, { key: "ArrowRight" });
    expect(onChange).toHaveBeenLastCalledWith("c2");
    expect(screen.getByRole("radio", { name: "Rent" })).toHaveFocus();
    fireEvent.keyDown(group, { key: "ArrowLeft" });
    expect(onChange).toHaveBeenLastCalledWith("c3");
    fireEvent.keyDown(group, { key: "End" });
    expect(onChange).toHaveBeenLastCalledWith("c3");
    fireEvent.keyDown(group, { key: "Home" });
    expect(onChange).toHaveBeenLastCalledWith("c1");
  });

  it("starts arrow keys from the ends when nothing is selected", () => {
    const onChange = vi.fn();
    render(<CategoryPicker options={options} value={null} onChange={onChange} />);
    const group = screen.getByRole("radiogroup", { name: "Category" });
    fireEvent.keyDown(group, { key: "ArrowRight" });
    expect(onChange).toHaveBeenLastCalledWith("c1");
    fireEvent.keyDown(group, { key: "ArrowLeft" });
    expect(onChange).toHaveBeenLastCalledWith("c3");
  });

  it("says so when there are no categories", () => {
    render(<CategoryPicker options={[]} value={null} onChange={() => {}} />);
    expect(screen.getByText("No categories yet.")).toBeInTheDocument();
  });
});
