let hidden = false;
try {
  hidden = localStorage.getItem('flowmoney.hideAmounts') === 'true';
} catch {
  /* Preferencia opcional. */
}
export const amountsHidden = () => hidden;
export function toggleAmounts() {
  hidden = !hidden;
  try {
    localStorage.setItem('flowmoney.hideAmounts', String(hidden));
  } catch {
    /* Se conserva durante la sesión. */
  }
  return hidden;
}
