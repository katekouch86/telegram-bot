import { InlineKeyboard } from "grammy";
import { PollResults } from "../services/resultService";

const criteriaLabels: { key: string; label: string }[] = [
  { key: "cleanliness", label: "Pulizia" },
  { key: "service", label: "Servizio" },
  { key: "photo_match", label: "Foto" },
];

export function buildRatingKeyboard(pollId: string): InlineKeyboard {
  const keyboard = new InlineKeyboard();

  for (const { key, label } of criteriaLabels) {
    keyboard.text(label, `label:${key}`).row();
    for (let star = 1; star <= 5; star++) {
      keyboard.text(`${star}⭐`, `vote:${pollId}:${key}:${star}`);
    }
    keyboard.row();
  }

  return keyboard;
}

function starBar(avg: number): string {
  const filled = Math.round(avg);
  return "⭐".repeat(filled) + "☆".repeat(5 - filled);
}

function fmtCriterion(r: { avg: number; count: number }): string {
  return r.count > 0 ? `${starBar(r.avg)} ${r.avg.toFixed(1)}` : "nessuna valutazione";
}

export function buildRatingMessage(
  modelName: string,
  results: PollResults | null
): string {
  if (!results) {
    return [
      `📊 <b>${modelName}</b>`,
      "",
      "Pulizia: nessuna valutazione",
      "Servizio: nessuna valutazione",
      "Foto: nessuna valutazione",
      "",
      "<b>Valutazione generale:</b> nessuna valutazione",
    ].join("\n");
  }

  return [
    `📊 <b>${modelName}</b>`,
    "",
    `Pulizia: ${fmtCriterion(results.cleanliness)}`,
    `Servizio: ${fmtCriterion(results.service)}`,
    `Foto: ${fmtCriterion(results.photoMatch)}`,
    "",
    `<b>Valutazione generale:</b> ${starBar(results.overall)} ${results.overall.toFixed(1)}`,
    `Partecipanti: ${results.uniqueVoters}`,
  ].join("\n");
}

export interface PollResultEntry {
  modelName: string;
  mediaType?: string;
  results: PollResults | null;
}

function buildSingleResult(index: number, entry: PollResultEntry): string {
  const { modelName, mediaType, results } = entry;
  const typeLabel = mediaType && mediaType !== "text" ? `\nTipo: ${mediaType}` : "";
  const lines: string[] = [`${index}. <b>${modelName}</b>${typeLabel}`];

  if (!results) {
    lines.push(
      "Pulizia: nessuna valutazione",
      "Servizio: nessuna valutazione",
      "Foto: nessuna valutazione",
      "<b>Valutazione generale:</b> nessuna valutazione",
      "Partecipanti: 0",
      "Valutazioni totali: 0"
    );
  } else {
    lines.push(
      `Pulizia: ${fmtCriterion(results.cleanliness)}`,
      `Servizio: ${fmtCriterion(results.service)}`,
      `Foto: ${fmtCriterion(results.photoMatch)}`,
      `<b>Valutazione generale:</b> ${starBar(results.overall)} ${results.overall.toFixed(1)}`,
      `Partecipanti: ${results.uniqueVoters}`,
      `Valutazioni totali: ${results.totalVotes}`
    );
  }

  return lines.join("\n");
}

export function buildResultsChunk(
  entries: PollResultEntry[],
  offset: number,
  header?: string
): string {
  const blocks = entries.map((e, i) =>
    buildSingleResult(offset + i + 1, e)
  );
  if (header) {
    return [header, "", ...blocks].join("\n\n");
  }
  return blocks.join("\n\n");
}

const LIMITS = [5, 10, 20, 50] as const;

export function buildResultsMenuKeyboard(
  mode: "all",
): InlineKeyboard;
export function buildResultsMenuKeyboard(
  mode: "model",
  queryKey: string,
): InlineKeyboard;
export function buildResultsMenuKeyboard(
  mode: "all" | "model",
  queryKey?: string,
): InlineKeyboard {
  const keyboard = new InlineKeyboard();

  for (const n of LIMITS) {
    const data = mode === "all"
      ? `results:all:${n}`
      : `results:model:${n}:${queryKey}`;
    keyboard.text(`Ultimi ${n}`, data);
  }

  const allData = mode === "all"
    ? "results:all:all"
    : `results:model:all:${queryKey}`;
  keyboard.text("Tutti", allData);

  return keyboard;
}
