const DOMAIN_REGEX =
  /^(?=.{3,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

export const VALID_CATEGORIES = ["ads", "tracker", "malware", "whitelist"] as const;
export type DomainCategory = (typeof VALID_CATEGORIES)[number];

export const VALID_RULE_TYPES = ["block", "allow"] as const;
export type DomainRuleType = (typeof VALID_RULE_TYPES)[number];

export function normalizeDomain(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "")
    .replace(/^\.+|\.+$/g, "");
}

export function isValidDomain(domain: string): boolean {
  return DOMAIN_REGEX.test(domain);
}

export function sanitizeText(raw: string, maxLength = 240): string {
  return raw.trim().replace(/[\u0000-\u001F\u007F]/g, "").slice(0, maxLength);
}
