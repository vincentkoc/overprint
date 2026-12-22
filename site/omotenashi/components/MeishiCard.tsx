import { Show } from "solid-js";
import { Button, Notice, Row } from "../../../src/solid";
import {
  latestMeeting,
  type CardFace,
  type DemoContact,
} from "../data/contacts";
import { Emblem } from "./Emblems";

export type CardLang = "en" | "ja";

function FrontFace(p: {
  face: CardFace;
  lang: CardLang;
  emblem: DemoContact["emblem"];
}) {
  return (
    <div class="om-card-face om-front" lang={p.lang}>
      <div class="om-front-head">
        <span class="om-imprint">{p.face.organization}</span>
        <span class="op-meta om-lang-tag">{p.lang === "ja" ? "JP" : "EN"}</span>
      </div>
      <div class="om-front-body">
        <div class="om-person-block">
          <Show when={p.lang === "ja" && p.face.kana}>
            <div class="om-kana">{p.face.kana}</div>
          </Show>
          <div class="om-person-name">{p.face.name}</div>
          <div class="om-person-role">{p.face.role}</div>
        </div>
        <Emblem kind={p.emblem} />
      </div>
      <div class="om-front-foot">
        <div class="om-city">{p.face.city}</div>
        <div class="om-contact-line">{p.face.contactLine}</div>
      </div>
    </div>
  );
}

export function MeishiCard(p: {
  contact: DemoContact;
  lang: CardLang;
  flipped: boolean;
  index: number;
  total: number;
  introducerName?: string;
  extraNotesCount: number;
  onFlip: () => void;
  onPrev: () => void;
  onNext: () => void;
  canStep: boolean;
  onOpenDossier: () => void;
  onEdit: () => void;
  onSelectIntroducer?: () => void;
}) {
  const effectiveLang = (): CardLang =>
    p.lang === "ja" && p.contact.ja ? "ja" : "en";
  const activeFace = (): CardFace =>
    effectiveLang() === "ja" && p.contact.ja ? p.contact.ja : p.contact.en;
  const noteText = () =>
    effectiveLang() === "ja"
      ? (p.contact.cardNoteJa ?? p.contact.cardNoteEn)
      : p.contact.cardNoteEn;
  const recent = () => latestMeeting(p.contact);
  const missingJa = () => p.lang === "ja" && !p.contact.ja;

  return (
    <div class="om-stage-wrap">
      <div class="om-stage-meta">
        <span class="op-meta">
          {String(p.index + 1).padStart(2, "0")} /{" "}
          {String(p.total).padStart(2, "0")} ·{" "}
          {p.flipped
            ? effectiveLang() === "ja"
              ? "裏面 · 個人メモ"
              : "Side B · Personal memory"
            : effectiveLang() === "ja"
              ? "表面 · 名刺"
              : "Side A · Public card"}
        </span>
        <span class="op-meta">91 × 55 mm</span>
      </div>

      <Show when={missingJa()}>
        <Notice status="neutral">
          Japanese card is not on file for {p.contact.en.name} — showing the
          English face.
        </Notice>
      </Show>

      <div class="om-desk">
        <div
          class="om-card-shell"
          classList={{ "om-flipped": p.flipped }}
          data-face={p.flipped ? "back" : "front"}
        >
          <Show
            when={p.flipped}
            fallback={
              <FrontFace
                face={activeFace()}
                lang={effectiveLang()}
                emblem={p.contact.emblem}
              />
            }
          >
            <div class="om-card-face om-back" lang={effectiveLang()}>
              <div class="om-back-head">
                <span class="op-meta">
                  {effectiveLang() === "ja"
                    ? "個人メモ · 印刷対象外"
                    : "Side B · Private note (not printed)"}
                </span>
                <span class="op-meta">
                  {recent()
                    ? effectiveLang() === "ja"
                      ? (recent()!.dateLabelJa ?? recent()!.dateLabelEn)
                      : recent()!.dateLabelEn
                    : p.contact.status === "Not met"
                      ? effectiveLang() === "ja"
                        ? "未面会"
                        : "Not met"
                      : effectiveLang() === "ja"
                        ? "面会記録なし"
                        : "No meetings logged"}
                </span>
              </div>

              <div class="om-back-body">
                <Show
                  when={noteText()}
                  fallback={
                    <p class="om-empty-note">
                      {effectiveLang() === "ja"
                        ? "まだ個人メモがありません。詳細ドロワーから追加できます。"
                        : "No personal note recorded yet. Add one in the dossier."}
                    </p>
                  }
                >
                  {(text) => <p class="om-note-quote">{text()}</p>}
                </Show>
              </div>

              <div class="om-back-foot">
                <span class="om-back-place">
                  {recent()
                    ? effectiveLang() === "ja"
                      ? (recent()!.placeJa ?? recent()!.placeEn)
                      : recent()!.placeEn
                    : p.contact.metWhere}
                </span>
                <Show
                  when={p.introducerName}
                  fallback={
                    <span class="op-meta">
                      {p.contact.status === "Not met"
                        ? effectiveLang() === "ja"
                          ? "フォロー中"
                          : "Following only"
                        : effectiveLang() === "ja"
                          ? "直接の出会い"
                          : "Direct meet"}
                    </span>
                  }
                >
                  {(name) => (
                    <button
                      type="button"
                      class="om-inline-link"
                      onClick={() => p.onSelectIntroducer?.()}
                    >
                      {effectiveLang() === "ja"
                        ? "紹介: " + name()
                        : "Via " + name()}
                    </button>
                  )}
                </Show>
              </div>
            </div>
          </Show>
        </div>
      </div>

      <dl class="om-mobile-readout" lang={effectiveLang()}>
        <dt>{effectiveLang() === "ja" ? "氏名" : "Name"}</dt>
        <dd>{activeFace().name}</dd>
        <dt>{effectiveLang() === "ja" ? "役職" : "Role"}</dt>
        <dd>{activeFace().role}</dd>
        <dt>{effectiveLang() === "ja" ? "所属" : "Org."}</dt>
        <dd>{activeFace().organization}</dd>
        <dt>{effectiveLang() === "ja" ? "都市" : "City"}</dt>
        <dd>{activeFace().city}</dd>
        <dt>{effectiveLang() === "ja" ? "連絡先" : "Contact"}</dt>
        <dd>{activeFace().contactLine}</dd>
      </dl>

      <Row>
        <div class="om-seg-group" role="group" aria-label="Cycle contacts">
          <Button
            tone="outline"
            disabled={!p.canStep}
            aria-label="Previous contact"
            onClick={p.onPrev}
          >
            ← Previous
          </Button>
          <Button
            tone="outline"
            disabled={!p.canStep}
            aria-label="Next contact"
            onClick={p.onNext}
          >
            Next →
          </Button>
        </div>
        <Button tone="primary" aria-pressed={p.flipped} onClick={p.onFlip}>
          {p.flipped ? "Show Side A (Card)" : "Flip to Side B (Note)"}
        </Button>
        <Button onClick={p.onOpenDossier}>
          Open dossier ({p.contact.meetings.length}{" "}
          {p.contact.meetings.length === 1 ? "meeting" : "meetings"}
          {p.extraNotesCount > 0
            ? " · " +
              p.extraNotesCount +
              (p.extraNotesCount === 1 ? " note" : " notes")
            : ""}
          )
        </Button>
        <Button tone="outline" onClick={p.onEdit}>
          Edit card
        </Button>
      </Row>
    </div>
  );
}

export function PrintPair(p: {
  contact: DemoContact;
  onPrint?: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  canStep?: boolean;
}) {
  return (
    <div class="om-print-pair-wrap">
      <div class="om-stage-meta">
        <span class="op-meta">
          Print sheet · 91 × 55 mm ·{" "}
          {p.contact.ja ? "EN + JP pair" : "English face only"} · Private notes
          excluded
        </span>
        <Show when={p.onPrint}>
          <Row>
            <Show when={p.onPrev && p.onNext}>
              <div
                class="om-seg-group"
                role="group"
                aria-label="Cycle print contacts"
              >
                <Button
                  tone="outline"
                  disabled={!p.canStep}
                  aria-label="Previous contact"
                  onClick={() => p.onPrev?.()}
                >
                  ← Previous
                </Button>
                <Button
                  tone="outline"
                  disabled={!p.canStep}
                  aria-label="Next contact"
                  onClick={() => p.onNext?.()}
                >
                  Next →
                </Button>
              </div>
            </Show>
            <Button tone="primary" onClick={() => p.onPrint?.()}>
              Print 91 × 55 mm
            </Button>
          </Row>
        </Show>
      </div>
      <div class="om-print-cards">
        <div class="om-print-slot">
          <FrontFace face={p.contact.en} lang="en" emblem={p.contact.emblem} />
        </div>
        <Show when={p.contact.ja}>
          {(jaFace) => (
            <div class="om-print-slot">
              <FrontFace face={jaFace()} lang="ja" emblem={p.contact.emblem} />
            </div>
          )}
        </Show>
      </div>
    </div>
  );
}
