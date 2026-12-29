// Centralized Indian Rupee (INR) formatter for MediQueue.
// Uses en-IN grouping (e.g., ₹500, ₹1,200, ₹2,500.50).
// Policy: Existing consultation_fee decimals in MySQL have no currency column
// and are treated directly as INR without implicit FX conversion.

const INR_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatINR(amount) {
  if (amount === null || amount === undefined || amount === "") {
    return "—";
  }
  const numeric = Number(amount);
  if (Number.isNaN(numeric)) {
    return String(amount);
  }
  return INR_FORMATTER.format(numeric);
}
