import React, { useState } from "react";
import { FiCheck, FiChevronDown, FiCopy, FiEdit2, FiMinus, FiPhone, FiPlus, FiTrash2, FiUsers, FiX } from "react-icons/fi";
import type { DateItem } from "../BandDashboard";
import { BAND_MEMBERS, displayName } from "./constants";
import { INPUT } from "./formStyles";
import { groupByOwner, guestListText, guestsOf, headcount, type Guest, type GuestEntry } from "./guests";

interface GuestListProps {
  show: DateItem;
  /** Wie er nu werkt (displayName); nieuwe gasten komen op zijn naam */
  me: string;
  /** Superadmin: mag alle gasten wijzigen */
  isAdmin: boolean;
  /** Eigenaar van de show: mag het aantal plekken instellen */
  canEditShow: boolean;
  onSetGuest: (guestId: string | null, guest: Guest | null) => void;
  onSetSpots: (spots: number | null) => void;
  /** Als rij in de detailslijst (label staat er al naast): geen eigen kopje of scheidingslijn */
  inline?: boolean;
  /** Altijd open (in het bewerkformulier zit hij al in een uitklapblok) */
  alwaysOpen?: boolean;
}

const LABEL = "font-mono text-[13px] uppercase tracking-[0.05em] text-zinc-400";
const ICON_BTN = "p-1.5 rounded-md text-zinc-500 cursor-pointer";

/**
 * Gastenlijst in de uitgeklapte showkaart.
 * Iedereen zet zijn eigen gasten erop; per bandlid gegroepeerd zodat duidelijk is wiens gast het is.
 */
export const GuestList: React.FC<GuestListProps> = ({ show, me, isAdmin, canEditShow, onSetGuest, onSetSpots, inline = false, alwaysOpen = false }) => {
  const list = guestsOf(show);
  const total = headcount(list);
  const spots = show.guestSpots;
  const over = !!spots && total > spots;
  const order = BAND_MEMBERS.map(displayName);

  const [openState, setOpen] = useState(false);
  const open = alwaysOpen || openState;
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<GuestEntry | null>(null);
  const [name, setName] = useState("");
  const [plus, setPlus] = useState(0);
  const [note, setNote] = useState("");
  const [phone, setPhone] = useState("");
  const [copied, setCopied] = useState(false);
  // Alleen tijdens het typen een eigen waarde; daarna weer de waarde uit de database
  const [spotsDraft, setSpotsDraft] = useState<string | null>(null);
  const spotsInput = spotsDraft ?? (spots ? String(spots) : "");

  const clearFields = () => { setName(""); setPlus(0); setPhone(""); setNote(""); };
  const reset = () => { setEditing(null); setFormOpen(false); clearFields(); };
  const startEdit = (g: GuestEntry) => { setEditing(g); setName(g.name); setPlus(g.plus || 0); setPhone(g.phone || ""); setNote(g.note || ""); };

  const submit = () => {
    const clean = name.trim();
    if (!clean) return;
    const base = editing ?? { by: me, at: new Date().toISOString() };
    onSetGuest(editing?.id ?? null, { name: clean, plus, phone: phone.trim() || undefined, note: note.trim() || undefined, by: base.by, at: base.at });
    if (editing) reset();
    else clearFields(); // open laten: vaak zet je er meerdere achter elkaar op
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(guestListText(show));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Kopieer de gastenlijst:", guestListText(show));
    }
  };

  const saveSpots = () => {
    const n = parseInt(spotsInput, 10);
    const next = n > 0 ? n : null;
    if (next !== (spots ?? null)) onSetSpots(next);
    setSpotsDraft(null);
  };

  const adding = editing !== null || formOpen;
  const countLabel = spots ? `${total}/${spots}` : String(total);

  return (
    <section className={inline ? "" : "pt-2.5 border-t border-white/[0.06]"} aria-label="Gastenlijst">
      {/* Eén rustige regel; tik om open te klappen */}
      <div className={`flex items-center gap-2 ${alwaysOpen && list.length === 0 ? "hidden" : ""}`}>
        {alwaysOpen ? <span className="grow" /> : (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className={`grow flex items-center gap-2 text-left cursor-pointer group ${inline ? "" : "py-1"}`}
        >
          {!inline && <FiUsers className="shrink-0 text-zinc-500" />}
          {!inline && <span className={LABEL}>Gastenlijst</span>}
          <span className={`${inline ? "text-base" : "font-mono text-[13px]"} tabular ${over ? "text-red-300 font-bold" : total ? "text-zinc-300" : "text-zinc-500"}`}>
            {total ? `${countLabel} ${total === 1 ? "persoon" : "personen"}` : spots ? `0/${spots} personen` : "Nog niemand"}
          </span>
          <FiChevronDown className={`text-zinc-600 group-hover:text-zinc-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
        </button>
        )}
        {open && list.length > 0 && (
          <button
            type="button"
            onClick={copy}
            className="shrink-0 inline-flex items-center gap-1 text-[13px] text-zinc-500 hover:text-white cursor-pointer"
            title="Kopieer de lijst om naar de organisator te sturen"
          >
            {copied ? <FiCheck className="text-emerald-400" /> : <FiCopy />} {copied ? "Gekopieerd" : "Kopieer"}
          </button>
        )}
      </div>

      {open && (
        <div className={`mt-1 space-y-2 ${inline ? "" : "pl-6"}`}>
          {groupByOwner(list, order).map(([owner, guests]) => (
            <div key={owner}>
              <div className="text-[13px] text-zinc-500">
                <span className={owner === me ? "text-emerald-400/90" : "text-zinc-300"}>{owner}</span>
                <span> · {headcount(guests)}</span>
              </div>
              <ul>
                {guests.map((g) => {
                  const mine = g.by === me || isAdmin;
                  return (
                    <li key={g.id} className={`group/g flex items-center gap-2 text-[15px] leading-snug ${editing?.id === g.id ? "opacity-40" : ""}`}>
                      <div className="grow min-w-0 truncate py-px">
                        <span className="text-zinc-100">{g.name}</span>
                        {g.plus > 0 && <span className="ml-1 font-mono text-[12px] text-zinc-400">+{g.plus}</span>}
                        {g.note && <span className="text-zinc-500"> · {g.note}</span>}
                      </div>
                      {g.phone && (
                        <a
                          href={`tel:${g.phone.replace(/[^\d+]/g, "")}`}
                          className="shrink-0 inline-flex items-center gap-1 text-[13px] font-mono tabular text-zinc-500 hover:text-white"
                          title={`Bel ${g.name}`}
                        >
                          <FiPhone className="text-[12px]" /> <span className="hidden sm:inline">{g.phone}</span>
                        </a>
                      )}
                      {mine && (
                        <div className="shrink-0 flex items-center opacity-50 group-hover/g:opacity-100 transition-opacity">
                          <button type="button" onClick={() => startEdit(g)} className={`${ICON_BTN} hover:text-white`} title="Gast wijzigen" aria-label={`${g.name} wijzigen`}>
                            <FiEdit2 className="text-[13px]" />
                          </button>
                          <button type="button" onClick={() => onSetGuest(g.id, null)} className={`${ICON_BTN} hover:text-red-400`} title="Gast verwijderen" aria-label={`${g.name} verwijderen`}>
                            <FiTrash2 className="text-[13px]" />
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}

          {adding ? (
            // Toevoegen of wijzigen — komt op naam van wie er werkt
            // Bewust geen <form>: in het bewerkformulier zou Enter anders de hele show opslaan
            <div
              className="space-y-1.5"
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT") { e.preventDefault(); submit(); }
              }}
            >
              <div className="flex items-center gap-1.5">
                <input
                  autoFocus
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Voor- en achternaam"
                  aria-label="Volledige naam gast"
                  autoComplete="off"
                  className={`${INPUT} min-w-0 grow !py-1.5 !text-[15px]`}
                />
                <div className="shrink-0 flex items-center text-zinc-400" role="group" aria-label="Extra personen">
                  <button type="button" onClick={() => setPlus((p) => Math.max(0, p - 1))} className="p-1.5 hover:text-white cursor-pointer" aria-label="Minder">
                    <FiMinus className="text-[13px]" />
                  </button>
                  <span className="w-6 text-center font-mono tabular text-[13px] text-zinc-300">+{plus}</span>
                  <button type="button" onClick={() => setPlus((p) => Math.min(9, p + 1))} className="p-1.5 hover:text-white cursor-pointer" aria-label="Meer">
                    <FiPlus className="text-[13px]" />
                  </button>
                </div>
              </div>
              <input
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Telefoon (optioneel)"
                aria-label="Telefoonnummer"
                autoComplete="off"
                className={`${INPUT} !py-1.5 !text-[14px]`}
              />
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Notitie (optioneel)"
                  aria-label="Notitie"
                  className={`${INPUT} min-w-0 grow !py-1.5 !text-[14px]`}
                />
                <button
                  type="button"
                  onClick={submit}
                  disabled={!name.trim()}
                  className="shrink-0 p-2 rounded-lg text-emerald-300 ring-1 ring-emerald-500/40 hover:bg-emerald-500/15 disabled:opacity-30 cursor-pointer"
                  aria-label={editing ? "Opslaan" : "Op de lijst"}
                  title={editing ? "Opslaan" : "Op de lijst"}
                >
                  <FiCheck />
                </button>
                <button type="button" onClick={reset} className="shrink-0 p-2 rounded-lg text-zinc-500 hover:text-white cursor-pointer" aria-label="Annuleren" title="Annuleren">
                  <FiX />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
              <button type="button" onClick={() => setFormOpen(true)} className="inline-flex items-center gap-1 text-[14px] text-zinc-400 hover:text-white cursor-pointer">
                <FiPlus /> Gast
              </button>
              {canEditShow && (
                <label className="flex items-center gap-1.5 text-[13px] text-zinc-500">
                  Plekken
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={spotsInput}
                    onChange={(e) => setSpotsDraft(e.target.value)}
                    onBlur={saveSpots}
                    onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
                    placeholder="–"
                    title="Aantal gastenlijstplekken van de organisator"
                    className="w-11 bg-transparent border-b border-white/15 focus:border-white/40 focus:outline-none text-center font-mono tabular text-zinc-300 placeholder:text-zinc-600"
                  />
                </label>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
