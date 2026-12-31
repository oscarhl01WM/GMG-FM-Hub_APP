import { entryGuidance, unknownOutcomeNotice, assignmentErrorMessage } from "./activity-assignment-notice";
import { DirectAssignmentClientError } from "./activity-assignments-client";
test("la guía de entrada es condicional y distinta del aviso del intento vivo", () => {
  expect(entryGuidance).toMatch(/^Si vuelves tras una interrupción/);
  expect(unknownOutcomeNotice).toMatch(/^No pudimos confirmar el resultado/);
  expect(assignmentErrorMessage(new DirectAssignmentClientError("source_unavailable", 503, "unknown"))).toBe(unknownOutcomeNotice);
});
test("un conflicto conocido pide revisión nueva", () => {
  expect(assignmentErrorMessage(new DirectAssignmentClientError("business_changed", 409, "not_applied"))).toMatch(/revis/i);
});
