export function fcfa(n: number): string {
  return new Intl.NumberFormat("fr-FR").format(n) + " FCFA";
}

export function dateFr(d: string | Date): string {
  return new Intl.DateTimeFormat("fr-FR", {
    weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Ouagadougou",
  }).format(typeof d === "string" ? new Date(d) : d);
}

export function dateTimeFr(d: string | Date): string {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Ouagadougou",
  }).format(typeof d === "string" ? new Date(d) : d);
}

/** Date du jour à Ouagadougou au format AAAA-MM-JJ */
export function todayOuaga(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Ouagadougou" }).format(new Date());
}
