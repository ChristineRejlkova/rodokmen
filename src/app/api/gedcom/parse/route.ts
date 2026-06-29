import { NextResponse } from "next/server";

import { decodeGedcomContent } from "@/lib/gedcom/decode-content";
import { parseGedcomToPersons } from "@/lib/gedcom/parse-to-persons";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

export async function POST(request: Request) {
  let formData: FormData;

  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { success: false, error: "Neplatný multipart/form-data požadavek." },
      { status: 400 },
    );
  }

  const file = formData.get("file");

  if (!file || !(file instanceof File)) {
    return NextResponse.json(
      { success: false, error: "Soubor nebyl nahrán." },
      { status: 400 },
    );
  }

  if (!file.name.toLowerCase().endsWith(".ged")) {
    return NextResponse.json(
      { success: false, error: "Povolený formát je pouze .ged." },
      { status: 400 },
    );
  }

  if (file.size === 0) {
    return NextResponse.json(
      { success: false, error: "Soubor je prázdný." },
      { status: 400 },
    );
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return NextResponse.json(
      { success: false, error: "Soubor překračuje maximální velikost 10 MB." },
      { status: 413 },
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const { encoding } = decodeGedcomContent(buffer);
  const result = parseGedcomToPersons(buffer);

  if (!result.success) {
    return NextResponse.json(result, { status: 422 });
  }

  return NextResponse.json({
    ...result,
    encoding,
  });
}
