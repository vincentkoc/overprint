import { createEffect, createSignal, Show } from "solid-js";
import {
  Button,
  Dialog,
  Disclosure,
  Input,
  Notice,
  Row,
  Select,
  Stack,
} from "../../../src/solid";
import { CIRCLES } from "../data/contacts";
import type {
  Circle,
  DemoContact,
  EmblemKind,
  MeetStatus,
} from "../data/contacts";

const CIRCLE_OPTIONS = CIRCLES.map((value) => ({ value, label: value }));

const STATUS_OPTIONS = [
  { value: "Met in person", label: "Met in person" },
  { value: "Online", label: "Online" },
  { value: "Not met", label: "Not met" },
];

const EMBLEM_OPTIONS = [
  { value: "grid", label: "Grid" },
  { value: "arch", label: "Arch" },
  { value: "compass", label: "Compass" },
  { value: "wave", label: "Wave" },
  { value: "fold", label: "Fold" },
  { value: "seal", label: "Seal" },
  { value: "orbit", label: "Orbit" },
  { value: "lattice", label: "Lattice" },
];

function makeAvatar(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.trim().slice(0, 2).toUpperCase() || "OC";
}

function makeSlug(name: string, existingIds: Set<string>): string {
  const base =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "contact";
  if (!existingIds.has(base)) return base;
  let n = 2;
  while (existingIds.has(base + "-" + n)) n++;
  return base + "-" + n;
}

export function ContactEditor(p: {
  open: boolean;
  mode: "create" | "edit";
  initial?: DemoContact;
  contacts: readonly DemoContact[];
  onClose: () => void;
  onSave: (contact: DemoContact, mode: "create" | "edit") => void;
  onDelete?: (id: string) => void;
}) {
  const [nameEn, setNameEn] = createSignal("");
  const [roleEn, setRoleEn] = createSignal("");
  const [orgEn, setOrgEn] = createSignal("Studio");
  const [cityKey, setCityKey] = createSignal("");
  const [cityEn, setCityEn] = createSignal("");
  const [contactLine, setContactLine] = createSignal("");
  const [metWhere, setMetWhere] = createSignal("Studio chat");
  const [circle, setCircle] = createSignal<Circle>("Design");
  const [status, setStatus] = createSignal<MeetStatus>("Online");
  const [emblem, setEmblem] = createSignal<EmblemKind>("grid");
  const [introducedById, setIntroducedById] = createSignal("");
  const [noteEn, setNoteEn] = createSignal("");
  const [nameJa, setNameJa] = createSignal("");
  const [kanaJa, setKanaJa] = createSignal("");
  const [roleJa, setRoleJa] = createSignal("");
  const [orgJa, setOrgJa] = createSignal("");
  const [cityJa, setCityJa] = createSignal("");
  const [contactLineJa, setContactLineJa] = createSignal("");
  const [noteJa, setNoteJa] = createSignal("");
  const [nameError, setNameError] = createSignal<string | undefined>();
  const [confirmDelete, setConfirmDelete] = createSignal(false);

  createEffect(() => {
    if (!p.open) return;
    const c = p.mode === "edit" ? p.initial : undefined;
    setNameEn(c?.en.name ?? "");
    setRoleEn(c?.en.role ?? "");
    setOrgEn(c?.en.organization ?? "Studio");
    setCityKey(c?.cityKey ?? "Tokyo");
    setCityEn(c?.en.city ?? "Tokyo, Japan");
    setContactLine(c?.en.contactLine ?? "");
    setMetWhere(c?.metWhere ?? "Studio chat");
    setCircle(c?.circle ?? "Design");
    setStatus(c?.status ?? "Online");
    setEmblem(c?.emblem ?? "grid");
    setIntroducedById(c?.introducedById ?? "");
    setNoteEn(c?.cardNoteEn ?? "");
    setNameJa(c?.ja?.name ?? "");
    setKanaJa(c?.ja?.kana ?? "");
    setRoleJa(c?.ja?.role ?? "");
    setOrgJa(c?.ja?.organization ?? "");
    setCityJa(c?.ja?.city ?? "");
    setContactLineJa(c?.ja?.contactLine ?? "");
    setNoteJa(c?.cardNoteJa ?? "");
    setNameError(undefined);
    setConfirmDelete(false);
  });

  const introducerOptions = () => [
    { value: "", label: "None (Direct meet / Following)" },
    ...p.contacts
      .filter((c) => p.mode === "create" || c.id !== p.initial?.id)
      .map((c) => ({ value: c.id, label: c.en.name + " · " + c.cityKey })),
  ];

  function submit(e: Event) {
    e.preventDefault();
    const cleanName = nameEn().trim();
    if (!cleanName) {
      setNameError("Enter a contact name. Spaces alone are not valid.");
      return;
    }
    setNameError(undefined);
    const cleanCityKey = cityKey().trim() || "Remote";
    const cleanCityEn = cityEn().trim() || cleanCityKey;
    const cleanOrgEn = orgEn().trim() || "Studio";
    const cleanRoleEn = roleEn().trim() || "Builder";
    const cleanContact =
      contactLine().trim() ||
      cleanName.toLowerCase().replace(/[^a-z0-9]+/g, ".") + "@studio.example";
    const cleanMet = metWhere().trim() || "Studio chat";
    const cleanNoteEn = noteEn().trim() || undefined;
    const cleanNameJa = nameJa().trim();
    const existingIds = new Set(p.contacts.map((c) => c.id));
    const id =
      p.mode === "edit" && p.initial
        ? p.initial.id
        : makeSlug(cleanName, existingIds);

    const built: DemoContact = {
      id,
      avatar: makeAvatar(cleanName),
      circle: circle(),
      status: status(),
      cityKey: cleanCityKey,
      metWhere: cleanMet,
      emblem: emblem(),
      en: {
        name: cleanName,
        role: cleanRoleEn,
        organization: cleanOrgEn,
        city: cleanCityEn,
        contactLine: cleanContact,
      },
      ja: cleanNameJa
        ? {
            name: cleanNameJa,
            kana: kanaJa().trim() || undefined,
            role: roleJa().trim() || cleanRoleEn,
            organization: orgJa().trim() || cleanOrgEn,
            city: cityJa().trim() || cleanCityEn,
            contactLine: contactLineJa().trim() || cleanContact,
          }
        : undefined,
      cardNoteEn: cleanNoteEn,
      cardNoteJa: noteJa().trim() || undefined,
      dossierNotes:
        p.mode === "edit" && p.initial ? [...p.initial.dossierNotes] : [],
      introducedById: introducedById() || undefined,
      meetings: p.mode === "edit" && p.initial ? [...p.initial.meetings] : [],
    };
    p.onSave(built, p.mode);
  }

  return (
    <Dialog
      title={
        p.mode === "edit"
          ? "Edit card · " + (p.initial?.en.name ?? "")
          : "New meishi card"
      }
      open={p.open}
      onClose={p.onClose}
    >
      <form onSubmit={submit} class="op-stack" novalidate>
        <div class="om-form-grid">
          <Input
            label="Name (English)"
            value={nameEn()}
            error={nameError()}
            placeholder="e.g., Lin Chen"
            onInput={(e) => {
              setNameEn(e.currentTarget.value);
              if (nameError()) setNameError(undefined);
            }}
          />
          <Input
            label="Role / Title"
            value={roleEn()}
            placeholder="e.g., Systems & Tooling"
            onInput={(e) => setRoleEn(e.currentTarget.value)}
          />
          <Input
            label="Organization"
            value={orgEn()}
            placeholder="e.g., Studio"
            onInput={(e) => setOrgEn(e.currentTarget.value)}
          />
          <Input
            label="City (filter key)"
            value={cityKey()}
            placeholder="e.g., Tokyo"
            onInput={(e) => {
              setCityKey(e.currentTarget.value);
              if (!cityEn() || cityEn() === cityKey())
                setCityEn(e.currentTarget.value);
            }}
          />
          <Input
            label="Card city line"
            value={cityEn()}
            placeholder="e.g., Tokyo, Japan"
            onInput={(e) => setCityEn(e.currentTarget.value)}
          />
          <Input
            label="Public contact line"
            value={contactLine()}
            placeholder="name@studio.example · +1 555 0100"
            onInput={(e) => setContactLine(e.currentTarget.value)}
          />
          <Input
            label="Where you met / context"
            value={metWhere()}
            placeholder="e.g., Tokyo studio or Not met"
            onInput={(e) => setMetWhere(e.currentTarget.value)}
          />
          <Select
            label="Status"
            value={status()}
            options={STATUS_OPTIONS}
            onChange={(v) => setStatus(v as MeetStatus)}
          />
          <Select
            label="Circle"
            value={circle()}
            options={CIRCLE_OPTIONS}
            onChange={(v) => setCircle(v as Circle)}
          />
          <Select
            label="Card emblem"
            value={emblem()}
            options={EMBLEM_OPTIONS}
            onChange={(v) => setEmblem(v as EmblemKind)}
          />
        </div>

        <Select
          label="Introduced by (adds mesh link)"
          value={introducedById()}
          options={introducerOptions()}
          onChange={setIntroducedById}
        />

        <Input
          label="Side B personal memory (English · never printed)"
          help="Leave blank to show the empty Side B state."
          value={noteEn()}
          placeholder="Short memory written on the back of the card"
          onInput={(e) => setNoteEn(e.currentTarget.value)}
        />

        <Disclosure label="Optional Japanese card face (JP)">
          <div class="om-form-grid">
            <Input
              label="Japanese name (leave blank for EN-only)"
              value={nameJa()}
              placeholder="例: 田中 凛"
              onInput={(e) => setNameJa(e.currentTarget.value)}
            />
            <Input
              label="Furigana / reading (optional)"
              value={kanaJa()}
              placeholder="例: たなか りん"
              onInput={(e) => setKanaJa(e.currentTarget.value)}
            />
            <Input
              label="Japanese role"
              value={roleJa()}
              onInput={(e) => setRoleJa(e.currentTarget.value)}
            />
            <Input
              label="Japanese organization"
              value={orgJa()}
              onInput={(e) => setOrgJa(e.currentTarget.value)}
            />
            <Input
              label="Japanese city"
              value={cityJa()}
              onInput={(e) => setCityJa(e.currentTarget.value)}
            />
            <Input
              label="Japanese contact line (optional)"
              value={contactLineJa()}
              placeholder="Defaults to the public contact line"
              onInput={(e) => setContactLineJa(e.currentTarget.value)}
            />
            <Input
              label="Side B memory (Japanese)"
              value={noteJa()}
              onInput={(e) => setNoteJa(e.currentTarget.value)}
            />
          </div>
        </Disclosure>

        <Show when={p.mode === "edit" && p.initial && p.onDelete}>
          <div class="om-danger-zone">
            <Show
              when={confirmDelete()}
              fallback={
                <Button
                  type="button"
                  tone="quiet"
                  onClick={() => setConfirmDelete(true)}
                >
                  Remove card
                </Button>
              }
            >
              <Notice status="error">
                Remove {p.initial?.en.name} and their mesh links from this
                session?
              </Notice>
              <Row>
                <Button
                  type="button"
                  tone="primary"
                  onClick={() => p.initial && p.onDelete?.(p.initial.id)}
                >
                  Confirm remove
                </Button>
                <Button
                  type="button"
                  tone="outline"
                  onClick={() => setConfirmDelete(false)}
                >
                  Cancel
                </Button>
              </Row>
            </Show>
          </div>
        </Show>

        <Row>
          <Button type="submit" tone="primary">
            {p.mode === "edit" ? "Save changes" : "Create card"}
          </Button>
          <Button type="button" tone="outline" onClick={p.onClose}>
            Cancel
          </Button>
        </Row>
      </form>
    </Dialog>
  );
}
