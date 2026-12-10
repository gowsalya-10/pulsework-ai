import { expect, test } from "@jest/globals";
import sum from "../../sum.js";

test.each([
    [1, 2, 3],
    [3, 4, 7],
    [-2, 5, 3],
    [0, 9, 9],
    [1.5, 2.25, 3.75],
])("adds %s + %s to equal %s", (a, b, expected) => {
    expect(sum(a, b)).toBe(expected);
});
