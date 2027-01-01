export type Account = { bank: string; number: string; name: string };

// Finds account details wherever PaymentPoint puts them in its reply.
export function findAccounts(value: unknown): Account[] {
  if (typeof value === "string" && /^\s*[[{]/.test(value)) { try { return findAccounts(JSON.parse(value)); } catch { return []; } }
  if (!value || typeof value !== "object") return [];
  // Compare field names without case or underscores, so accountNumber and account_number both match
  const o = Object.fromEntries(Object.entries(value).map(([k, v]) => [k.toLowerCase().replace(/_/g, ""), v]));
  const number = String(o.accountnumber ?? o.virtualaccountnumber ?? "").trim();
  if (/^\d{10,}$/.test(number)) return [{ number, bank: String(o.bankname ?? o.bank ?? "Bank"), name: String(o.accountname ?? "") }];
  return Object.values(value).flatMap(findAccounts);
}
// Field names only, never values, to help diagnose an unexpected reply.
export function shape(value: unknown, depth = 0): string {
  if (!value || typeof value !== "object" || depth > 3) return typeof value;
  if (Array.isArray(value)) return value.length ? `[${shape(value[0], depth + 1)}]` : "[empty]";
  return `{${Object.entries(value).map(([k, v]) => `${k}:${shape(v, depth + 1)}`).join(", ")}}`;
}
