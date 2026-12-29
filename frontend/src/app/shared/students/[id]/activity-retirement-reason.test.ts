import { validateRetirementReason } from "./activity-retirement-reason";

it("acepta motivo vacío y hasta 500 valores escalares Unicode", () => {
  expect(validateRetirementReason("")).toEqual({ valid: true, count: 0 });
  expect(validateRetirementReason("a".repeat(500))).toEqual({ valid: true, count: 500 });
  expect(validateRetirementReason("😀".repeat(500))).toEqual({ valid: true, count: 500 });
  expect(validateRetirementReason("e\u0301".repeat(250))).toEqual({ valid: true, count: 500 });
});

it("rechaza más de 500 valores sin truncar", () => {
  expect(validateRetirementReason("a".repeat(501))).toEqual({ valid: false, count: 501 });
  expect(validateRetirementReason("😀".repeat(501))).toEqual({ valid: false, count: 501 });
  expect(validateRetirementReason("e\u0301".repeat(251))).toEqual({ valid: false, count: 502 });
});

it("rechaza pares sustitutos incompletos", () => {
  expect(validateRetirementReason(String.fromCharCode(0xd800)).valid).toBe(false);
  expect(validateRetirementReason(String.fromCharCode(0xdc00)).valid).toBe(false);
  expect(validateRetirementReason(`a${String.fromCharCode(0xd800)}b`).valid).toBe(false);
});
