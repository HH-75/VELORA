import test from "node:test";
import assert from "node:assert/strict";
import {
  createAppointment,
  deleteAppointment,
  normalizeAppointmentInput,
  updateAppointment
} from "../js/domain/appointments.js";

const validInput = { title: "Studieblok", date: "2026-12-21", time: "13:00" };

test("appointment validation requires a title and valid local date and time", () => {
  assert.deepEqual(normalizeAppointmentInput(validInput), validInput);
  assert.throws(() => normalizeAppointmentInput({ ...validInput, title: " " }), /titel/);
  assert.throws(() => normalizeAppointmentInput({ ...validInput, date: "2026-02-30" }), /geldige datum/);
  assert.throws(() => normalizeAppointmentInput({ ...validInput, time: "25:00" }), /geldige tijd/);
});

test("appointments support immutable create, update and delete operations", () => {
  const original = [
    { id: "real-appointment", title: "Doktersafspraak", date: "2026-12-22", time: "09:15", isSample: false }
  ];
  const originalSnapshot = [{ ...original[0] }];
  const created = createAppointment(original, validInput, new Date("2026-12-21T10:00:00Z"));
  const appointment = created.find((item) => item.id !== "real-appointment");
  assert.equal(appointment.title, validInput.title);
  assert.equal(appointment.isSample, false);
  assert.deepEqual(created[0], original[0]);
  assert.deepEqual(original, originalSnapshot);

  const updated = updateAppointment(created, appointment.id, { ...validInput, title: "Aangepast" });
  assert.equal(updated[1].id, appointment.id);
  assert.equal(updated[1].title, "Aangepast");
  assert.deepEqual(deleteAppointment(updated, appointment.id), originalSnapshot);
  assert.throws(() => updateAppointment([], "missing", validInput), /kan niet worden gevonden/);
  assert.throws(() => deleteAppointment([], "missing"), /kan niet worden gevonden/);
});
