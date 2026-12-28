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
  const original = [];
  const created = createAppointment(original, validInput, new Date("2026-12-21T10:00:00Z"));
  const appointment = created[0];
  assert.equal(appointment.title, validInput.title);
  assert.equal(appointment.isSample, false);
  assert.deepEqual(original, []);

  const updated = updateAppointment(created, appointment.id, { ...validInput, title: "Aangepast" });
  assert.equal(updated[0].id, appointment.id);
  assert.equal(updated[0].title, "Aangepast");
  assert.deepEqual(deleteAppointment(updated, appointment.id), []);
  assert.throws(() => updateAppointment([], "missing", validInput), /kan niet worden gevonden/);
  assert.throws(() => deleteAppointment([], "missing"), /kan niet worden gevonden/);
});
