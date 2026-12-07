/**
 * Normalise un numéro burkinabè : garde les 8 chiffres locaux et ajoute 226.
 * Accepte "70 12 34 56", "+226 70123456", "0022670123456"...
 * Retourne null si le numéro n'est pas valide.
 */
export function normalizePhone(input: string): string | null {
  let digits = input.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith("226")) digits = digits.slice(3);
  if (digits.length !== 8) return null;
  return "226" + digits;
}

export function formatPhone(phone: string): string {
  const local = phone.startsWith("226") ? phone.slice(3) : phone;
  return "+226 " + local.replace(/(\d{2})(?=\d)/g, "$1 ").trim();
}
