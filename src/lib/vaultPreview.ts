import type jsPDF from 'jspdf';
import { drawPlanPages } from './pdfGenerator';
import type { QuizAnswers } from './quizData';

/**
 * Pictures of real Vault PDF pages for the offer. The PDF's own drawing code runs with the visitor's answers.
 * Only the target changes: a recorder that can paint each page on a canvas, instead of a PDF file.
 * So the picture cannot differ from what the buyer downloads.
 */

/** Paints with `k` canvas pixels per millimetre. */
type Op = (ctx: CanvasRenderingContext2D, k: number) => void;
export type PreviewPage = { title: string; ops: Op[] };

export const PAGE_MM = { w: 210, h: 297 } as const;
const PT = 25.4 / 72;
const TITLE_PT = 18;
const css = (rgb: number[]) => `rgb(${rgb.join(',')})`;

/** The part of jsPDF that drawPlanPages uses. Units are mm and pt, as in the PDF. */
class PageRecorder {
  pages: PreviewPage[] = [{ title: '', ops: [] }];
  private fill = '#fff';
  private stroke = '#000';
  private ink = '#000';
  private width = 0.2;
  private pt = 10;
  private weight = 'normal';

  constructor(private measure: CanvasRenderingContext2D, private paw: CanvasImageSource | null) {}

  private add(op: Op) { this.pages[this.pages.length - 1].ops.push(op); }
  private font(k: number, pt = this.pt, weight = this.weight) { return `${weight} ${pt * PT * k}px Helvetica, Arial, sans-serif`; }

  addPage() { this.pages.push({ title: '', ops: [] }); }
  setFillColor(...rgb: number[]) { this.fill = css(rgb); }
  setDrawColor(...rgb: number[]) { this.stroke = css(rgb); }
  setTextColor(...rgb: number[]) { this.ink = css(rgb); }
  setLineWidth(mm: number) { this.width = mm; }
  setFontSize(pt: number) { this.pt = pt; }
  setFont(_family: string, weight = 'normal') { this.weight = weight; }
  link() { /* a picture has no links */ }

  private shape(style: string, path: Op) {
    const { fill, stroke, width } = this;
    this.add((ctx, k) => {
      ctx.beginPath();
      path(ctx, k);
      if (style.includes('F')) { ctx.fillStyle = fill; ctx.fill(); }
      if (/[SD]/.test(style)) { ctx.strokeStyle = stroke; ctx.lineWidth = width * k; ctx.stroke(); }
    });
  }

  rect(x: number, y: number, w: number, h: number, style = 'S') {
    this.shape(style, (ctx, k) => ctx.rect(x * k, y * k, w * k, h * k));
  }
  roundedRect(x: number, y: number, w: number, h: number, r: number, _ry: number, style = 'S') {
    this.shape(style, (ctx, k) => (ctx.roundRect ? ctx.roundRect(x * k, y * k, w * k, h * k, r * k) : ctx.rect(x * k, y * k, w * k, h * k)));
  }
  circle(x: number, y: number, r: number, style = 'S') {
    this.shape(style, (ctx, k) => ctx.arc(x * k, y * k, r * k, 0, Math.PI * 2));
  }
  line(x1: number, y1: number, x2: number, y2: number) {
    this.shape('S', (ctx, k) => { ctx.moveTo(x1 * k, y1 * k); ctx.lineTo(x2 * k, y2 * k); });
  }

  text(value: string | string[], x: number, y: number, opts?: { align?: 'left' | 'center' | 'right' }) {
    const lines = Array.isArray(value) ? value : [value];
    const { ink, pt, weight } = this;
    const page = this.pages[this.pages.length - 1];
    if (!page.title && pt === TITLE_PT) page.title = lines.join(' ');
    this.add((ctx, k) => {
      ctx.font = this.font(k, pt, weight);
      ctx.fillStyle = ink;
      ctx.textAlign = opts?.align ?? 'left';
      ctx.textBaseline = 'alphabetic';
      lines.forEach((line, i) => ctx.fillText(line, x * k, (y + i * pt * PT * 1.15) * k));
    });
  }

  splitTextToSize(value: string, maxMm: number): string[] {
    const k = 10;
    this.measure.font = this.font(k);
    const lines: string[] = [];
    let line = '';
    for (const word of value.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (line && this.measure.measureText(next).width > maxMm * k) { lines.push(line); line = word; }
      else line = next;
    }
    lines.push(line);
    return lines;
  }

  /** The only picture on these pages is the paw beside the title. The PDF's own copy is 480 KB, so a small one is used here. */
  addImage(_data: string, _format: string, x: number, y: number, w: number, h: number) {
    const { paw } = this;
    if (paw) this.add((ctx, k) => ctx.drawImage(paw, x * k, y * k, w * k, h * k));
  }
}

/** The Vault pages with these titles, in this order, made from these answers. */
export function vaultPages(titles: readonly string[], answers: QuizAnswers, measure: CanvasRenderingContext2D, paw: CanvasImageSource | null = null): PreviewPage[] {
  const recorder = new PageRecorder(measure, paw);
  drawPlanPages(recorder as unknown as jsPDF, { heroImgPng: '', faceImg: '', pawImg: '' }, [], answers, { tier: 'premium' });
  return titles.flatMap((title) => recorder.pages.find((page) => page.title === title) ?? []);
}

export function paintPage(page: PreviewPage, canvas: HTMLCanvasElement, widthPx: number): void {
  const k = widthPx / PAGE_MM.w;
  canvas.width = Math.round(widthPx);
  canvas.height = Math.round(PAGE_MM.h * k);
  const ctx = canvas.getContext('2d');
  if (ctx) page.ops.forEach((op) => op(ctx, k));
}
