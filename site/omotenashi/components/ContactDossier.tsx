import { createSignal, For, Show } from "solid-js";
import {
  Badge,
  Button,
  Drawer,
  Input,
  Notice,
  Panel,
  Row,
  Stack,
  Timeline,
} from "../../../src/solid";
import type { DemoContact, MeetingEntry } from "../data/contacts";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function formatIsoDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  const month = MONTHS[Number(m[2]) - 1] ?? m[2];
  return Number(m[3]) + " " + month + " " + m[1];
}

export function ContactDossier(p: {
  open: boolean;
  contact: DemoContact;
  introducer?: DemoContact;
  onClose: () => void;
  onEditContact: () => void;
  onDeleteContact: (id: string) => void;
  onAddNote: (note: string) => void;
  onDeleteNote: (index: number) => void;
  onAddMeeting: (entry: MeetingEntry) => void;
  onDeleteMeeting: (index: number) => void;
  onJumpContact: (id: string) => void;
}) {
  const [draft, setDraft] = createSignal("");
  const [noteError, setNoteError] = createSignal<string | undefined>();
  const [meetDate, setMeetDate] = createSignal("2026-12-22");
  const [meetPlace, setMeetPlace] = createSignal("");
  const [meetSummary, setMeetSummary] = createSignal("");
  const [meetError, setMeetError] = createSignal<string | undefined>();
  const [confirmDelete, setConfirmDelete] = createSignal(false);

  function submitNote(e: Event) {
    e.preventDefault();
    const cleaned = draft().trim();
    if (!cleaned) {
      setNoteError("Enter a short private note before saving.");
      return;
    }
    setNoteError(undefined);
    p.onAddNote(cleaned);
    setDraft("");
  }

  function submitMeeting(e: Event) {
    e.preventDefault();
    const place = meetPlace().trim();
    const summary = meetSummary().trim();
    if (!place || !summary) {
      setMeetError("Enter both a place and a short summary to log a meeting.");
      return;
    }
    setMeetError(undefined);
    const iso = meetDate().trim() || "2026-12-22";
    p.onAddMeeting({
      dateIso: iso,
      dateLabelEn: formatIsoDate(iso),
      placeEn: place,
      summaryEn: summary,
    });
    setMeetPlace("");
    setMeetSummary("");
  }

  const sortedMeetings = () =>
    p.contact.meetings
      .map((m, idx) => ({ m, idx }))
      .sort((a, b) => b.m.dateIso.localeCompare(a.m.dateIso));

  const timelineEvents = () =>
    sortedMeetings().map(({ m }) => ({
      time: m.dateLabelEn,
      label: m.placeEn + " — " + m.summaryEn,
    }));

  return (
    <Drawer
      title={p.contact.en.name + " — Dossier"}
      open={p.open}
      onClose={() => {
        setNoteError(undefined);
        setMeetError(undefined);
        setConfirmDelete(false);
        p.onClose();
      }}
    >
      <Stack>
        <Row>
          <Badge status="neutral">{p.contact.circle}</Badge>
          <Badge
            status={p.contact.status === "Not met" ? "pending" : "neutral"}
          >
            {p.contact.status}
          </Badge>
          <Badge status="neutral">{p.contact.cityKey}</Badge>
          <Badge status={p.contact.ja ? "success" : "neutral"}>
            {p.contact.ja ? "EN + JP card" : "EN only"}
          </Badge>
        </Row>

        <Row>
          <Button tone="primary" onClick={p.onEditContact}>
            Edit card
          </Button>
          <Show
            when={confirmDelete()}
            fallback={
              <Button tone="outline" onClick={() => setConfirmDelete(true)}>
                Remove card
              </Button>
            }
          >
            <Button
              tone="primary"
              onClick={() => {
                setConfirmDelete(false);
                p.onDeleteContact(p.contact.id);
              }}
            >
              Confirm remove
            </Button>
            <Button tone="quiet" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
          </Show>
        </Row>

        <Panel>
          <Stack>
            <div class="op-meta">Introduction</div>
            <Show
              when={p.introducer}
              fallback={
                <p class="om-muted-copy">
                  {p.contact.status === "Not met"
                    ? "Not met yet (" +
                      p.contact.metWhere +
                      ") — following from afar."
                    : "Met directly (" +
                      p.contact.metWhere +
                      ") — no recorded introduction."}
                </p>
              }
            >
              {(person) => (
                <Row>
                  <span>Introduced via {person().en.name}</span>
                  <Button
                    tone="quiet"
                    onClick={() => p.onJumpContact(person().id)}
                  >
                    Open {person().en.name}’s card
                  </Button>
                </Row>
              )}
            </Show>
          </Stack>
        </Panel>

        <Panel>
          <Stack>
            <div class="op-meta">Meetings ({p.contact.meetings.length})</div>
            <Show
              when={timelineEvents().length > 0}
              fallback={
                <p class="om-muted-copy">
                  {p.contact.status === "Not met"
                    ? "No meetings yet — currently " + p.contact.metWhere + "."
                    : "No meetings recorded yet. Met via " +
                      p.contact.metWhere +
                      "."}
                </p>
              }
            >
              <Timeline
                label={"Meetings with " + p.contact.en.name}
                events={timelineEvents()}
              />
              <div class="om-manage-list">
                <For each={sortedMeetings()}>
                  {({ m, idx }) => (
                    <div class="om-manage-row">
                      <span class="op-meta">
                        {m.dateLabelEn} · {m.placeEn}
                      </span>
                      <Button
                        tone="quiet"
                        aria-label={"Remove meeting at " + m.placeEn}
                        onClick={() => p.onDeleteMeeting(idx)}
                      >
                        Remove
                      </Button>
                    </div>
                  )}
                </For>
              </div>
            </Show>

            <form onSubmit={submitMeeting} class="op-stack" novalidate>
              <div class="om-form-grid">
                <Input
                  label="Meeting date"
                  type="date"
                  value={meetDate()}
                  onInput={(e) => setMeetDate(e.currentTarget.value)}
                />
                <Input
                  label="Place / channel"
                  value={meetPlace()}
                  placeholder="e.g., Shibuya coffee or #builders"
                  onInput={(e) => {
                    setMeetPlace(e.currentTarget.value);
                    if (meetError()) setMeetError(undefined);
                  }}
                />
              </div>
              <Input
                label="Meeting summary"
                error={meetError()}
                value={meetSummary()}
                placeholder="What you discussed or exchanged"
                onInput={(e) => {
                  setMeetSummary(e.currentTarget.value);
                  if (meetError()) setMeetError(undefined);
                }}
              />
              <Row>
                <Button type="submit" tone="outline">
                  Log meeting
                </Button>
              </Row>
            </form>
          </Stack>
        </Panel>

        <Panel>
          <Stack>
            <div class="op-meta">
              Private notes ({p.contact.dossierNotes.length}) · excluded from
              print
            </div>
            <Show
              when={p.contact.cardNoteEn}
              fallback={
                <Notice status="neutral">
                  Side B of this card has no handwritten memory yet. Edit the
                  card to add one, or save a private dossier note below.
                </Notice>
              }
            >
              {(sideB) => (
                <p class="om-dossier-lead">
                  <strong>Card back:</strong> {sideB()}
                </p>
              )}
            </Show>

            <Show when={p.contact.dossierNotes.length > 0}>
              <div class="om-manage-list">
                <For each={p.contact.dossierNotes}>
                  {(n, i) => (
                    <div class="om-manage-row">
                      <span>{n}</span>
                      <Button
                        tone="quiet"
                        aria-label={"Remove note " + (i() + 1)}
                        onClick={() => p.onDeleteNote(i())}
                      >
                        Remove
                      </Button>
                    </div>
                  )}
                </For>
              </div>
            </Show>

            <form onSubmit={submitNote} class="op-stack" novalidate>
              <Input
                label="Add private note"
                help="Saved locally in your browser. Never included in 91 × 55 mm print output."
                error={noteError()}
                value={draft()}
                placeholder="e.g., Send follow-up link after Tokyo meetup"
                onInput={(e) => {
                  setDraft(e.currentTarget.value);
                  if (noteError()) setNoteError(undefined);
                }}
              />
              <Row>
                <Button type="submit" tone="primary">
                  Save note
                </Button>
              </Row>
            </form>
          </Stack>
        </Panel>
      </Stack>
    </Drawer>
  );
}
