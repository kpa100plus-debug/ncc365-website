const CANONICAL = /^NCC-EC-(20\d{2})-([0-9]{4})$/u;
const LEGACY = /^NCC-EC-(20\d{2})-[A-Z0-9]+(?:-[A-Z0-9]+)*-([0-9]{4})$/u;
export function issuedYear(date) {
  if (typeof date !== "string" || !/^20\d{2}-\d{2}-\d{2}$/u.test(date)) throw new Error("invalid_issue_date");
  const d = new Date(date + "T00:00:00Z");
  if (!Number.isFinite(+d) || d.toISOString().slice(0,10) !== date) throw new Error("invalid_issue_date");
  return date.slice(0,4);
}
export function nextExcellentNumber(issueDate, ledgerIds) {
  if (!Array.isArray(ledgerIds)) throw new Error("ledger_required");
  const year = issuedYear(issueDate);
  let highest = 1500;
  for (const raw of ledgerIds) {
    const id = String(raw).trim().toUpperCase();
    const match = CANONICAL.exec(id) || LEGACY.exec(id);
    if (match?.[1] === year) highest = Math.max(highest, Number(match[2]));
    else if (id.startsWith("NCC-EC-" + year + "-")) throw new Error("unknown_ledger_format");
  }
  if (highest >= 9999) throw new Error("sequence_exhausted");
  return "NCC-EC-" + year + "-" + String(highest + 1).padStart(4, "0");
}
