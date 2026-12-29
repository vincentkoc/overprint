import {
  CIRCLES,
  DEMO_CONTACTS,
  INTRODUCTION_EDGES,
  type DemoContact,
  type IntroductionEdge,
} from "./contacts";

const key = "overprint:omotenashi:v1";
type AddressBook = { contacts: DemoContact[]; edges: IntroductionEdge[] };

export function seedAddressBook(): AddressBook {
  return structuredClone({
    contacts: [...DEMO_CONTACTS],
    edges: [...INTRODUCTION_EDGES],
  });
}

const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const strings = (value: Record<string, unknown>, fields: string[]) =>
  fields.every((field) => typeof value[field] === "string");
const optional = (value: Record<string, unknown>, fields: string[]) =>
  fields.every(
    (field) => value[field] === undefined || typeof value[field] === "string",
  );
const face = (value: unknown) =>
  record(value) &&
  strings(value, ["name", "role", "organization", "city", "contactLine"]) &&
  optional(value, ["kana"]);
const meeting = (value: unknown) =>
  record(value) &&
  strings(value, ["dateIso", "dateLabelEn", "placeEn", "summaryEn"]) &&
  optional(value, ["dateLabelJa", "placeJa", "summaryJa"]);

function isContact(value: unknown): value is DemoContact {
  return (
    record(value) &&
    strings(value, ["id", "avatar", "cityKey", "metWhere"]) &&
    CIRCLES.some((circle) => circle === value.circle) &&
    ["Met in person", "Online", "Not met"].some((status) => status === value.status) &&
    ["grid", "arch", "compass", "wave", "fold", "seal", "orbit", "lattice"].some(
      (emblem) => emblem === value.emblem,
    ) &&
    face(value.en) &&
    (value.ja === undefined || face(value.ja)) &&
    optional(value, ["cardNoteEn", "cardNoteJa", "introducedById"]) &&
    Array.isArray(value.dossierNotes) &&
    value.dossierNotes.every((note) => typeof note === "string") &&
    Array.isArray(value.meetings) &&
    value.meetings.every(meeting)
  );
}

function isEdge(value: unknown): value is IntroductionEdge {
  return (
    record(value) &&
    strings(value, ["from", "to", "label"]) &&
    typeof value.weight === "number" &&
    Number.isFinite(value.weight) &&
    value.weight >= 0 &&
    (value.fromCard === undefined || typeof value.fromCard === "boolean")
  );
}

export function readAddressBook() {
  let notice = "";
  try {
    const raw = localStorage.getItem(key);
    if (raw !== null) {
      const value: unknown = JSON.parse(raw);
      if (
        record(value) &&
        Array.isArray(value.contacts) &&
        value.contacts.every(isContact) &&
        Array.isArray(value.edges) &&
        value.edges.every(isEdge)
      ) {
        const ids = new Set(value.contacts.map((contact) => contact.id));
        if (ids.size === value.contacts.length) {
          return {
            contacts: value.contacts,
            edges: value.edges.filter((edge) => ids.has(edge.from) && ids.has(edge.to)),
            modified: true,
            notice,
          };
        }
      }
      notice = "Saved cards could not be read. The demo contacts are shown.";
    }
  } catch {
    notice = "Saved cards could not be read. The demo contacts are shown.";
  }
  return { ...seedAddressBook(), modified: false, notice };
}

export function writeAddressBook(book?: AddressBook) {
  try {
    if (book) localStorage.setItem(key, JSON.stringify(book));
    else localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export const links = (edge: IntroductionEdge, from: string, to: string) =>
  (edge.from === from && edge.to === to) ||
  (edge.from === to && edge.to === from);

export function updateIntroduction(
  edges: IntroductionEdge[],
  before: DemoContact | undefined,
  contact: DemoContact,
) {
  if (
    before?.introducedById === contact.introducedById &&
    (!contact.introducedById || before?.metWhere === contact.metWhere)
  )
    return edges;
  const next = edges.filter(
    (edge) =>
      edge.from !== before?.introducedById ||
      edge.to !== contact.id ||
      !(edge.fromCard ?? (edge.label === before?.metWhere && edge.weight === 1)),
  );
  const from = contact.introducedById;
  if (from && !next.some((edge) => links(edge, from, contact.id))) {
    next.push({
      from,
      to: contact.id,
      label: contact.metWhere,
      weight: 1,
      fromCard: true,
    });
  }
  return next;
}
