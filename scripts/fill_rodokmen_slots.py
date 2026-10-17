#!/usr/bin/env python3
"""
Detekce slotů v SVG šabloně rodokmenu a vložení dat o lidech jako SVG text.

Šablona: public/assets/sablona_rodokmen_2.svg (viewBox 0 0 594 420)

Struktura: 1+2+4+8+16+32+64+128 = 255 slotů (gen 6 v šabloně není)

Příklad:
  python3 scripts/fill_rodokmen_slots.py \\
      --people scripts/sample-people.json \\
      --out-svg public/assets/rodokmen-filled.svg
"""

from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
import xml.sax.saxutils
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Sequence

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_SVG = ROOT / "public" / "assets" / "sablona_rodokmen_2.svg"
DEFAULT_RASTER = ROOT / "public" / "assets" / "rodokmen-raster.png"
DEFAULT_PEOPLE = ROOT / "scripts" / "sample-people.json"
DEFAULT_SLOTS = ROOT / "public" / "assets" / "rodokmen-slots.json"

SVG_VIEWBOX = (0.0, 0.0, 594.0, 420.0)
# gen 0–4 binary, gen 5 = 32, gen 6 vynecháno, gen 7 = 64 (M+F), gen 8 = 128 (4 řádky)
EXPECTED_COUNTS = [1, 2, 4, 8, 16, 32, 0, 64, 128]
CARD_BGR = np.array([129.0, 166.0, 181.0], dtype=np.float32)

# Vnitřní padding textu ve slotu (dostatečný okraj od hran kartičky)
SLOT_PAD_X = 0.20  # 20 % šířky celkem → užitná šířka 80 %
SLOT_PAD_Y = 0.20  # 20 % výšky → užitná výška 80 %
SLOT_LINE_GAP = 0.18  # mezera mezi řádky jako podíl fontu 1. řádku
# Georgia bold je širší než 0.5em — raději přeženeme odhad než přetéct
CHAR_WIDTH_EM = 0.68


@dataclass
class Slot:
    generation: int
    slot_index: int
    x: float  # viewBox units
    y: float
    w: float
    h: float

    @property
    def cx(self) -> float:
        return self.x + self.w / 2

    @property
    def cy(self) -> float:
        return self.y + self.h / 2


@dataclass
class Person:
    name: str
    birth: str = ""
    death: str = ""
    marriage: str = ""
    gender: str = ""  # "M" | "F" | ""
    generation: int | None = None
    slot_index: int | None = None


# ---------------------------------------------------------------------------
# SVG → raster
# ---------------------------------------------------------------------------


def render_svg_to_png(svg_path: Path, png_path: Path, width: int = 1800) -> Path:
    png_path.parent.mkdir(parents=True, exist_ok=True)
    script = f"""
import {{ Resvg }} from "@resvg/resvg-js";
import {{ readFileSync, writeFileSync }} from "fs";
const svg = readFileSync({json.dumps(str(svg_path))});
const resvg = new Resvg(svg, {{
  fitTo: {{ mode: "width", value: {int(width)} }},
  background: "white",
}});
writeFileSync({json.dumps(str(png_path))}, resvg.render().asPng());
"""
    subprocess.run(
        ["node", "--input-type=module", "-e", script],
        cwd=str(ROOT),
        check=True,
    )
    if not png_path.exists():
        raise RuntimeError(f"Nepodařilo se vyrenderovat {svg_path}")
    return png_path


# ---------------------------------------------------------------------------
# Detekce
# ---------------------------------------------------------------------------


def build_card_mask(image_bgr: np.ndarray) -> np.ndarray:
    h, w = image_bgr.shape[:2]
    diff = np.linalg.norm(image_bgr.astype(np.float32) - CARD_BGR, axis=2)
    mask = (diff < 35).astype(np.uint8) * 255
    mask[: int(h * 0.12), :] = 0
    mask[:, : int(w * 0.055)] = 0
    mask[:, int(w * 0.975) :] = 0
    mask[: int(h * 0.25), : int(w * 0.28)] = 0
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8), 1)
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((2, 2), np.uint8), 1)
    return mask


def component_boxes(
    mask: np.ndarray,
    img_w: int,
    img_h: int,
) -> list[tuple[int, int, int, int, int]]:
    count, _, stats, _ = cv2.connectedComponentsWithStats(mask, connectivity=8)
    min_area = max(30, int(img_w * img_h * 0.00002))
    boxes: list[tuple[int, int, int, int, int]] = []
    for i in range(1, count):
        x, y, bw, bh, area = map(int, stats[i])
        if area < min_area:
            continue
        if area / max(bw * bh, 1) < 0.4:
            continue
        boxes.append((x, y, bw, bh, area))
    return boxes


def cluster_bands(
    boxes: Sequence[tuple[int, int, int, int, int]],
    *,
    y_tolerance: float,
) -> list[list[tuple[int, int, int, int, int]]]:
    if not boxes:
        return []
    ordered = sorted(boxes, key=lambda b: b[1] + b[3] / 2)
    bands: list[list[tuple[int, int, int, int, int]]] = [[ordered[0]]]
    band_cy = [ordered[0][1] + ordered[0][3] / 2]
    for box in ordered[1:]:
        cy = box[1] + box[3] / 2
        if abs(cy - band_cy[-1]) <= y_tolerance:
            bands[-1].append(box)
            band_cy[-1] = sum(b[1] + b[3] / 2 for b in bands[-1]) / len(bands[-1])
        else:
            bands.append([box])
            band_cy.append(cy)
    for band in bands:
        band.sort(key=lambda b: b[0])
    return bands


def band_cy(band: Sequence[tuple[int, int, int, int, int]]) -> float:
    return sum(b[1] + b[3] / 2 for b in band) / len(band)


def pick_upper_bands(
    bands: list[list[tuple[int, int, int, int, int]]],
) -> list[list[tuple[int, int, int, int, int]]]:
    wants = [1, 2, 4, 8, 16]
    selected: list[list[tuple[int, int, int, int, int]]] = []
    used: set[int] = set()
    for want in wants:
        best_i = None
        best_score = 1e18
        min_cy = band_cy(selected[-1]) + 5 if selected else -1e9
        for i, band in enumerate(bands):
            if i in used:
                continue
            if band_cy(band) < min_cy:
                continue
            n = len(band)
            score = abs(n - want) * 10 + (0 if n == want else 5)
            if score < best_score:
                best_score = score
                best_i = i
        if best_i is None:
            selected.append([])
            continue
        used.add(best_i)
        band = list(bands[best_i])
        if len(band) > want:
            band = sorted(band, key=lambda b: b[2] * b[3], reverse=True)[:want]
            band = sorted(band, key=lambda b: b[0])
        selected.append(band)
    return selected


def align_row_to_columns(
    band: Sequence[tuple[int, int, int, int, int]],
    col_centers: Sequence[float],
    *,
    default_w: int,
    default_h: int,
    row_cy: float,
) -> list[tuple[int, int, int, int, int]]:
    remaining = list(band)
    result: list[tuple[int, int, int, int, int]] = []
    for cx in col_centers:
        if remaining:
            best = min(remaining, key=lambda b: abs(b[0] + b[2] / 2 - cx))
            if abs(best[0] + best[2] / 2 - cx) <= max(18, default_w * 0.9):
                remaining.remove(best)
                result.append(best)
                continue
        x = int(round(cx - default_w / 2))
        y = int(round(row_cy - default_h / 2))
        result.append((x, y, default_w, default_h, default_w * default_h))
    return result


def pick_grid_bands(
    bands: list[list[tuple[int, int, int, int, int]]],
    count: int = 4,
) -> list[list[tuple[int, int, int, int, int]]]:
    candidates = [b for b in bands if len(b) >= 24]
    candidates = sorted(candidates, key=band_cy)

    filtered: list[list[tuple[int, int, int, int, int]]] = []
    for band in candidates:
        if filtered and abs(band_cy(band) - band_cy(filtered[-1])) < 28:
            if len(band) > len(filtered[-1]):
                filtered[-1] = band
            continue
        filtered.append(band)

    # Horní řady svislé sekce (první `count` pásem) = gen 5…, ať neupadne 5. generace
    grid = filtered[:count] if len(filtered) >= count else filtered
    if not grid:
        return [[] for _ in range(count)]

    ref = max(grid, key=len)
    ref_sorted = sorted(ref, key=lambda b: b[0])
    if len(ref_sorted) > 32:
        ref_sorted = sorted(ref, key=lambda b: b[2] * b[3], reverse=True)[:32]
        ref_sorted = sorted(ref_sorted, key=lambda b: b[0])

    col_centers = [b[0] + b[2] / 2 for b in ref_sorted]
    if len(col_centers) < 32:
        left, right = col_centers[0], col_centers[-1]
        col_centers = [left + i * (right - left) / 31 for i in range(32)]
    elif len(col_centers) > 32:
        col_centers = col_centers[:32]

    aligned: list[list[tuple[int, int, int, int, int]]] = []
    for band in grid:
        med_w = int(np.median([b[2] for b in band])) if band else 21
        med_h = int(np.median([b[3] for b in band])) if band else 30
        aligned.append(
            align_row_to_columns(
                band,
                col_centers,
                default_w=med_w,
                default_h=med_h,
                row_cy=band_cy(band) if band else 0,
            )
        )
    while len(aligned) < count:
        aligned.append([])
    return aligned


def detect_slots_pixels(
    image_bgr: np.ndarray,
) -> list[tuple[int, int, int, int, int, int]]:
    """Vrátí (generation, slot_index, x, y, w, h) v pixelech."""
    h, w = image_bgr.shape[:2]
    mask = build_card_mask(image_bgr)
    boxes = component_boxes(mask, w, h)
    if not boxes:
        raise RuntimeError("Nenašly se žádné kartičky v šabloně.")

    split_y = int(h * 0.52)
    horiz: list[tuple[int, int, int, int, int]] = []
    vert: list[tuple[int, int, int, int, int]] = []
    for box in boxes:
        x, y, bw, bh, area = box
        cy = y + bh / 2
        asp = bw / max(bh, 1)
        if cy < split_y:
            if (
                asp >= 1.05
                and w * 0.015 <= bw <= w * 0.12
                and h * 0.015 <= bh <= h * 0.08
            ):
                horiz.append(box)
        else:
            if (
                0.4 <= asp <= 1.05
                and w * 0.008 <= bw <= w * 0.04
                and h * 0.02 <= bh <= h * 0.08
            ):
                vert.append(box)

    upper = pick_upper_bands(cluster_bands(horiz, y_tolerance=h * 0.02))
    # 7 pásů: gen 5 (1) + gen 7 (2: muži/ženy) + gen 8 (4: rodiče mužů + rodiče žen)
    grid = pick_grid_bands(cluster_bands(vert, y_tolerance=h * 0.02), count=7)

    out: list[tuple[int, int, int, int, int, int]] = []
    for generation, band in enumerate(upper):
        for slot_index, (x, y, bw, bh, _a) in enumerate(band):
            out.append((generation, slot_index, x, y, bw, bh))

    if grid:
        for slot_index, (x, y, bw, bh, _a) in enumerate(grid[0]):
            out.append((5, slot_index, x, y, bw, bh))

    for row_offset, band in enumerate(grid[1:3]):
        for slot_index, (x, y, bw, bh, _a) in enumerate(band):
            out.append((7, row_offset * 32 + slot_index, x, y, bw, bh))

    for row_offset, band in enumerate(grid[3:7]):
        for slot_index, (x, y, bw, bh, _a) in enumerate(band):
            out.append((8, row_offset * 32 + slot_index, x, y, bw, bh))
    return out


def pixels_to_viewbox_slots(
    pixel_slots: Sequence[tuple[int, int, int, int, int, int]],
    img_w: int,
    img_h: int,
) -> list[Slot]:
    _, _, vw, vh = SVG_VIEWBOX
    slots: list[Slot] = []
    for generation, slot_index, x, y, bw, bh in pixel_slots:
        slots.append(
            Slot(
                generation=generation,
                slot_index=slot_index,
                x=x / img_w * vw,
                y=y / img_h * vh,
                w=bw / img_w * vw,
                h=bh / img_h * vh,
            )
        )
    return slots


def detect_slots(image_bgr: np.ndarray) -> list[Slot]:
    h, w = image_bgr.shape[:2]
    return pixels_to_viewbox_slots(detect_slots_pixels(image_bgr), w, h)


# ---------------------------------------------------------------------------
# Lidé + labely
# ---------------------------------------------------------------------------


def load_people(path: Path) -> list[Person]:
    raw = json.loads(path.read_text(encoding="utf-8"))
    items = raw["people"] if isinstance(raw, dict) and "people" in raw else raw
    people: list[Person] = []
    for item in items:
        people.append(
            Person(
                name=str(item.get("name") or item.get("jmeno") or "").strip(),
                birth=str(item.get("birth") or item.get("narozeni") or "").strip(),
                death=str(item.get("death") or item.get("umrti") or "").strip(),
                marriage=str(
                    item.get("marriage") or item.get("svatba") or item.get("married") or ""
                ).strip(),
                gender=str(item.get("gender") or item.get("pohlavi") or "").strip().upper(),
                generation=item.get("generation", item.get("generace")),
                slot_index=item.get("slot_index", item.get("slot")),
            )
        )
    return people


def assign_people(
    slots: Sequence[Slot],
    people: Sequence[Person],
) -> dict[tuple[int, int], Person]:
    mapping: dict[tuple[int, int], Person] = {}
    unused: list[Person] = []
    for person in people:
        if person.generation is not None and person.slot_index is not None:
            mapping[(int(person.generation), int(person.slot_index))] = person
        else:
            unused.append(person)
    slot_keys = [(s.generation, s.slot_index) for s in slots]
    for person, key in zip(unused, [k for k in slot_keys if k not in mapping]):
        mapping[key] = person
    return mapping


def year_from(value: str) -> str:
    if not value:
        return ""
    m = re.search(r"(\d{3,4})\s*$", value)
    return m.group(1) if m else ""


def _dedupe(cands: Sequence[str]) -> list[str]:
    seen: set[str] = set()
    out: list[str] = []
    for c in cands:
        if c and c not in seen:
            seen.add(c)
            out.append(c)
    return out


def life_dates_candidates(person: Person) -> list[str]:
    """Řádek narození–úmrtí, od nejúplnějšího po nejkratší."""
    birth = year_from(person.birth) or person.birth.strip()
    death = year_from(person.death) or person.death.strip()
    cands: list[str] = []
    if birth and death:
        cands.append(f"* {birth}  † {death}")
        cands.append(f"*{birth} †{death}")
        cands.append(f"{birth}–{death}")
    elif birth:
        cands.append(f"* {birth}")
        cands.append(f"*{birth}")
        cands.append(birth)
    elif death:
        cands.append(f"† {death}")
        cands.append(death)
    return _dedupe(cands)


def marriage_line_candidates(person: Person) -> list[str]:
    """Samostatný řádek svatby (typicky ženy)."""
    marriage = year_from(person.marriage) or person.marriage.strip()
    is_female = person.gender == "F" or (not person.gender and bool(marriage))
    if not marriage or not is_female:
        return []
    return _dedupe([f"∞ {marriage}", f"∞{marriage}", marriage])


def dates_line(person: Person) -> str:
    """Preferovaný řádek narození–úmrtí (bez svatby)."""
    life = life_dates_candidates(person)
    return life[0] if life else ""


def dates_block_candidates(person: Person) -> list[list[str]]:
    """
    Kandidáti datových řádků: [narození–úmrtí] a volitelně [svatba].
    Každý prvek = seznam 1–2 řádků od nejúplnějšího po kratší.
    """
    life_opts = life_dates_candidates(person) or [""]
    marr_opts = marriage_line_candidates(person)

    blocks: list[list[str]] = []
    if marr_opts:
        for life in life_opts:
            for marr in marr_opts:
                block = [ln for ln in [life, marr] if ln]
                if block:
                    blocks.append(block)
        # fallback: jen svatba
        for marr in marr_opts:
            blocks.append([marr])
    else:
        for life in life_opts:
            if life:
                blocks.append([life])

    # prázdný blok jako poslední možnost (jen jméno)
    if not blocks:
        blocks.append([])
    return blocks


def split_given_surname(full_name: str) -> tuple[str, str]:
    """Poslední slovo = příjmení, zbytek = křestní jméno/jména."""
    parts = (full_name or "?").strip().split()
    if not parts:
        return "?", ""
    if len(parts) == 1:
        return parts[0], ""
    return " ".join(parts[:-1]), parts[-1]


def name_candidates(person: Person) -> list[str]:
    """Celá jména od nejdelšího po nejkratší (gen 0–4)."""
    name = (person.name or "?").strip()
    parts = name.split()
    initials = ""
    if len(parts) >= 2:
        initials = f"{parts[0][0]}{parts[-1][0]}".upper()
    elif name:
        initials = name[:2].upper()

    cands = [name]
    if len(parts) >= 2:
        cands.append(f"{parts[0]} {parts[-1][0]}.")
        cands.append(f"{parts[0][0]}. {parts[-1]}")
    if initials:
        cands.append(initials)

    seen: set[str] = set()
    out: list[str] = []
    for c in cands:
        if c and c not in seen:
            seen.add(c)
            out.append(c)
    return out or ["?"]


def estimate_text_width(text: str, font_size: float) -> float:
    # Širší znaky (M, W, …) a bold → konzervativní odhad
    wide = sum(1 for ch in text if ch.upper() in "MW@#%&")
    base = len(text) + wide * 0.25
    return base * font_size * CHAR_WIDTH_EM


def truncate_to_width(text: str, max_w: float, font_size: float) -> str:
    """Ořízne text s … tak, aby se vešel při dané velikosti fontu."""
    if estimate_text_width(text, font_size) <= max_w:
        return text
    if len(text) <= 1:
        return text
    for n in range(len(text) - 1, 0, -1):
        candidate = text[:n].rstrip() + "…"
        if estimate_text_width(candidate, font_size) <= max_w:
            return candidate
    return text[:1]


def shrink_to_width(text: str, max_w: float, max_size: float, min_font: float) -> float:
    size = max_size
    while size >= min_font:
        if estimate_text_width(text, size) <= max_w:
            return size
        size -= 0.06
    return min_font


def fit_lines_with_padding(
    lines: list[str],
    max_w: float,
    max_h: float,
    *,
    min_font: float = 0.95,
    date_line_count: int = 0,
) -> tuple[list[str], list[float]]:
    """Společné škálování řádků do max_w×max_h včetně mezer."""
    n = len(lines)
    if n == 0:
        return [], []

    line_budget = max_h / (n + SLOT_LINE_GAP * max(0, n - 1))
    start = min(line_budget, max_w * 0.5)
    start = max(min_font, start)

    fitted_lines = list(lines)
    sizes = [shrink_to_width(ln, max_w, start, min_font) for ln in fitted_lines]

    # Datové řádky (narození–úmrtí, svatba) o něco menší než jméno
    if date_line_count > 0 and len(fitted_lines) >= date_line_count:
        for i in range(len(fitted_lines) - date_line_count, len(fitted_lines)):
            sizes[i] = min(sizes[i], sizes[0] * 0.82)
            sizes[i] = shrink_to_width(fitted_lines[i], max_w, sizes[i], min_font)

    gap = sizes[0] * SLOT_LINE_GAP
    total = sum(sizes) + gap * (n - 1)
    if total > max_h and total > 0:
        scale = max_h / total
        sizes = [max(min_font, sz * scale) for sz in sizes]

    # Finální pojistka: ořízni řádky, které i na min_font přetékají
    out_lines: list[str] = []
    out_sizes: list[float] = []
    for ln, sz in zip(fitted_lines, sizes):
        if estimate_text_width(ln, sz) > max_w:
            sz = shrink_to_width(ln, max_w, sz, min_font)
            ln = truncate_to_width(ln, max_w, sz)
        out_lines.append(ln)
        out_sizes.append(round(sz, 2))
    return out_lines, out_sizes


@dataclass
class FittedLabel:
    """lines = texty shora dolů; sizes = font-size ke každému řádku."""
    lines: list[str]
    sizes: list[float]


def fit_label_to_slot(person: Person, slot: Slot) -> FittedLabel:
    """
    Gen 0–4: jméno + narození–úmrtí (+ svatba).
    Gen 5+:  křestní + příjmení + narození–úmrtí (+ svatba).

    Data: 1. řádek * narození † úmrtí, 2. řádek ∞ svatba.
    """
    max_w = slot.w * (1.0 - SLOT_PAD_X)
    max_h = slot.h * (1.0 - SLOT_PAD_Y)
    min_font = 0.9
    date_blocks = dates_block_candidates(person)

    if slot.generation >= 5:
        given, surname = split_given_surname(person.name)
        given_opts = [given]
        if " " in given:
            given_opts.append(given.split()[0])
        if given:
            given_opts.append(given[0] + ".")
        surname_opts = [surname] if surname else [""]
        if surname and len(surname) > 6:
            surname_opts.append(surname[:5] + "…")
            surname_opts.append(surname[0] + ".")

        best: FittedLabel | None = None
        best_score = (-999, -1, -1.0)
        for g in given_opts:
            for s in surname_opts:
                for dates in date_blocks:
                    raw_lines = [ln for ln in [g, s, *dates] if ln]
                    if not raw_lines:
                        continue
                    lines, sizes = fit_lines_with_padding(
                        raw_lines,
                        max_w,
                        max_h,
                        min_font=min_font,
                        date_line_count=len(dates),
                    )
                    truncated = sum(1 for ln in lines if ln.endswith("…"))
                    date_slice = lines[-len(dates) :] if dates else []
                    date_ok = 0 if any(ln.endswith("…") for ln in date_slice) else 1
                    name_len = len(g) + len(s)
                    date_len = sum(len(d) for d in dates)
                    score = (date_ok, -truncated, name_len + date_len, sum(sizes))
                    if best is None or score > best_score:
                        best_score = score
                        best = FittedLabel(lines=lines, sizes=sizes)
        return best or FittedLabel(lines=[person.name or "?"], sizes=[1.0])

    # Gen 0–4: celé jméno + data
    for name in name_candidates(person):
        for dates in date_blocks:
            raw_lines = [name, *dates]
            lines, sizes = fit_lines_with_padding(
                raw_lines,
                max_w,
                max_h,
                min_font=min_font,
                date_line_count=len(dates),
            )
            if lines and not any(ln.endswith("…") for ln in lines):
                return FittedLabel(lines=lines, sizes=sizes)

    name = name_candidates(person)[-1]
    dates = date_blocks[-1] if date_blocks else []
    raw_lines = [name, *dates]
    lines, sizes = fit_lines_with_padding(
        raw_lines,
        max_w,
        max_h,
        min_font=min_font,
        date_line_count=len(dates),
    )
    return FittedLabel(lines=lines, sizes=sizes)


# ---------------------------------------------------------------------------
# SVG výstup
# ---------------------------------------------------------------------------


def write_filled_svg(
    slots: Sequence[Slot],
    assignment: dict[tuple[int, int], Person],
    template_href: str,
    out_path: Path | None = None,
) -> str:
    _, _, vw, vh = SVG_VIEWBOX
    parts: list[str] = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        f'<svg xmlns="http://www.w3.org/2000/svg" '
        f'xmlns:xlink="http://www.w3.org/1999/xlink" '
        f'viewBox="0 0 {vw:g} {vh:g}" width="100%" height="100%" '
        f'preserveAspectRatio="xMidYMid meet">',
        f'  <image href="{xml.sax.saxutils.escape(template_href)}" '
        f'xlink:href="{xml.sax.saxutils.escape(template_href)}" '
        f'x="0" y="0" width="{vw:g}" height="{vh:g}" '
        f'preserveAspectRatio="xMidYMid meet" />',
        '  <g id="people-labels" font-family="Georgia, \'Times New Roman\', serif" '
        'fill="#2c1a0f" text-anchor="middle">',
    ]

    for slot in slots:
        person = assignment.get((slot.generation, slot.slot_index))
        if not person or not person.name:
            continue
        fitted = fit_label_to_slot(person, slot)
        tip = person.name
        if person.birth:
            tip += f"\n* {person.birth}"
        if person.death:
            tip += f"\n† {person.death}"
        if person.marriage:
            tip += f"\n∞ {person.marriage}"

        lines = fitted.lines
        sizes = fitted.sizes
        if not lines:
            continue

        if len(lines) == 1:
            parts.append(
                f'    <text x="{slot.cx:.3f}" y="{slot.cy:.3f}" '
                f'font-size="{sizes[0]:.2f}" font-weight="600" '
                f'dominant-baseline="central">'
                f"<title>{xml.sax.saxutils.escape(tip)}</title>"
                f"{xml.sax.saxutils.escape(lines[0])}</text>"
            )
            continue

        gap = sizes[0] * SLOT_LINE_GAP
        block_h = sum(sizes) + gap * (len(lines) - 1)
        y = slot.cy - block_h / 2 + sizes[0] * 0.8
        date_texts = {
            *life_dates_candidates(person),
            *marriage_line_candidates(person),
        }
        tspans: list[str] = []
        for i, (line, size) in enumerate(zip(lines, sizes)):
            is_dates = line in date_texts
            fill_attr = ' fill="#4a3424"' if is_dates else ""
            weight = "" if is_dates else ' font-weight="600"'
            tspans.append(
                f'<tspan x="{slot.cx:.3f}" y="{y:.3f}" '
                f'font-size="{size:.2f}"{fill_attr}{weight}>'
                f"{xml.sax.saxutils.escape(line)}</tspan>"
            )
            if i + 1 < len(lines):
                y += gap + sizes[i + 1] * 0.85

        parts.append(
            f'    <text x="{slot.cx:.3f}">'
            f"<title>{xml.sax.saxutils.escape(tip)}</title>"
            f"{''.join(tspans)}</text>"
        )

    parts.append("  </g>")
    parts.append("</svg>")
    content = "\n".join(parts) + "\n"
    if out_path is not None:
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(content, encoding="utf-8")
    return content


def write_slots_json(slots: Sequence[Slot], out_path: Path, img_w: int, img_h: int) -> None:
    payload = {
        "template": "sablona_rodokmen_2.svg",
        "viewBox": list(SVG_VIEWBOX),
        "rasterSize": [img_w, img_h],
        "expectedCounts": EXPECTED_COUNTS,
        "slots": [asdict(s) for s in slots],
        "countsByGeneration": {
            str(g): sum(1 for s in slots if s.generation == g)
            for g in range(len(EXPECTED_COUNTS))
        },
    }
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")


def load_slots_json(path: Path) -> list[Slot]:
    raw = json.loads(path.read_text(encoding="utf-8"))
    items = raw["slots"] if isinstance(raw, dict) else raw
    return [
        Slot(
            generation=int(item["generation"]),
            slot_index=int(item["slot_index"]),
            x=float(item["x"]),
            y=float(item["y"]),
            w=float(item["w"]),
            h=float(item["h"]),
        )
        for item in items
    ]


def write_debug_boxes(
    image_bgr: np.ndarray,
    pixel_slots: Sequence[tuple[int, int, int, int, int, int]],
    out_path: Path,
) -> None:
    debug = image_bgr.copy()
    colors = [
        (0, 0, 255),
        (0, 128, 255),
        (0, 255, 255),
        (0, 255, 0),
        (255, 255, 0),
        (255, 128, 0),
        (255, 0, 0),
        (255, 0, 255),
        (128, 0, 255),
    ]
    for generation, _si, x, y, bw, bh in pixel_slots:
        color = colors[generation % len(colors)]
        cv2.rectangle(debug, (x, y), (x + bw - 1, y + bh - 1), color, 1)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(out_path), debug)


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------


def parse_args() -> argparse.Namespace:
    p = argparse.ArgumentParser(
        description="Detekuje sloty v SVG šabloně a vyplní je jako SVG text.",
    )
    p.add_argument("--svg", type=Path, default=DEFAULT_SVG)
    p.add_argument("--raster", type=Path, default=DEFAULT_RASTER)
    p.add_argument("--people", type=Path, default=DEFAULT_PEOPLE)
    p.add_argument("--slots", type=Path, default=None)
    p.add_argument(
        "--out-svg",
        type=Path,
        default=ROOT / "public" / "assets" / "rodokmen-filled.svg",
    )
    p.add_argument("--out-slots", type=Path, default=DEFAULT_SLOTS)
    p.add_argument("--debug-boxes", type=Path, default=None)
    p.add_argument("--render-width", type=int, default=1800)
    p.add_argument("--force-render", action="store_true")
    p.add_argument("--redetect", action="store_true")
    p.add_argument(
        "--stdout-svg",
        action="store_true",
        help="Vyplněné SVG na stdout (pro API).",
    )
    return p.parse_args()


def main() -> None:
    args = parse_args()
    log = (
        (lambda *a, **k: print(*a, **k, file=sys.stderr))
        if args.stdout_svg
        else print
    )

    if not args.svg.exists():
        raise SystemExit(f"SVG šablona neexistuje: {args.svg}")

    raster = Path(args.raster)
    if args.force_render or not raster.exists():
        log(f"Renderuji SVG → {raster}")
        render_svg_to_png(args.svg, raster, width=args.render_width)

    image = cv2.imread(str(raster), cv2.IMREAD_COLOR)
    if image is None:
        raise SystemExit(f"Nelze načíst raster: {raster}")

    img_h, img_w = image.shape[:2]
    log(f"Raster: {raster} ({img_w}×{img_h})")

    slots_path = args.slots or DEFAULT_SLOTS
    pixel_slots: list[tuple[int, int, int, int, int, int]] | None = None

    if not args.redetect and Path(slots_path).exists():
        slots = load_slots_json(Path(slots_path))
        log(f"Sloty z cache: {slots_path} ({len(slots)})")
    else:
        pixel_slots = detect_slots_pixels(image)
        slots = pixels_to_viewbox_slots(pixel_slots, img_w, img_h)
        write_slots_json(slots, args.out_slots, img_w, img_h)
        log(f"Sloty JSON: {args.out_slots}")

    counts = {
        g: sum(1 for s in slots if s.generation == g)
        for g in range(len(EXPECTED_COUNTS))
    }
    log("Detekované sloty:", counts)
    if counts != {i: c for i, c in enumerate(EXPECTED_COUNTS)}:
        log("Varování: očekáváno", EXPECTED_COUNTS)

    if args.debug_boxes:
        if pixel_slots is None:
            # zpětný přepočet z viewBoxu
            _, _, vw, vh = SVG_VIEWBOX
            pixel_slots = [
                (
                    s.generation,
                    s.slot_index,
                    int(s.x / vw * img_w),
                    int(s.y / vh * img_h),
                    max(1, int(s.w / vw * img_w)),
                    max(1, int(s.h / vh * img_h)),
                )
                for s in slots
            ]
        write_debug_boxes(image, pixel_slots, args.debug_boxes)
        log(f"Debug boxy: {args.debug_boxes}")

    if not args.people.exists():
        raise SystemExit(f"Chybí JSON s lidmi: {args.people}")

    people = load_people(args.people)
    assignment = assign_people(slots, people)
    log(f"Přiřazeno osob: {len(assignment)} / slotů {len(slots)}")

    # Raster šablony jako pozadí (spolehlivé v náhledu i PDF).
    # Samotný zdroj zůstává SVG — raster se z něj generuje.
    template_href = "/assets/rodokmen-raster.png"
    svg_text = write_filled_svg(
        slots,
        assignment,
        template_href=template_href,
        out_path=None if args.stdout_svg else args.out_svg,
    )

    if args.stdout_svg:
        sys.stdout.write(svg_text)
    else:
        log(f"Vyplněné SVG: {args.out_svg}")


if __name__ == "__main__":
    main()
