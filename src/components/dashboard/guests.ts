// Gastenlijst per show: hulpfuncties (de weergave staat in GuestList.tsx).
// Elke gast hoort bij één bandlid ("by"); alleen dat bandlid (of de superadmin) wijzigt hem.
import type { DateItem } from "../BandDashboard";
import { parseLocalDate } from "./dateUtils";

export interface Guest {
  name: string;
  /** Extra personen bovenop de gast zelf (+1 = 1) */
  plus: number;
  /** Optioneel; alleen intern, gaat niet mee in de kopieertekst */
  phone?: string;
  note?: string;
  /** Bandlid dat de gast heeft toegevoegd (displayName) */
  by: string;
  /** ISO-tijdstip van toevoegen, voor een vaste volgorde */
  at: string;
}

export type GuestEntry = Guest & { id: string };

export const guestsOf = (show: DateItem): GuestEntry[] =>
  Object.entries(show.guests ?? {})
    .map(([id, g]) => ({ ...g, id }))
    .sort((a, b) => a.at.localeCompare(b.at));

/** Aantal personen: gast zelf + zijn +1'en */
export const headcount = (list: Guest[]) => list.reduce((sum, g) => sum + 1 + (g.plus || 0), 0);

/** Per bandlid gegroepeerd, in de volgorde van de bandledenlijst; onbekende namen achteraan */
export function groupByOwner(list: GuestEntry[], order: string[]) {
  const groups = new Map<string, GuestEntry[]>();
  for (const g of list) groups.set(g.by, [...(groups.get(g.by) ?? []), g]);
  const rank = (name: string) => (order.includes(name) ? order.indexOf(name) : order.length);
  return [...groups.entries()].sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b));
}

/** Platte tekst om naar de organisator te sturen */
export function guestListText(show: DateItem): string {
  const list = guestsOf(show);
  const d = parseLocalDate(show.date);
  const when = d
    ? new Intl.DateTimeFormat("nl-NL", { weekday: "short", day: "numeric", month: "long", year: "numeric" }).format(d)
    : show.date;
  const where = [show.venue, show.city].filter(Boolean).join(", ");
  const lines = list.map((g) => `${g.name}${g.plus ? ` +${g.plus}` : ""}`);
  return [`Gastenlijst Disturbance`, `${where} · ${when}`, "", ...lines, "", `Totaal: ${headcount(list)} personen`].join("\n");
}
