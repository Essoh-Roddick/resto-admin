
export function fcfa(amount: number | null | undefined) {
  if (amount === null || amount === undefined) return "-";
  return `${new Intl.NumberFormat("fr-FR").format(amount).replace(/[\u202f\u00a0]/g, " ")} FCFA`;
}

export function dateTime(iso: string | null | undefined) {
  if (!iso) return "-";
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Douala",
  }).format(new Date(iso));
}

export function shortId(id: string) {
  return id.slice(0, 8);
}
