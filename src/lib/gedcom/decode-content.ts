import iconv from "iconv-lite";

export type GedcomEncoding = "UTF-8" | "ANSEL" | "WINDOWS-1250" | "UNKNOWN";

const CHAR_TAG_PATTERN = /^\d+\s+CHAR\s+(.+)$/i;

export function detectGedcomEncoding(content: string): GedcomEncoding {
  for (const line of content.split(/\r?\n/).slice(0, 40)) {
    const match = line.match(CHAR_TAG_PATTERN);
    if (!match?.[1]) {
      continue;
    }

    const value = match[1].trim().toUpperCase();

    if (value.includes("UTF")) {
      return "UTF-8";
    }

    if (value.includes("ANSEL")) {
      return "ANSEL";
    }

    if (
      value.includes("WINDOWS") ||
      value.includes("IBMPC") ||
      value.includes("CP1250") ||
      value.includes("1250")
    ) {
      return "WINDOWS-1250";
    }
  }

  return "UNKNOWN";
}

function decodeAnselByte(byte: number): string {
  if (byte < 0x80) {
    return String.fromCharCode(byte);
  }

  return iconv.decode(Buffer.from([byte]), "win1250");
}

function decodeAnsel(buffer: Buffer): string {
  return [...buffer].map(decodeAnselByte).join("");
}

function decodeWithEncoding(buffer: Buffer, encoding: GedcomEncoding): string {
  switch (encoding) {
    case "UTF-8":
      return buffer.toString("utf8");
    case "WINDOWS-1250":
      return iconv.decode(buffer, "win1250");
    case "ANSEL":
      return decodeAnsel(buffer);
    case "UNKNOWN":
    default:
      return tryDecodeUnknown(buffer);
  }
}

function tryDecodeUnknown(buffer: Buffer): string {
  const utf8 = buffer.toString("utf8");
  if (!utf8.includes("\uFFFD")) {
    return utf8;
  }

  return iconv.decode(buffer, "win1250");
}

export function decodeGedcomContent(input: string | Buffer): {
  content: string;
  encoding: GedcomEncoding;
} {
  if (typeof input === "string") {
    return {
      content: input,
      encoding: detectGedcomEncoding(input),
    };
  }

  const headSample = input.subarray(0, Math.min(input.length, 4096)).toString(
    "latin1",
  );
  const encoding = detectGedcomEncoding(headSample);
  const content = decodeWithEncoding(input, encoding);

  return { content, encoding };
}

export function readGedcomFileFromBuffer(buffer: Buffer): string {
  return decodeGedcomContent(buffer).content;
}
