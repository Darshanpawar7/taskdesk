// The text of a CSV file the person picks for the to-do import (Settings › To-dos › Import, web/TodoSettings.tsx), the
// same rule as the iPhone's CsvText.swift and Android's CsvText.kt, with the cases of csvtext.cases.json. A byte order
// mark decides first (UTF-8, or UTF-16 as Excel's "Unicode Text" writes it). Without one, bytes that are valid UTF-8
// are UTF-8, and anything else is Windows-1252: Excel on Windows saves "CSV (Comma delimited)" in the system's code
// page, so "Müller" is one byte for the ü (the CSV preview reads such files the same way, server/docview.ts).

/** The file's text, without its byte order mark. */
export function csvText(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    let out = "";
    for (const b of bytes) out += String.fromCharCode(b >= 0x80 && b <= 0x9f ? CP1252[b - 0x80] : b);
    return out;
  }
}

/** Windows-1252's 0x80–0x9F, where it differs from Latin-1 (€, ‚ „ … quotes and dashes); its five unused bytes stay as
 *  they are. A table of its own: some Node versions decode "windows-1252" as Latin-1. */
export const CP1252 = [
  0x20ac, 0x81, 0x201a, 0x192, 0x201e, 0x2026, 0x2020, 0x2021, 0x2c6, 0x2030, 0x160, 0x2039, 0x152, 0x8d, 0x17d, 0x8f,
  0x90, 0x2018, 0x2019, 0x201c, 0x201d, 0x2022, 0x2013, 0x2014, 0x2dc, 0x2122, 0x161, 0x203a, 0x153, 0x9d, 0x17e, 0x178,
];
