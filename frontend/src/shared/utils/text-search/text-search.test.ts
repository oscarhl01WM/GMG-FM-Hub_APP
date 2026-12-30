import { containsSearch } from "./text-search";

it.each([
  ["María Fernández", "MARIA", true],
  ["Maria Fernandez", "FERNÁNDEZ", true],
  ["Formacio\u0301n técnica", "formación TECNICA", true],
  ["Año lectivo", "AÑO", true],
  ["Año lectivo", "ano", false],
  ["nino", "niño", false],
  ["pingüino", "PINGUINO", true],
])("compara %s y %s sin tildes y conserva ñ", (value, search, expected) => {
  expect(containsSearch(value, search)).toBe(expected);
});
