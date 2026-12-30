import { parseNumericValue } from "./numeric-value";

it.each([["0", 0], ["-12.345", -12.345], ["1e4", 10000], ["1.2300", 1.23]] as const)(
  "conserva el valor numérico %s", (input, expected) => {
    expect(parseNumericValue(input)).toEqual({ valid: true, value: expected });
  });

it.each(["9007199254740993", "1.00000000000000001", "1e999", "texto"])(
  "rechaza %s si no puede conservarse exactamente", input => {
    expect(parseNumericValue(input)).toEqual({ valid: false });
  });

it("permite dejar sin capturar un campo opcional", () => {
  expect(parseNumericValue("")).toEqual({ valid: true, value: null });
});
