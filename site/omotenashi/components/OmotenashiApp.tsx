import {
  createEffect,
  createMemo,
  createSignal,
  For,
  Match,
  onCleanup,
  Show,
  Switch as Cases,
} from "solid-js";
import {
  AppShell,
  Badge,
  Button,
  Combobox,
  CommandPalette,
  DataTable,
  Disclosure,
  FilterBar,
  Icon,
  Identity,
  Input,
  LiveRegion,
  Notice,
  Pagination,
  Panel,
  RelationshipGraph,
  Row,
  Select,
  Stack,
  Surface,
  Switch,
  type Choice,
  type Command,
  type Density,
  type FilterValues,
  type Theme,
} from "../../../src/solid";
import {
  DEMO_CONTACTS,
  INTRODUCTION_EDGES,
  latestMeeting,
  meshMetrics,
  type Circle,
  type DemoContact,
  type IntroductionEdge,
  type MeetingEntry,
} from "../data/contacts";
import { MeishiCard, PrintPair, type CardLang } from "./MeishiCard";
import { ContactDossier } from "./ContactDossier";
import { ContactEditor } from "./ContactEditor";

type DemoTheme = "overprint-washi" | Theme;
type DemoView = "desk" | "directory" | "network";
const meshGroups = {
  "Print, design & type": ["Print", "Design", "Type"],
  "Art & craft": ["Art", "Craft"],
  "Code & tools": ["Code", "Tools"],
} satisfies Record<string, Circle[]>;
type MeshScope = "all" | keyof typeof meshGroups;

const PAGE_SIZE = 5;
const STORAGE_KEY = "overprint:omotenashi:v1";

const THEME_LIST: readonly { id: DemoTheme; label: string }[] = [
  { id: "overprint-washi", label: "Washi" },
  { id: "overprint-pop", label: "Pop" },
  { id: "overprint-mono", label: "Mono" },
  { id: "overprint-night", label: "Night" },
  { id: "overprint-ink", label: "Ink" },
];

const DENSITY_LIST: readonly { id: Density; label: string }[] = [
  { id: "editorial", label: "Editorial" },
  { id: "comfortable", label: "Comfortable" },
  { id: "compact", label: "Compact" },
];

function cloneSeedContacts(): DemoContact[] {
  return DEMO_CONTACTS.map((c) => ({
    ...c,
    en: { ...c.en },
    ja: c.ja ? { ...c.ja } : undefined,
    dossierNotes: [...c.dossierNotes],
    meetings: c.meetings.map((m) => ({ ...m })),
  }));
}

function cloneSeedEdges(): IntroductionEdge[] {
  return INTRODUCTION_EDGES.map((e) => ({ ...e }));
}

function loadInitialData(): {
  contacts: DemoContact[];
  edges: IntroductionEdge[];
  modified: boolean;
} {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as {
        contacts?: DemoContact[];
        edges?: IntroductionEdge[];
      };
      if (Array.isArray(parsed.contacts) && Array.isArray(parsed.edges)) {
        return {
          contacts: parsed.contacts,
          edges: parsed.edges,
          modified: true,
        };
      }
    }
  } catch {}
  return {
    contacts: cloneSeedContacts(),
    edges: cloneSeedEdges(),
    modified: false,
  };
}

function isBuiltInTheme(t: DemoTheme): t is Theme {
  return t !== "overprint-washi";
}

function readInitialTheme(): DemoTheme {
  const param = new URLSearchParams(location.search).get("theme");
  const candidate = param ? (("overprint-" + param) as DemoTheme) : undefined;
  if (candidate && THEME_LIST.some((t) => t.id === candidate)) return candidate;
  return "overprint-washi";
}

function readInitialDensity(): Density {
  const param = new URLSearchParams(location.search).get(
    "density",
  ) as Density | null;
  if (param && DENSITY_LIST.some((d) => d.id === param)) return param;
  return "editorial";
}

export function OmotenashiApp() {
  const initial = loadInitialData();
  const [contacts, setContacts] = createSignal<DemoContact[]>(initial.contacts);
  const [edges, setEdges] = createSignal<IntroductionEdge[]>(initial.edges);
  const [dirty, setDirty] = createSignal(initial.modified);
  const [theme, setTheme] = createSignal<DemoTheme>(readInitialTheme());
  const [density, setDensity] = createSignal<Density>(readInitialDensity());
  const [paper, setPaper] = createSignal(true);
  const [reduced, setReduced] = createSignal(false);
  const [view, setView] = createSignal<DemoView>("desk");
  const [meshScope, setMeshScope] = createSignal<MeshScope>("all");
  const [selectedId, setSelectedId] = createSignal<string>(
    initial.contacts[0]?.id ?? "",
  );
  const [lang, setLang] = createSignal<CardLang>("en");
  const [flipped, setFlipped] = createSignal(false);
  const [printMode, setPrintMode] = createSignal(false);
  const [filters, setFilters] = createSignal<FilterValues>({});
  const [deskPage, setDeskPage] = createSignal(1);
  const [dossierOpen, setDossierOpen] = createSignal(false);
  const [editorOpen, setEditorOpen] = createSignal(false);
  const [editorMode, setEditorMode] = createSignal<"create" | "edit">("create");
  const [paletteOpen, setPaletteOpen] = createSignal(false);
  const [announcement, setAnnouncement] = createSignal("");
  const [linkTarget, setLinkTarget] = createSignal("");
  const [linkLabel, setLinkLabel] = createSignal("");

  let mainRef!: HTMLElement;
  const narrowQuery = matchMedia("(max-width: 600px)");
  const [isNarrow, setIsNarrow] = createSignal(narrowQuery.matches);
  const onNarrowChange = (e: MediaQueryListEvent) => setIsNarrow(e.matches);
  narrowQuery.addEventListener("change", onNarrowChange);
  onCleanup(() => narrowQuery.removeEventListener("change", onNarrowChange));

  const activeThemeLabel = () =>
    THEME_LIST.find((t) => t.id === theme())?.label ?? "Washi";
  const activeDensityLabel = () =>
    DENSITY_LIST.find((d) => d.id === density())?.label ?? "Editorial";

  const contactById = createMemo(
    () => new Map<string, DemoContact>(contacts().map((c) => [c.id, c])),
  );

  function persist(nextContacts: DemoContact[], nextEdges: IntroductionEdge[]) {
    setContacts(nextContacts);
    setEdges(nextEdges);
    setDirty(true);
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ contacts: nextContacts, edges: nextEdges }),
      );
    } catch {}
  }

  function resetDemo() {
    const seedC = cloneSeedContacts();
    const seedE = cloneSeedEdges();
    setContacts(seedC);
    setEdges(seedE);
    setDirty(false);
    setFilters({});
    setDeskPage(1);
    setSelectedId(seedC[0]?.id ?? "");
    setFlipped(false);
    setPrintMode(false);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
    announce("Restored the 20 synthetic demo contacts.");
  }

  function announce(msg: string) {
    setAnnouncement("");
    queueMicrotask(() => setAnnouncement(msg));
  }

  createEffect(() => {
    document.documentElement.dataset.theme = theme();
    document.documentElement.dataset.motion = reduced() ? "reduce" : "system";
  });

  function onKeyDown(e: KeyboardEvent) {
    if (e.isComposing || e.altKey || document.querySelector("dialog[open]"))
      return;
    if (!e.repeat && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      setPaletteOpen(true);
      return;
    }
    if (
      view() === "desk" &&
      !e.ctrlKey &&
      !e.metaKey &&
      (e.key === "ArrowLeft" || e.key === "ArrowRight")
    ) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        (e.target as HTMLElement | null)?.isContentEditable
      )
        return;
      if (
        (e.target as HTMLElement | null)?.closest(
          "[role=tablist], [role=listbox], .op-combo",
        )
      )
        return;
      e.preventDefault();
      stepContact(e.key === "ArrowRight" ? 1 : -1);
    }
  }
  window.addEventListener("keydown", onKeyDown);
  onCleanup(() => window.removeEventListener("keydown", onKeyDown));

  const filteredContacts = createMemo(() => {
    const f = filters();
    return contacts().filter((c) => {
      if (f.status && c.status !== f.status) return false;
      if (f.circle && c.circle !== f.circle) return false;
      if (f.city && c.cityKey !== f.city) return false;
      if (f.cardLang === "bilingual" && !c.ja) return false;
      if (f.cardLang === "en-only" && c.ja) return false;
      return true;
    });
  });

  const totalPages = createMemo(() =>
    Math.max(1, Math.ceil(filteredContacts().length / PAGE_SIZE)),
  );

  const clampedPage = createMemo(() => Math.min(deskPage(), totalPages()));

  const pageContacts = createMemo(() => {
    const start = (clampedPage() - 1) * PAGE_SIZE;
    return filteredContacts().slice(start, start + PAGE_SIZE);
  });

  const deskContact = createMemo<DemoContact | undefined>(() => {
    const list = filteredContacts();
    if (!list.length) return undefined;
    return list.find((c) => c.id === selectedId()) ?? list[0];
  });

  const activeContact = createMemo<DemoContact | undefined>(() => {
    if (view() === "desk") return deskContact();
    return contactById().get(selectedId()) ?? contacts()[0];
  });

  const activeIndex = createMemo(() => {
    const cur = activeContact();
    if (!cur) return 0;
    const idx = filteredContacts().findIndex((c) => c.id === cur.id);
    return idx >= 0 ? idx : 0;
  });

  const activeIntroducer = createMemo(() => {
    const id = activeContact()?.introducedById;
    return id ? contactById().get(id) : undefined;
  });

  function chooseContact(id: string, switchToDesk = false) {
    const target = contactById().get(id);
    if (!target) return;
    if (!filteredContacts().some((c) => c.id === id)) setFilters({});
    setSelectedId(id);
    setFlipped(false);
    const idx = filteredContacts().findIndex((c) => c.id === id);
    if (idx >= 0) setDeskPage(Math.floor(idx / PAGE_SIZE) + 1);
    if (switchToDesk) {
      setPrintMode(false);
      setView("desk");
    }
    announce("Selected " + target.en.name + ", " + target.metWhere + ".");
  }

  function openCreateDialog() {
    setDossierOpen(false);
    setEditorMode("create");
    setEditorOpen(true);
  }

  function openEditDialog() {
    if (!activeContact()) return;
    setDossierOpen(false);
    setEditorMode("edit");
    setEditorOpen(true);
  }

  function saveContact(saved: DemoContact, mode: "create" | "edit") {
    const nextContacts =
      mode === "create"
        ? [saved, ...contacts()]
        : contacts().map((c) => (c.id === saved.id ? saved : c));
    let nextEdges = [...edges()];
    if (saved.introducedById) {
      const exists = nextEdges.some(
        (e) =>
          (e.from === saved.id && e.to === saved.introducedById) ||
          (e.to === saved.id && e.from === saved.introducedById),
      );
      if (!exists) {
        nextEdges.push({
          from: saved.introducedById,
          to: saved.id,
          label: saved.metWhere,
          weight: 1,
        });
      }
    }
    persist(nextContacts, nextEdges);
    setEditorOpen(false);
    chooseContact(saved.id);
    announce(
      mode === "create"
        ? "Created card for " + saved.en.name + "."
        : "Updated card for " + saved.en.name + ".",
    );
  }

  function deleteContact(id: string) {
    const target = contactById().get(id);
    const nextContacts = contacts()
      .filter((c) => c.id !== id)
      .map((c) =>
        c.introducedById === id ? { ...c, introducedById: undefined } : c,
      );
    const nextEdges = edges().filter((e) => e.from !== id && e.to !== id);
    persist(nextContacts, nextEdges);
    setEditorOpen(false);
    setDossierOpen(false);
    setSelectedId(nextContacts[0]?.id ?? "");
    setFlipped(false);
    announce("Removed " + (target?.en.name ?? "contact") + ".");
  }

  function mutateActiveContact(
    fn: (c: DemoContact) => DemoContact,
    msg: string,
  ) {
    const cur = activeContact();
    if (!cur) return;
    const nextContacts = contacts().map((c) => (c.id === cur.id ? fn(c) : c));
    persist(nextContacts, edges());
    announce(msg);
  }

  function addNote(text: string) {
    const cur = activeContact();
    if (!cur) return;
    mutateActiveContact(
      (c) => ({ ...c, dossierNotes: [text, ...c.dossierNotes] }),
      "Saved private note for " + cur.en.name + ".",
    );
  }

  function deleteNote(index: number) {
    const cur = activeContact();
    if (!cur) return;
    mutateActiveContact(
      (c) => ({
        ...c,
        dossierNotes: c.dossierNotes.filter((_, i) => i !== index),
      }),
      "Removed private note for " + cur.en.name + ".",
    );
  }

  function addMeeting(entry: MeetingEntry) {
    const cur = activeContact();
    if (!cur) return;
    mutateActiveContact(
      (c) => ({ ...c, meetings: [entry, ...c.meetings] }),
      "Logged meeting with " + cur.en.name + ".",
    );
  }

  function deleteMeeting(index: number) {
    const cur = activeContact();
    if (!cur) return;
    mutateActiveContact(
      (c) => ({ ...c, meetings: c.meetings.filter((_, i) => i !== index) }),
      "Removed meeting for " + cur.en.name + ".",
    );
  }

  function addMeshEdge(e: Event) {
    e.preventDefault();
    const cur = meshActiveContact();
    const otherId = linkTarget();
    if (!cur || !otherId || otherId === cur.id || !scopedNodeIds().has(otherId))
      return;
    const exists = edges().some(
      (edge) =>
        (edge.from === cur.id && edge.to === otherId) ||
        (edge.to === cur.id && edge.from === otherId),
    );
    if (exists) return;
    const label = linkLabel().trim() || "Shared project";
    const nextEdges = [
      ...edges(),
      { from: cur.id, to: otherId, label, weight: 1 },
    ];
    persist(contacts(), nextEdges);
    setLinkTarget("");
    setLinkLabel("");
    announce(
      "Connected " +
        cur.en.name +
        " and " +
        (contactById().get(otherId)?.en.name ?? otherId) +
        ".",
    );
  }

  function removeMeshEdge(from: string, to: string) {
    const nextEdges = edges().filter(
      (e) =>
        !((e.from === from && e.to === to) || (e.from === to && e.to === from)),
    );
    persist(contacts(), nextEdges);
    announce("Removed mesh link.");
  }

  function updateFilters(next: FilterValues) {
    setFilters(next);
    setDeskPage(1);
    setFlipped(false);
    const matching = filteredContacts();
    if (matching.length === 0) {
      setPrintMode(false);
    } else if (!matching.some((c) => c.id === selectedId())) {
      setSelectedId(matching[0].id);
    }
    announce("Updated contact filters.");
  }

  function stepContact(delta: -1 | 1) {
    const list = filteredContacts();
    if (list.length <= 1) return;
    const idx = activeIndex();
    const nextIdx = (idx + delta + list.length) % list.length;
    chooseContact(list[nextIdx].id, false);
  }

  function toggleFlip() {
    const cur = activeContact();
    if (!cur) return;
    const next = !flipped();
    setPrintMode(false);
    setFlipped(next);
    announce(
      next
        ? "Showing Side B personal note for " + cur.en.name + "."
        : "Showing Side A public card for " + cur.en.name + ".",
    );
  }

  function switchLang(next: CardLang) {
    setLang(next);
    const cur = activeContact();
    announce(
      next === "ja"
        ? cur?.ja
          ? "Switched card language to Japanese."
          : "Switched to Japanese; " +
            (cur?.en.name ?? "this contact") +
            " has an English-only card."
        : "Switched card language to English.",
    );
  }

  const statusOptions = createMemo<Choice[]>(() => {
    const counts = new Map<string, number>();
    for (const c of contacts())
      counts.set(c.status, (counts.get(c.status) ?? 0) + 1);
    return [...counts.entries()].map(([value, count]) => ({
      value,
      label: value,
      count,
    }));
  });

  const cityOptions = createMemo<Choice[]>(() => {
    const counts = new Map<string, number>();
    for (const c of contacts())
      counts.set(c.cityKey, (counts.get(c.cityKey) ?? 0) + 1);
    return [...counts.entries()].map(([value, count]) => ({
      value,
      label: value,
      count,
    }));
  });

  const circleOptions = createMemo<Choice[]>(() => {
    const counts = new Map<string, number>();
    for (const c of contacts())
      counts.set(c.circle, (counts.get(c.circle) ?? 0) + 1);
    return [...counts.entries()].map(([value, count]) => ({
      value,
      label: value,
      count,
    }));
  });

  const cardLangOptions = createMemo<Choice[]>(() => [
    {
      value: "bilingual",
      label: "EN + JP",
      count: contacts().filter((c) => Boolean(c.ja)).length,
    },
    {
      value: "en-only",
      label: "EN only",
      count: contacts().filter((c) => !c.ja).length,
    },
  ]);

  const jumpOptions = createMemo<Choice[]>(() =>
    contacts().map((c) => ({
      value: c.id,
      label: c.en.name + " · " + c.metWhere,
      keywords: [
        c.en.organization,
        c.en.role,
        c.cityKey,
        c.metWhere,
        c.status,
        c.circle,
        c.ja?.name ?? "",
        c.ja?.kana ?? "",
      ].join(" "),
    })),
  );

  const scopedMeshContacts = createMemo(() => {
    const scope = meshScope();
    if (scope === "all") return contacts();
    const circles: readonly Circle[] = meshGroups[scope];
    return contacts().filter((c) => circles.includes(c.circle));
  });

  const scopedNodeIds = createMemo(
    () => new Set(scopedMeshContacts().map((c) => c.id)),
  );

  const graphNodes = createMemo(() =>
    scopedMeshContacts().map((c) => ({
      id: c.id,
      label: c.en.name,
      subtitle: c.metWhere,
      avatar: c.avatar,
    })),
  );

  const graphEdges = createMemo(() =>
    edges().filter(
      (e) => scopedNodeIds().has(e.from) && scopedNodeIds().has(e.to),
    ),
  );

  const meshActiveContact = createMemo(() => {
    const cur = activeContact();
    if (cur && scopedNodeIds().has(cur.id)) return cur;
    return scopedMeshContacts()[0];
  });

  const selectedEdges = createMemo(() => {
    const cur = meshActiveContact();
    if (!cur) return [];
    return graphEdges().filter((e) => e.from === cur.id || e.to === cur.id);
  });

  const activeMeshStats = createMemo(() => {
    const cur = meshActiveContact();
    if (!cur) return { direct: 0, twoHop: 0, pathFromAnchor: null };
    const anchor = scopedMeshContacts()[0].id;
    return meshMetrics(cur.id, graphEdges(), anchor);
  });

  const availableLinkTargets = createMemo(() => {
    const cur = meshActiveContact();
    if (!cur) return [];
    const linked = new Set<string>([cur.id]);
    for (const e of edges()) {
      if (e.from === cur.id) linked.add(e.to);
      if (e.to === cur.id) linked.add(e.from);
    }
    return [
      { value: "", label: "Select contact to connect…" },
      ...scopedMeshContacts()
        .filter((c) => !linked.has(c.id))
        .map((c) => ({ value: c.id, label: c.en.name + " · " + c.cityKey })),
    ];
  });

  const meshScopeItems = createMemo(() => [
    { id: "all" as const, label: "Full mesh (" + contacts().length + ")" },
    ...Object.keys(meshGroups).map((label) => ({
      id: label as keyof typeof meshGroups,
      label,
    })),
  ]);

  const commands = createMemo<Command[]>(() => [
    {
      label: "New contact card",
      group: "Card actions",
      keywords: "add create new card contact",
      run: openCreateDialog,
    },
    ...(activeContact()
      ? [
          {
            label: "Edit " + activeContact()!.en.name,
            group: "Card actions",
            keywords: "edit update modify card",
            run: openEditDialog,
          },
          {
            label: flipped()
              ? "Show Side A (Public card)"
              : "Flip to Side B (Personal note)",
            group: "Card actions",
            keywords: "flip side note back front",
            run: toggleFlip,
          },
          {
            label: printMode()
              ? "Exit Print view"
              : "Open 91 × 55 mm Print view",
            group: "Card actions",
            keywords: "print pair meishi 91x55",
            run: () => {
              setView("desk");
              setPrintMode(!printMode());
            },
          },
          {
            label: "Open dossier drawer",
            group: "Card actions",
            keywords: "notes meetings timeline drawer",
            run: () => setDossierOpen(true),
          },
        ]
      : []),
    {
      label:
        lang() === "en"
          ? "Switch card to Japanese (JP)"
          : "Switch card to English (EN)",
      group: "Card actions",
      keywords: "language japanese english jp en",
      run: () => switchLang(lang() === "en" ? "ja" : "en"),
    },
    {
      label: "Reset demo data",
      group: "Card actions",
      keywords: "reset restore seed contacts",
      run: resetDemo,
    },
    ...contacts().map((c) => ({
      label: c.en.name,
      subtitle: c.metWhere + " · " + c.cityKey,
      avatar: c.avatar,
      group: "Contacts",
      keywords: [
        c.circle,
        c.status,
        c.cityKey,
        c.metWhere,
        c.en.organization,
        c.ja?.name ?? "",
      ].join(" "),
      run: () => chooseContact(c.id, true),
    })),
    {
      label: "Card desk",
      group: "Views",
      keywords: "desk meishi cards",
      run: () => setView("desk"),
    },
    {
      label: "Directory table",
      group: "Views",
      keywords: "table list contacts",
      run: () => setView("directory"),
    },
    {
      label: "Introductions mesh",
      group: "Views",
      keywords: "graph relationships network matrix mesh",
      run: () => setView("network"),
    },
    ...THEME_LIST.map((t) => ({
      label: "Use " + t.label + " theme",
      subtitle: t.id,
      group: "Theme",
      keywords: "theme palette " + t.id,
      run: () => {
        setTheme(t.id);
        announce("Theme switched to " + t.label + ".");
      },
    })),
    ...DENSITY_LIST.map((d) => ({
      label: "Use " + d.label + " density",
      group: "View",
      keywords: "density spacing " + d.id,
      run: () => {
        setDensity(d.id);
        announce("Density switched to " + d.label + ".");
      },
    })),
    {
      label: paper() ? "Disable paper finish" : "Enable paper finish",
      group: "View",
      keywords: "grain paper texture",
      run: () => setPaper(!paper()),
    },
    {
      label: reduced() ? "Use system motion" : "Enable reduced motion",
      group: "View",
      keywords: "motion animation accessibility",
      run: () => setReduced(!reduced()),
    },
  ]);

  function viewHeading() {
    if (view() === "directory") return "Directory";
    if (view() === "network") return "Introductions";
    return "Card desk";
  }

  return (
    <>
      <div
        class="om-screen-only"
        data-theme={isBuiltInTheme(theme()) ? undefined : theme()}
      >
        <Surface
          theme={isBuiltInTheme(theme()) ? (theme() as Theme) : undefined}
          finish={paper() ? "paper" : "flat"}
          density={density()}
          motion={reduced() ? "reduce" : "system"}
        >
          <div class="om-app-frame">
            <a
              href="#omotenashi-main"
              class="om-skip"
              onClick={(e) => {
                e.preventDefault();
                mainRef?.focus();
              }}
            >
              Skip to content
            </a>

            <header class="om-mast">
              <div class="om-brand">
                <span class="om-mark" aria-hidden="true">
                  お<span class="om-dot" />
                </span>
                <div class="om-brand-copy">
                  <strong class="om-brand-name">Omotenashi</strong>
                  <span class="op-meta">
                    <a href="./#guide">Overprint gallery</a> · SolidJS address
                    book
                  </span>
                </div>
              </div>

              {(() => {
                const controls = () => (
                  <div class="om-controls-strip">
                    <div class="om-seg-group" role="group" aria-label="Theme">
                      <For each={THEME_LIST}>
                        {(item) => (
                          <Button
                            tone="outline"
                            aria-pressed={theme() === item.id}
                            onClick={() => {
                              setTheme(item.id);
                              announce("Theme switched to " + item.label + ".");
                            }}
                          >
                            {item.label}
                          </Button>
                        )}
                      </For>
                    </div>
                    <div class="om-seg-group" role="group" aria-label="Density">
                      <For each={DENSITY_LIST}>
                        {(item) => (
                          <Button
                            tone="outline"
                            aria-pressed={density() === item.id}
                            onClick={() => {
                              setDensity(item.id);
                              announce(
                                "Density switched to " + item.label + ".",
                              );
                            }}
                          >
                            {item.label}
                          </Button>
                        )}
                      </For>
                    </div>
                    <div class="om-toggles">
                      <Switch
                        label="Paper"
                        checked={paper()}
                        onChange={setPaper}
                      />
                      <Switch
                        label="Reduce motion"
                        checked={reduced()}
                        onChange={setReduced}
                      />
                      <Show when={dirty()}>
                        <Button tone="quiet" onClick={resetDemo}>
                          Reset demo
                        </Button>
                      </Show>
                    </div>
                  </div>
                );
                return (
                  <Show
                    when={!isNarrow()}
                    fallback={
                      <div class="om-appearance-mobile">
                        <Disclosure
                          label={
                            "Appearance · " +
                            activeThemeLabel() +
                            " · " +
                            activeDensityLabel()
                          }
                        >
                          {controls()}
                        </Disclosure>
                      </div>
                    }
                  >
                    <div class="om-appearance-desktop">{controls()}</div>
                  </Show>
                );
              })()}
            </header>

            <main
              id="omotenashi-main"
              ref={mainRef}
              tabIndex={-1}
              aria-label={viewHeading()}
              class="om-main"
            >
              <AppShell
                title="Omotenashi"
                items={[
                  {
                    id: "desk",
                    label: "Card desk",
                    count: filteredContacts().length,
                  },
                  {
                    id: "directory",
                    label: "Directory",
                    count: contacts().length,
                  },
                  { id: "network", label: "Network", count: edges().length },
                ]}
                value={view()}
                onChange={(next) => setView(next as DemoView)}
                toolbar={
                  <>
                    <Button
                      tone="primary"
                      onClick={(e) => {
                        e.currentTarget.focus({ preventScroll: true });
                        openCreateDialog();
                      }}
                    >
                      <Icon name="plus" size={16} />
                      New card
                    </Button>
                    <div
                      class="om-seg-group"
                      role="group"
                      aria-label="Card language"
                    >
                      <Button
                        tone="outline"
                        aria-pressed={lang() === "en"}
                        onClick={() => switchLang("en")}
                      >
                        EN
                      </Button>
                      <Button
                        tone="outline"
                        aria-pressed={lang() === "ja"}
                        onClick={() => switchLang("ja")}
                      >
                        JP
                      </Button>
                    </div>
                    <Show when={view() === "desk" && activeContact()}>
                      <Button
                        tone="outline"
                        aria-pressed={printMode()}
                        onClick={() => {
                          setPrintMode(!printMode());
                          announce(
                            !printMode()
                              ? "Returned to interactive card view."
                              : "Showing 91 × 55 mm print preview.",
                          );
                        }}
                      >
                        <Icon name="printer" size={16} />
                        Print view
                      </Button>
                    </Show>
                    <Button
                      tone="outline"
                      onClick={(e) => {
                        e.currentTarget.focus({ preventScroll: true });
                        setPaletteOpen(true);
                      }}
                    >
                      <Icon name="search" size={16} />
                      Jump (⌘K)
                    </Button>
                  </>
                }
              >
                <Cases>
                  <Match when={view() === "desk"}>
                    <Stack>
                      <div class="om-view-head">
                        <div>
                          <div class="op-meta">
                            Fictional studio directory · {contacts().length}{" "}
                            contacts (local browser state)
                          </div>
                          <h1 class="om-h1">Card desk</h1>
                        </div>
                        <div class="om-jump-box">
                          <Combobox
                            label="Jump to contact"
                            placeholder="Search name, city, or place met"
                            options={jumpOptions()}
                            value={activeContact()?.id}
                            onChange={(id) => chooseContact(id, false)}
                          />
                        </div>
                      </div>

                      <Show
                        when={contacts().length > 0}
                        fallback={
                          <Panel>
                            <Stack>
                              <Notice status="neutral">
                                Your address book is empty. Create a new meishi
                                card or restore the 20 synthetic demo contacts.
                              </Notice>
                              <Row>
                                <Button
                                  tone="primary"
                                  onClick={openCreateDialog}
                                >
                                  Create first card
                                </Button>
                                <Button tone="outline" onClick={resetDemo}>
                                  Reset demo
                                </Button>
                              </Row>
                            </Stack>
                          </Panel>
                        }
                      >
                        <div class="om-desk-grid">
                          <div class="om-desk-primary">
                            <Show
                              when={deskContact()}
                              fallback={
                                <Panel>
                                  <Stack>
                                    <div class="op-meta">0 matching cards</div>
                                    <Notice status="neutral">
                                      No cards match the active filters. Remove
                                      a filter or reset to inspect all{" "}
                                      {contacts().length} cards.
                                    </Notice>
                                    <Row>
                                      <Button
                                        tone="primary"
                                        onClick={() => updateFilters({})}
                                      >
                                        Reset filters
                                      </Button>
                                    </Row>
                                  </Stack>
                                </Panel>
                              }
                            >
                              {(cur) => (
                                <Show
                                  when={!printMode()}
                                  fallback={
                                    <PrintPair
                                      contact={cur()}
                                      onPrint={() => window.print()}
                                      onPrev={() => stepContact(-1)}
                                      onNext={() => stepContact(1)}
                                      canStep={filteredContacts().length > 1}
                                    />
                                  }
                                >
                                  <MeishiCard
                                    contact={cur()}
                                    lang={lang()}
                                    flipped={flipped()}
                                    index={activeIndex()}
                                    total={filteredContacts().length}
                                    introducerName={activeIntroducer()?.en.name}
                                    extraNotesCount={cur().dossierNotes.length}
                                    onFlip={toggleFlip}
                                    onPrev={() => stepContact(-1)}
                                    onNext={() => stepContact(1)}
                                    canStep={filteredContacts().length > 1}
                                    onOpenDossier={() => setDossierOpen(true)}
                                    onEdit={openEditDialog}
                                    onSelectIntroducer={() => {
                                      const intro = activeIntroducer();
                                      if (intro) chooseContact(intro.id, false);
                                    }}
                                  />
                                </Show>
                              )}
                            </Show>
                          </div>

                          <div class="om-desk-index">
                            <Stack>
                              <FilterBar
                                label="Filter cards"
                                value={filters()}
                                onChange={updateFilters}
                                resultCount={filteredContacts().length}
                                facets={[
                                  {
                                    key: "status",
                                    label: "Status",
                                    options: statusOptions(),
                                  },
                                  {
                                    key: "circle",
                                    label: "Circle",
                                    options: circleOptions(),
                                  },
                                  {
                                    key: "city",
                                    label: "City",
                                    options: cityOptions(),
                                  },
                                  {
                                    key: "cardLang",
                                    label: "Card",
                                    options: cardLangOptions(),
                                  },
                                ]}
                              />

                              <Show
                                when={filteredContacts().length > 0}
                                fallback={
                                  <Notice status="neutral">
                                    No cards match the active filters. Remove a
                                    status, circle, city, or card filter above,
                                    or use Clear all filters.
                                  </Notice>
                                }
                              >
                                <div
                                  class="om-contact-list"
                                  role="list"
                                  aria-label="Contacts"
                                >
                                  <For each={pageContacts()}>
                                    {(contact, i) => {
                                      const globalIdx = () =>
                                        (clampedPage() - 1) * PAGE_SIZE +
                                        i() +
                                        1;
                                      return (
                                        <div role="listitem">
                                          <button
                                            type="button"
                                            class="om-contact-row"
                                            aria-pressed={
                                              deskContact()?.id === contact.id
                                            }
                                            onClick={() =>
                                              chooseContact(contact.id, false)
                                            }
                                          >
                                            <span class="op-meta om-row-idx">
                                              {String(globalIdx()).padStart(
                                                2,
                                                "0",
                                              )}
                                            </span>
                                            <Identity
                                              label={
                                                lang() === "ja" && contact.ja
                                                  ? contact.ja.name
                                                  : contact.en.name
                                              }
                                              subtitle={
                                                contact.metWhere +
                                                " · " +
                                                contact.cityKey
                                              }
                                              avatar={contact.avatar}
                                            />
                                            <span class="om-row-badges">
                                              <Show
                                                when={
                                                  contact.status === "Not met"
                                                }
                                              >
                                                <Badge status="pending">
                                                  Not met
                                                </Badge>
                                              </Show>
                                              <Badge status="neutral">
                                                {contact.ja ? "EN/JP" : "EN"}
                                              </Badge>
                                              <Show when={!contact.cardNoteEn}>
                                                <Badge status="neutral">
                                                  No note
                                                </Badge>
                                              </Show>
                                            </span>
                                          </button>
                                        </div>
                                      );
                                    }}
                                  </For>
                                </div>
                                <Show when={totalPages() > 1}>
                                  <Pagination
                                    page={clampedPage()}
                                    total={totalPages()}
                                    onChange={setDeskPage}
                                  />
                                </Show>
                              </Show>
                            </Stack>
                          </div>
                        </div>
                      </Show>
                    </Stack>
                  </Match>

                  <Match when={view() === "directory"}>
                    <Stack>
                      <div class="om-view-head">
                        <div>
                          <div class="op-meta">
                            All {contacts().length} contacts · missing dates
                            sort last as em dash
                          </div>
                          <h1 class="om-h1">Directory</h1>
                        </div>
                      </div>

                      <FilterBar
                        label="Filter directory"
                        value={filters()}
                        onChange={updateFilters}
                        resultCount={filteredContacts().length}
                        facets={[
                          {
                            key: "status",
                            label: "Status",
                            options: statusOptions(),
                          },
                          {
                            key: "circle",
                            label: "Circle",
                            options: circleOptions(),
                          },
                          {
                            key: "city",
                            label: "City",
                            options: cityOptions(),
                          },
                          {
                            key: "cardLang",
                            label: "Card",
                            options: cardLangOptions(),
                          },
                        ]}
                      />

                      <DataTable
                        caption="Studio contacts · meetings and last seen"
                        rows={filteredContacts()}
                        empty="No contacts match the active filters. Clear a filter above to see all cards."
                        columns={[
                          {
                            label: "Contact",
                            sortBy: (c) => c.en.name,
                            cell: (c) => (
                              <button
                                type="button"
                                class="om-table-person"
                                onClick={() => chooseContact(c.id, true)}
                              >
                                <Identity
                                  label={c.en.name}
                                  subtitle={c.metWhere}
                                  avatar={c.avatar}
                                />
                              </button>
                            ),
                          },
                          {
                            label: "City",
                            sortBy: (c) => c.cityKey,
                            cell: (c) => c.cityKey,
                          },
                          {
                            label: "Last met",
                            sortBy: (c) => latestMeeting(c)?.dateIso ?? null,
                            cell: (c) => latestMeeting(c)?.dateLabelEn ?? "—",
                          },
                          {
                            label: "Meetings",
                            numeric: true,
                            sortBy: (c) => c.meetings.length,
                            cell: (c) => c.meetings.length,
                          },
                          {
                            label: "Status",
                            secondary: true,
                            sortBy: (c) => c.status,
                            cell: (c) => c.status,
                          },
                          {
                            label: "Circle",
                            secondary: true,
                            sortBy: (c) => c.circle,
                            cell: (c) => c.circle,
                          },
                          {
                            label: "Introduced by",
                            secondary: true,
                            sortBy: (c) =>
                              c.introducedById
                                ? (contactById().get(c.introducedById)?.en
                                    .name ?? null)
                                : null,
                            cell: (c) =>
                              c.introducedById
                                ? (contactById().get(c.introducedById)?.en
                                    .name ?? "—")
                                : c.status === "Not met"
                                  ? "Following"
                                  : "Direct meet",
                          },
                        ]}
                      />
                    </Stack>
                  </Match>

                  <Match when={view() === "network"}>
                    <Stack>
                      <div class="om-view-head">
                        <div>
                          <div class="op-meta">
                            {graphNodes().length} nodes · {graphEdges().length}{" "}
                            links · Network and Matrix views
                          </div>
                          <h1 class="om-h1">Introductions</h1>
                        </div>
                        <div
                          class="om-seg-group"
                          role="group"
                          aria-label="Mesh scope"
                        >
                          <For each={meshScopeItems()}>
                            {(s) => (
                              <Button
                                tone="outline"
                                aria-pressed={meshScope() === s.id}
                                onClick={() => setMeshScope(s.id)}
                              >
                                {s.label}
                              </Button>
                            )}
                          </For>
                        </div>
                      </div>

                      <Show when={meshActiveContact()}>
                        {(meshCur) => (
                          <div class="om-network-grid">
                            <Panel>
                              <RelationshipGraph
                                label="Studio introductions"
                                nodes={graphNodes()}
                                edges={graphEdges()}
                                value={meshCur().id}
                                onChange={(id) => chooseContact(id, false)}
                              />
                            </Panel>

                            <Panel>
                              <Stack>
                                <Row>
                                  <span class="op-meta">Selected node</span>
                                  <Badge
                                    status={
                                      meshCur().status === "Not met"
                                        ? "pending"
                                        : "neutral"
                                    }
                                  >
                                    {meshCur().status}
                                  </Badge>
                                </Row>
                                <Identity
                                  label={meshCur().en.name}
                                  subtitle={
                                    meshCur().en.organization +
                                    " · " +
                                    meshCur().cityKey
                                  }
                                  avatar={meshCur().avatar}
                                />
                                <p class="om-muted-copy">
                                  <strong>Context:</strong> {meshCur().metWhere}
                                </p>
                                <Show when={meshCur().cardNoteEn}>
                                  {(note) => (
                                    <p class="om-mesh-note">“{note()}”</p>
                                  )}
                                </Show>
                                <Show when={meshCur().dossierNotes.length > 0}>
                                  <ul class="om-notes-list">
                                    <For each={meshCur().dossierNotes}>
                                      {(n) => <li>{n}</li>}
                                    </For>
                                  </ul>
                                </Show>
                                <Show
                                  when={selectedEdges().length > 0}
                                  fallback={
                                    <Notice status="neutral">
                                      Met directly — no recorded introduction or
                                      shared link in this mesh.
                                    </Notice>
                                  }
                                >
                                  <div class="om-mesh-stats">
                                    <div class="op-meta">
                                      {activeMeshStats().direct} direct ·
                                      reaches {activeMeshStats().twoHop} of{" "}
                                      {Math.max(1, graphNodes().length - 1)} in
                                      2 hops
                                    </div>
                                    <Show
                                      when={
                                        activeMeshStats().pathFromAnchor &&
                                        activeMeshStats().pathFromAnchor!
                                          .length > 1
                                      }
                                    >
                                      <div class="om-path-line">
                                        <strong>
                                          Path from{" "}
                                          {scopedMeshContacts()[0].en.name}:
                                        </strong>{" "}
                                        {activeMeshStats()
                                          .pathFromAnchor!.map(
                                            (id) =>
                                              contactById().get(id)?.en.name ??
                                              id,
                                          )
                                          .join(" → ")}
                                      </div>
                                    </Show>
                                  </div>
                                </Show>

                                <Disclosure
                                  label={
                                    "Manage links (" +
                                    selectedEdges().length +
                                    ")"
                                  }
                                >
                                  <Stack>
                                    <Show when={selectedEdges().length > 0}>
                                      <div class="om-manage-list">
                                        <For each={selectedEdges()}>
                                          {(edge) => {
                                            const otherId =
                                              edge.from === meshCur().id
                                                ? edge.to
                                                : edge.from;
                                            const other =
                                              contactById().get(otherId);
                                            return (
                                              <div class="om-manage-row">
                                                <span>
                                                  <strong>
                                                    {other?.en.name ?? otherId}
                                                  </strong>
                                                  <span class="om-hop-label">
                                                    {" "}
                                                    — {edge.label}
                                                  </span>
                                                </span>
                                                <Button
                                                  tone="quiet"
                                                  aria-label={
                                                    "Unlink " +
                                                    (other?.en.name ?? otherId)
                                                  }
                                                  onClick={() =>
                                                    removeMeshEdge(
                                                      edge.from,
                                                      edge.to,
                                                    )
                                                  }
                                                >
                                                  Unlink
                                                </Button>
                                              </div>
                                            );
                                          }}
                                        </For>
                                      </div>
                                    </Show>
                                    <Show
                                      when={availableLinkTargets().length > 1}
                                    >
                                      <form
                                        onSubmit={addMeshEdge}
                                        class="op-stack"
                                      >
                                        <Select
                                          label="Connect to"
                                          value={linkTarget()}
                                          options={availableLinkTargets()}
                                          onChange={setLinkTarget}
                                        />
                                        <Input
                                          label="Shared context"
                                          value={linkLabel()}
                                          placeholder="e.g., Tokyo studio coffee"
                                          onInput={(e) =>
                                            setLinkLabel(e.currentTarget.value)
                                          }
                                        />
                                        <Row>
                                          <Button
                                            type="submit"
                                            tone="outline"
                                            disabled={!linkTarget()}
                                          >
                                            Add link
                                          </Button>
                                        </Row>
                                      </form>
                                    </Show>
                                  </Stack>
                                </Disclosure>

                                <Row>
                                  <Button
                                    tone="primary"
                                    onClick={() =>
                                      chooseContact(meshCur().id, true)
                                    }
                                  >
                                    Inspect card
                                  </Button>
                                  <Button
                                    onClick={() => {
                                      setSelectedId(meshCur().id);
                                      openEditDialog();
                                    }}
                                  >
                                    Edit card
                                  </Button>
                                  <Button
                                    tone="outline"
                                    onClick={() => {
                                      setSelectedId(meshCur().id);
                                      setDossierOpen(true);
                                    }}
                                  >
                                    Open dossier
                                  </Button>
                                </Row>
                              </Stack>
                            </Panel>
                          </div>
                        )}
                      </Show>
                    </Stack>
                  </Match>
                </Cases>
              </AppShell>
            </main>
          </div>

          <Show when={activeContact()}>
            {(cur) => (
              <ContactDossier
                open={dossierOpen()}
                contact={cur()}
                introducer={activeIntroducer()}
                onClose={() => setDossierOpen(false)}
                onEditContact={openEditDialog}
                onDeleteContact={deleteContact}
                onAddNote={addNote}
                onDeleteNote={deleteNote}
                onAddMeeting={addMeeting}
                onDeleteMeeting={deleteMeeting}
                onJumpContact={(id) => {
                  setDossierOpen(false);
                  chooseContact(id, true);
                }}
              />
            )}
          </Show>

          <ContactEditor
            open={editorOpen()}
            mode={editorMode()}
            initial={activeContact()}
            contacts={contacts()}
            onClose={() => setEditorOpen(false)}
            onSave={saveContact}
            onDelete={deleteContact}
          />

          <Show when={paletteOpen()}>
            <CommandPalette
              open
              grouped
              commands={commands()}
              onClose={() => setPaletteOpen(false)}
            />
          </Show>

          <LiveRegion message={announcement()} priority="polite" />
        </Surface>
      </div>

      <Show when={activeContact()}>
        {(cur) => (
          <section
            id="om-print-sheet"
            class="om-print-only"
            aria-label="Printable 91 by 55 millimetre business card"
          >
            <PrintPair contact={cur()} />
          </section>
        )}
      </Show>
    </>
  );
}
