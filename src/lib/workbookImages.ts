import "server-only";
import { createHash } from "node:crypto";
import type { WorkBook } from "xlsx";

/**
 * Finds the pictures inside an .xlsx and the cell each one belongs to. Handles both ways a
 * spreadsheet stores them: floating "over cells" pictures and Excel's "Place in Cell" pictures.
 * The workbook must be read with `bookFiles: true`. Nothing here touches Supabase.
 */

export interface WorkbookImage {
  /** Storage path, derived from the contents so importing the same picture twice reuses one file. */
  path: string;
  contentType: string;
  data: Buffer;
}

export interface PlacedImage {
  /** Zero-based sheet row and column. */
  row: number;
  column: number;
  alt: string;
  /** Null when the picture is not a format browsers can show. */
  image: WorkbookImage | null;
}

/** Stands in for the public URL until the picture has a home in storage. */
const PLACEHOLDER = "workbook-image:";
const PLACEHOLDER_PATTERN = /workbook-image:([\w./-]+)/g;
const DEFAULT_ALT = "Question diagram";

const EMU_PER_POINT = 12700;
const EMU_PER_PIXEL = 9525;
const DEFAULT_ROW_POINTS = 15;
const DEFAULT_COLUMN_CHARACTERS = 8.43;
/** A picture nudged so that under a quarter of its first cell is covered belongs to the next cell. */
const MIN_COVERED = 0.25;

type Files = Record<string, { content?: Uint8Array | number[] | string } | undefined>;

const decode = (value: string) =>
  value
    .replace(/&#x([\da-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
const attribute = (tag: string, name: string) => {
  const match = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`));
  return match ? decode(match[1] ?? match[2]) : undefined;
};
/** Opening tags with this local name, whatever namespace prefix the writing app chose. */
const tags = (xml: string, name: string) => xml.match(new RegExp(`<(?:\\w+:)?${name}(?=[\\s/>])[^>]*>`, "g")) ?? [];
const elements = (xml: string, name: string) =>
  [...xml.matchAll(new RegExp(`<((?:\\w+:)?${name})(?=[\\s/>])(?:[^>]*[^/>])?>([\\s\\S]*?)</\\1>`, "g"))].map((match) => match[0]);
const innerText = (xml: string, name: string) => xml.match(new RegExp(`<(?:\\w+:)?${name}(?:\\s[^>]*)?>([^<]*)<`))?.[1];

function resolvePath(from: string, target: string) {
  if (target.startsWith("/")) return target.slice(1);
  const parts = from.split("/").slice(0, -1);
  for (const part of target.split("/")) {
    if (part === "..") parts.pop();
    else if (part !== ".") parts.push(part);
  }
  return parts.join("/");
}

function imageType(data: Buffer): [contentType: string, extension: string] | null {
  if (data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return ["image/png", "png"];
  if (data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return ["image/jpeg", "jpg"];
  if (data.toString("latin1", 0, 4) === "GIF8") return ["image/gif", "gif"];
  if (data.toString("latin1", 0, 4) === "RIFF" && data.toString("latin1", 8, 12) === "WEBP") return ["image/webp", "webp"];
  return null;
}

export class WorkbookImageReader {
  private readonly files: Files;
  private readonly sheetPaths = new Map<string, string>();

  constructor(workbook: WorkBook) {
    this.files = (workbook as WorkBook & { files?: Files }).files ?? {};
    const book = "xl/workbook.xml";
    const targets = this.relationships(book);
    for (const tag of tags(this.xml(book), "sheet")) {
      const path = targets.get(attribute(tag, "r:id") ?? "");
      if (path) this.sheetPaths.set(attribute(tag, "name") ?? "", path);
    }
  }

  /** Pictures on one sheet, top to bottom. */
  read(sheetName: string): PlacedImage[] {
    const path = this.sheetPaths.get(sheetName);
    if (!path) return [];
    const xml = this.xml(path);
    return [...this.floating(path, xml), ...this.inCell(xml)].sort((left, right) => left.row - right.row || left.column - right.column);
  }

  private bytes(path: string): Buffer | null {
    const content = this.files[path]?.content;
    if (!content) return null;
    return typeof content === "string" ? Buffer.from(content, "latin1") : Buffer.from(content);
  }

  private xml(path: string) {
    return this.bytes(path)?.toString("utf8") ?? "";
  }

  private relationships(path: string) {
    const slash = path.lastIndexOf("/") + 1;
    const xml = this.xml(`${path.slice(0, slash)}_rels/${path.slice(slash)}.rels`);
    return new Map(tags(xml, "Relationship").map((tag) => [attribute(tag, "Id") ?? "", resolvePath(path, attribute(tag, "Target") ?? "")]));
  }

  private image(path: string | undefined): WorkbookImage | null {
    const data = path ? this.bytes(path) : null;
    const type = data && imageType(data);
    if (!data || !type) return null;
    return { path: `workbook/${createHash("sha256").update(data).digest("hex").slice(0, 40)}.${type[1]}`, contentType: type[0], data };
  }

  private floating(sheetPath: string, sheetXml: string): PlacedImage[] {
    const drawingId = tags(sheetXml, "drawing").map((tag) => attribute(tag, "r:id"))[0];
    const drawingPath = drawingId && this.relationships(sheetPath).get(drawingId);
    if (!drawingPath) return [];

    const rowHeights = new Map(tags(sheetXml, "row").flatMap((tag) => (attribute(tag, "ht") ? [[Number(attribute(tag, "r")) - 1, Number(attribute(tag, "ht"))] as const] : [])));
    const format = tags(sheetXml, "sheetFormatPr")[0] ?? "";
    const defaultRow = Number(attribute(format, "defaultRowHeight")) || DEFAULT_ROW_POINTS;
    const defaultColumn = Number(attribute(format, "defaultColWidth")) || DEFAULT_COLUMN_CHARACTERS;
    const columns = tags(sheetXml, "col").map((tag) => ({ min: Number(attribute(tag, "min")) - 1, max: Number(attribute(tag, "max")) - 1, width: Number(attribute(tag, "width")) }));
    const rowSize = (row: number) => (rowHeights.get(row) ?? defaultRow) * EMU_PER_POINT;
    const columnSize = (column: number) => ((columns.find((item) => column >= item.min && column <= item.max)?.width || defaultColumn) * 7 + 5) * EMU_PER_PIXEL;
    const settle = (index: number, offset: number, size: number) => (offset > size * (1 - MIN_COVERED) ? index + 1 : index);

    const targets = this.relationships(drawingPath);
    const xml = this.xml(drawingPath);
    return [...elements(xml, "twoCellAnchor"), ...elements(xml, "oneCellAnchor")].flatMap((anchor) => {
      const embed = tags(anchor, "blip").map((tag) => attribute(tag, "r:embed"))[0];
      const from = elements(anchor, "from")[0];
      if (!embed || !from) return [];
      const row = Number(innerText(from, "row"));
      const column = Number(innerText(from, "col"));
      return [{
        row: settle(row, Number(innerText(from, "rowOff") ?? 0), rowSize(row)),
        column: settle(column, Number(innerText(from, "colOff") ?? 0), columnSize(column)),
        alt: attribute(tags(anchor, "cNvPr")[0] ?? "", "descr") ?? "",
        image: this.image(targets.get(embed)),
      }];
    });
  }

  /** Excel's "Place in Cell": cell vm -> value metadata -> rich value -> relationship -> picture. */
  private inCell(sheetXml: string): PlacedImage[] {
    const cells = tags(sheetXml, "c").filter((tag) => attribute(tag, "vm"));
    if (!cells.length) return [];
    const metadata = this.xml("xl/metadata.xml");
    const valueRecords = tags(elements(metadata, "valueMetadata")[0] ?? "", "rc").map((tag) => Number(attribute(tag, "v")));
    const richIndexes = tags(elements(metadata, "futureMetadata").find((block) => /XLRICHVALUE/.test(block)) ?? "", "rvb").map((tag) => Number(attribute(tag, "i")));
    const values = elements(this.xml("xl/richData/rdrichvalue.xml"), "rv");
    const structures = elements(this.xml("xl/richData/rdrichvaluestructure.xml"), "s");
    const relPath = "xl/richData/richValueRel.xml";
    const relIds = tags(this.xml(relPath), "rel").map((tag) => attribute(tag, "r:id") ?? "");
    const targets = this.relationships(relPath);

    return cells.flatMap((tag) => {
      const reference = attribute(tag, "r")?.match(/^([A-Z]+)(\d+)$/);
      const value = values[richIndexes[valueRecords[Number(attribute(tag, "vm")) - 1]]];
      if (!reference || !value) return [];
      const structure = structures[Number(attribute(value, "s"))] ?? "";
      if (!/_localImage/.test(structure)) return [];
      const keys = tags(structure, "k").map((key) => attribute(key, "n"));
      const entries = [...value.matchAll(/<(?:\w+:)?v(?:\s[^>]*)?>([^<]*)</g)].map((match) => decode(match[1]));
      return [{
        row: Number(reference[2]) - 1,
        column: [...reference[1]].reduce((total, letter) => total * 26 + letter.charCodeAt(0) - 64, 0) - 1,
        alt: entries[keys.indexOf("Text")] ?? "",
        image: this.image(targets.get(relIds[Number(entries[keys.indexOf("_rvRel:LocalImageIdentifier")])])),
      }];
    });
  }
}

/** Puts pictures where the text says [image], or after the text when there is no marker left. */
export function placeImages(text: string, images: { alt: string; image: WorkbookImage }[]): string {
  // Spreadsheet apps often fill in the file name, which tells a screen reader nothing.
  const describe = (alt: string) => (/\.(png|jpe?g|gif|webp)$/i.test(alt.trim()) ? "" : alt.replace(/[[\]\s]+/g, " ").trim()) || DEFAULT_ALT;
  const markdown = images.map(({ alt, image }) => `![${describe(alt)}](${PLACEHOLDER}${image.path})`);
  const placed = text.replace(/\[image\]/gi, () => markdown.shift() ?? "");
  return [placed.trim(), ...markdown].filter(Boolean).join("\n");
}

/** Swaps the placeholders for real addresses. */
export const resolveImageUrls = (text: string, urlFor: (path: string) => string) => text.replace(PLACEHOLDER_PATTERN, (_, path: string) => urlFor(path));
