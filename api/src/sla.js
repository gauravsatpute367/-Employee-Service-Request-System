export const SLA_HOURS = {
  low: 72,
  medium: 48,
  high: 24,
  urgent: 4
};

export function getSlaDueAt(priority, createdAt = new Date()) {
  const hours = SLA_HOURS[priority];
  if (!hours) throw new RangeError(`Unsupported priority: ${priority}`);
  return new Date(new Date(createdAt).getTime() + hours * 60 * 60 * 1000);
}

export function getSlaState(dueAt, status, now = new Date()) {
  if (["resolved", "closed"].includes(status)) return "completed";
  return new Date(dueAt) < new Date(now) ? "breached" : "on_track";
}
