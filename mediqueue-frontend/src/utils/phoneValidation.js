// Shared Indian 10-digit mobile number validation and sanitization helpers.
// Matches backend @Pattern(regexp = "^[6-9][0-9]{9}$").

export const INDIAN_MOBILE_PATTERN = "[6-9][0-9]{9}";
export const INDIAN_MOBILE_REGEX = /^[6-9][0-9]{9}$/;
export const INDIAN_MOBILE_ERROR =
  "Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.";

export function sanitizeMobileInput(rawValue) {
  return String(rawValue ?? "").replace(/\D/g, "").slice(0, 10);
}

export function validateIndianMobile(value, { required = true } = {}) {
  const cleaned = String(value ?? "").trim();
  if (!cleaned) {
    return required ? "Mobile number is required." : "";
  }
  if (!INDIAN_MOBILE_REGEX.test(cleaned)) {
    return INDIAN_MOBILE_ERROR;
  }
  return "";
}
