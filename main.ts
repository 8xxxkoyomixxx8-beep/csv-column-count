// CSV column count, by the brief's scanner.
//
// Reads the one .in file in the input directory and, for every line,
// writes how many fields the line has to the matching .out file in the
// output directory. A line ends at an LF and nowhere else.
//
// The scanner: a double-quote toggles the in-quotes flag, except that a
// double-quote immediately followed by another double-quote while the
// flag is on consumes both as one literal quote and leaves the flag on.
// A comma while the flag is off ends a field. The flag resets at each
// LF. Bytes are scanned directly: the comma (0x2C), the double-quote
// (0x22) and the LF (0x0A) never occur inside a multi-byte UTF-8
// sequence, so a byte walk is exact for any text.

const fs = require("node:fs");
const path = require("node:path");

const QUOTE = 0x22;
const COMMA = 0x2c;
const LF = 0x0a;

function main() {
  const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

  // The brief promises exactly one .in file; sort so the choice stays
  // deterministic even if a stray name ever slips in.
  const name = fs
    .readdirSync(inDir)
    .filter((f) => f.endsWith(".in"))
    .sort()[0];
  const data = fs.readFileSync(path.join(inDir, name));

  const counts = [];
  let fields = 1;
  let inQuotes = false;
  const n = data.length;

  for (let i = 0; i < n; i++) {
    const b = data[i];
    if (b === LF) {
      counts.push(fields);
      fields = 1;
      inQuotes = false;
    } else if (b === QUOTE) {
      if (inQuotes && i + 1 < n && data[i + 1] === QUOTE) {
        i++; // doubled quote inside quotes: one literal, flag stays on
      } else {
        inQuotes = !inQuotes;
      }
    } else if (b === COMMA) {
      if (!inQuotes) fields++;
    }
  }
  // The brief promises a trailing LF; count a final unterminated line
  // too, so a file that breaks the promise still gets every line.
  if (n > 0 && data[n - 1] !== LF) counts.push(fields);

  fs.mkdirSync(outDir, { recursive: true });
  const outName = name.slice(0, -".in".length) + ".out";
  const text = counts.length === 0 ? "" : counts.join("\n") + "\n";
  fs.writeFileSync(path.join(outDir, outName), text);
}

main();
