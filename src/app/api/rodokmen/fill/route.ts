import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";

import { NextResponse } from "next/server";

import { toFamilyTreePersons } from "@/lib/genealogy/family-tree/from-gedcom";
import { toRodokmenTemplatePeople } from "@/lib/genealogy/family-tree/to-rodokmen-template-people";
import type { DateFormatMode } from "@/lib/genealogy/format-date";
import type { GedcomPersonRecord } from "@/types/gedcom-frontend";

export const runtime = "nodejs";

type FillRequestBody = {
  persons: GedcomPersonRecord[];
  rootId: string;
  dateFormat?: DateFormatMode;
};

function runFillScript(peoplePath: string): Promise<string> {
  const root = process.cwd();
  const script = join(root, "scripts", "fill_rodokmen_slots.py");
  const svg = join(root, "public", "assets", "sablona_rodokmen_2.svg");
  const raster = join(root, "public", "assets", "rodokmen-raster.png");
  const slots = join(root, "public", "assets", "rodokmen-slots.json");

  return new Promise((resolve, reject) => {
    const child = spawn(
      "python3",
      [
        script,
        "--svg",
        svg,
        "--raster",
        raster,
        "--slots",
        slots,
        "--people",
        peoplePath,
        "--stdout-svg",
      ],
      {
        cwd: root,
        env: process.env,
      },
    );

    const chunks: Buffer[] = [];
    const errChunks: Buffer[] = [];

    child.stdout.on("data", (chunk: Buffer) => chunks.push(chunk));
    child.stderr.on("data", (chunk: Buffer) => errChunks.push(chunk));

    child.on("error", (error) => reject(error));
    child.on("close", (code) => {
      if (code !== 0) {
        const stderr = Buffer.concat(errChunks).toString("utf8");
        reject(
          new Error(
            stderr || `fill_rodokmen_slots.py skončil s kódem ${code}`,
          ),
        );
        return;
      }
      resolve(Buffer.concat(chunks).toString("utf8"));
    });
  });
}

export async function POST(request: Request) {
  let body: FillRequestBody;

  try {
    body = (await request.json()) as FillRequestBody;
  } catch {
    return NextResponse.json(
      { success: false, error: "Neplatný JSON." },
      { status: 400 },
    );
  }

  if (!body?.rootId || !Array.isArray(body.persons)) {
    return NextResponse.json(
      { success: false, error: "Chybí persons nebo rootId." },
      { status: 400 },
    );
  }

  const familyTreePersons = toFamilyTreePersons(
    body.persons,
    body.dateFormat ?? "numeric",
  );
  const people = toRodokmenTemplatePeople(familyTreePersons, body.rootId);

  const dir = await mkdtemp(join(tmpdir(), "rodokmen-fill-"));
  const peoplePath = join(dir, "people.json");
  await writeFile(peoplePath, JSON.stringify({ people }, null, 2), "utf8");

  try {
    const svg = await runFillScript(peoplePath);
    if (!svg.trim()) {
      return NextResponse.json(
        { success: false, error: "Skript nevrátil žádné SVG." },
        { status: 500 },
      );
    }

    return new NextResponse(svg, {
      status: 200,
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Vyplnění SVG šablony se nezdařilo.",
      },
      { status: 500 },
    );
  }
}
