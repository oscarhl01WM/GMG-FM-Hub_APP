import { hasValidPasswordLength } from "./password-length";

it.each([
  ["A1" + "😀".repeat(5), false],
  ["A1" + "😀".repeat(6), true],
  ["A1" + "😀".repeat(126), true],
  ["A1" + "😀".repeat(127), false],
])("valida la longitud Unicode de la contraseña", (password, valid) => {
  expect(hasValidPasswordLength(password)).toBe(valid);
});
