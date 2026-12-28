import { fromLocalDateKey } from "./dates.js";

export function normalizeAppointmentInput(input) {
  const title = String(input?.title ?? "").trim();
  const date = String(input?.date ?? "").trim();
  const time = String(input?.time ?? "").trim();
  if (!title) throw new Error("Geef de afspraak een titel.");
  if (!fromLocalDateKey(date)) throw new Error("Kies een geldige datum.");
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error("Kies een geldige tijd.");
  return { title, date, time };
}

function createAppointmentId(now) {
  return globalThis.crypto?.randomUUID?.() ?? "appointment-" + now.getTime() + "-" + Math.random().toString(36).slice(2);
}

export function createAppointment(appointments, input, now = new Date()) {
  return [...appointments, {
    id: createAppointmentId(now),
    ...normalizeAppointmentInput(input),
    isSample: false
  }];
}

export function updateAppointment(appointments, appointmentId, input) {
  if (!appointments.some((appointment) => appointment.id === appointmentId)) {
    throw new Error("Deze afspraak kan niet worden gevonden.");
  }
  const values = normalizeAppointmentInput(input);
  return appointments.map((appointment) => appointment.id === appointmentId
    ? { ...appointment, ...values }
    : appointment);
}

export function deleteAppointment(appointments, appointmentId) {
  if (!appointments.some((appointment) => appointment.id === appointmentId)) {
    throw new Error("Deze afspraak kan niet worden gevonden.");
  }
  return appointments.filter((appointment) => appointment.id !== appointmentId);
}
