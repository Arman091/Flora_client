import { addTwoNumbers } from "./addTwoNumbers";

describe("addTwoNumbers", () => {
  it("adds two positive numbers", () => {
    expect(addTwoNumbers(2, 3)).toBe(5);
  });

  it("adds two negative numbers", () => {
    expect(addTwoNumbers(-1, -1)).toBe(-2);
  });

  it("adds a positive and a negative number", () => {
    expect(addTwoNumbers(10, -5)).toBe(5);
  });
});
