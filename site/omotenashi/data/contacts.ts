export const CIRCLES = [
  "Print",
  "Design",
  "Art",
  "Tools",
  "Craft",
  "Type",
  "Code",
] as const;
export type Circle = (typeof CIRCLES)[number];

export type MeetStatus = "Met in person" | "Online" | "Not met";

export type EmblemKind =
  "grid" | "arch" | "compass" | "wave" | "fold" | "seal" | "orbit" | "lattice";

export interface CardFace {
  name: string;
  kana?: string;
  role: string;
  organization: string;
  city: string;
  contactLine: string;
}

export interface MeetingEntry {
  dateIso: string;
  dateLabelEn: string;
  dateLabelJa?: string;
  placeEn: string;
  placeJa?: string;
  summaryEn: string;
  summaryJa?: string;
}

export interface DemoContact {
  id: string;
  avatar: string;
  circle: Circle;
  status: MeetStatus;
  cityKey: string;
  metWhere: string;
  emblem: EmblemKind;
  en: CardFace;
  ja?: CardFace;
  cardNoteEn?: string;
  cardNoteJa?: string;
  dossierNotes: string[];
  introducedById?: string;
  meetings: MeetingEntry[];
}

export interface IntroductionEdge {
  from: string;
  to: string;
  label: string;
  weight: number;
  fromCard?: boolean;
}

// All people, introductions and meeting notes in this sample are fictional.
type Entry = [
  name: string,
  role: string,
  city: string,
  circle: Circle,
  emblem: EmblemKind,
  where: string,
  note: string,
  via: string | undefined,
  japanese?: [string, string, string, string, string],
];
const entries: Entry[] = [
  [
    "Aiko Tanaka",
    "Bookbinder",
    "Kyoto",
    "Print",
    "fold",
    "Kyoto book fair",
    "She taught me the four-hole stitch on a scrap of paper. I still use it as a bookmark.",
    undefined,
    [
      "田中 藍子",
      "たなか あいこ",
      "製本家",
      "京都",
      "四つ目綴じを教えてくれた。あの紙は今もしおりにしている。",
    ],
  ],
  [
    "Ren Mori",
    "Architect",
    "Tokyo",
    "Design",
    "grid",
    "Tokyo studio walk",
    "He draws the floor plan of every café he visits.",
    "aiko",
    [
      "森 蓮",
      "もり れん",
      "建築家",
      "東京",
      "訪れた喫茶店の間取りを必ず描く。",
    ],
  ],
  [
    "Vito Reed",
    "Type designer",
    "New York",
    "Type",
    "arch",
    "Streets of New York",
    "We walked ten blocks looking for a hand-painted sign.",
    undefined,
  ],
  [
    "Emi Kato",
    "Ceramic artist",
    "Okayama",
    "Craft",
    "wave",
    "Kiln opening",
    "The crooked rim is a place to rest your thumb.",
    "ren",
    [
      "加藤 恵美",
      "かとう えみ",
      "陶芸家",
      "岡山",
      "縁の曲がったところは親指の置き場。",
    ],
  ],
  [
    "Haru Ishida",
    "Photographer",
    "Sapporo",
    "Art",
    "orbit",
    "Winter photo walk",
    "",
    "emi",
    ["石田 春", "いしだ はる", "写真家", "札幌", ""],
  ],
  [
    "Vincent Quill",
    "Print engineer",
    "Tokyo",
    "Print",
    "lattice",
    "Tokyo print night",
    "Compare paper samples in daylight.",
    "aiko",
  ],
  [
    "Peter Field",
    "Toolmaker",
    "London",
    "Tools",
    "compass",
    "Engineering conference",
    "Sketched a folding press on the back of a badge.",
    "vincent",
  ],
  [
    "Sora Arai",
    "Illustrator",
    "Osaka",
    "Art",
    "seal",
    "Poster exchange",
    "Send the second edition.",
    "emi",
    ["新井 空", "あらい そら", "イラストレーター", "大阪", "第二版を送る。"],
  ],
  [
    "Aya Noda",
    "Editor",
    "Kyoto",
    "Print",
    "fold",
    "Magazine club",
    "Ask about the spring issue.",
    "aiko",
    ["野田 彩", "のだ あや", "編集者", "京都", "春号について聞く。"],
  ],
  [
    "Mina Hall",
    "Letterpress printer",
    "London",
    "Print",
    "grid",
    "Print workshop",
    "Keeps a drawer of punctuation sorts.",
    "aya",
  ],
  [
    "Nao Kishi",
    "Paper maker",
    "Gifu",
    "Craft",
    "wave",
    "Paper forum",
    "Try the new mulberry stock.",
    "aiko",
    ["岸 直", "きし なお", "紙漉き職人", "岐阜", "新しい楮紙を試す。"],
  ],
  [
    "Jun Hayashi",
    "Designer",
    "Kobe",
    "Type",
    "arch",
    "Type forum",
    "Ask for the station alphabet.",
    "ren",
    ["林 潤", "はやし じゅん", "デザイナー", "神戸", "駅の書体について聞く。"],
  ],
  [
    "Leo West",
    "Developer",
    "London",
    "Code",
    "lattice",
    "Studio chat",
    "Shared a grid overlay for folded sheets.",
    "peter",
  ],
  [
    "Yui Sato",
    "Illustrator",
    "Tokyo",
    "Art",
    "orbit",
    "Portfolio exchange",
    "Look for the series on night trains.",
    "sora",
    ["佐藤 結衣", "さとう ゆい", "画家", "東京", "夜行列車の連作を探す。"],
  ],
  [
    "Noor Hill",
    "Curator",
    "Toronto",
    "Art",
    "seal",
    "Gallery list",
    "Invite to the winter exhibition.",
    "emi",
  ],
  [
    "Iris Page",
    "Printer",
    "New York",
    "Print",
    "fold",
    "Print exchange",
    "Request the copper proofs.",
    "mina",
  ],
  [
    "Jon Vale",
    "Engineer",
    "Berlin",
    "Tools",
    "grid",
    "Tool directory",
    "Try the page imposition tool.",
    "leo",
  ],
  [
    "Ana Luz",
    "Designer",
    "Lisbon",
    "Design",
    "wave",
    "Design annual",
    "Find the poster for the harbour show.",
    "jun",
  ],
  [
    "Max Bell",
    "Illustrator",
    "Toronto",
    "Art",
    "orbit",
    "Gallery list",
    "Ask about the ink wash series.",
    "noor",
  ],
  [
    "Uma Park",
    "Developer",
    "Berlin",
    "Code",
    "compass",
    "Studio directory",
    "Compare proofing tools.",
    "jon",
  ],
];

export const DEMO_CONTACTS: readonly DemoContact[] = entries.map(
  ([name, role, city, circle, emblem, where, note, via, jp], i) => {
    const id = name.split(" ")[0].toLowerCase();
    const organization = city + " " + circle + " Studio";
    const contactLine = id + "@atelier.example";
    const dateIso = "2026-05-" + String(10 + i);
    const status = i < 10 ? "Met in person" : i < 13 ? "Online" : "Not met";
    return {
      id,
      avatar: name
        .split(" ")
        .map((word) => word[0])
        .join(""),
      circle,
      status,
      cityKey: city,
      metWhere: where,
      emblem,
      en: { name, role, organization, city, contactLine },
      ja: jp && {
        name: jp[0],
        kana: jp[1],
        role: jp[2],
        organization,
        city: jp[3],
        contactLine: id + "@jp.atelier.example",
      },
      cardNoteEn: note || undefined,
      cardNoteJa: jp?.[4] || undefined,
      dossierNotes:
        i === 0 ? ["Bring the marbled paper sample to the next fair."] : [],
      introducedById: via,
      meetings:
        !note || status === "Not met"
          ? []
          : [
              {
                dateIso,
                dateLabelEn: String(10 + i) + " May 2026",
                placeEn: where,
                summaryEn: "Exchanged samples and contact cards.",
              },
            ],
    };
  },
);
export const INTRODUCTION_EDGES: readonly IntroductionEdge[] =
  DEMO_CONTACTS.flatMap((c) =>
    c.introducedById
      ? [{ from: c.introducedById, to: c.id, label: c.metWhere, weight: 1, fromCard: true }]
      : [],
  );

export function latestMeeting(contact: DemoContact): MeetingEntry | undefined {
  if (!contact.meetings.length) return undefined;
  return [...contact.meetings].sort((a, b) =>
    b.dateIso.localeCompare(a.dateIso),
  )[0];
}

export function meshMetrics(
  nodeId: string,
  edges: readonly IntroductionEdge[],
  anchorId: string,
): { direct: number; twoHop: number; pathFromAnchor: string[] | null } {
  const adj = new Map<string, Set<string>>();
  for (const e of edges) {
    if (!adj.has(e.from)) adj.set(e.from, new Set());
    if (!adj.has(e.to)) adj.set(e.to, new Set());
    adj.get(e.from)!.add(e.to);
    adj.get(e.to)!.add(e.from);
  }
  const first = adj.get(nodeId) ?? new Set<string>();
  const reached = new Set<string>(first);
  for (const n of first) {
    for (const m of adj.get(n) ?? []) {
      if (m !== nodeId) reached.add(m);
    }
  }
  if (nodeId === anchorId)
    return {
      direct: first.size,
      twoHop: reached.size,
      pathFromAnchor: [anchorId],
    };
  const visited = new Set<string>([anchorId]);
  const queue: string[][] = [[anchorId]];
  while (queue.length) {
    const path = queue.shift()!;
    const tail = path[path.length - 1];
    for (const next of adj.get(tail) ?? []) {
      if (next === nodeId) {
        return {
          direct: first.size,
          twoHop: reached.size,
          pathFromAnchor: [...path, next],
        };
      }
      if (!visited.has(next)) {
        visited.add(next);
        queue.push([...path, next]);
      }
    }
  }
  return { direct: first.size, twoHop: reached.size, pathFromAnchor: null };
}
