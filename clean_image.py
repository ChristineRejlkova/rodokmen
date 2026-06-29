#!/usr/bin/env python3
"""Vyretušuje texty v bílých kartičkách rodokmenové šablony."""

from __future__ import annotations

import argparse
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

CARD_FILL_RGB = (244, 235, 225)  # #F4EBE1
CARD_FILL_BGR = (225, 235, 244)

DEFAULT_INPUT = Path(__file__).resolve().parent / "public" / "ancestry-template.png"
DEFAULT_OUTPUT = Path(__file__).resolve().parent / "public" / "ancestry-template-clean.png"

# Levý okraj mřížky (bez popisků generací v postranním sloupci).
CONTENT_LEFT = 78
CONTENT_RIGHT = 712

# Výchozí pásma generací pro šablonu 723×1024 px (y0, y1).
DEFAULT_BANDS: list[tuple[int, int]] = [
    (310, 360),  # JÁ
    (403, 451),  # 1. generace – rodiče (2)
    (483, 528),  # 2. generace – prarodiče (4)
    (561, 603),  # 3. generace (8)
    (643, 685),  # 4. generace (16)
    (727, 767),  # 5. generace (32)
    (808, 845),  # 6. generace (64)
    (891, 926),  # 7. generace (128)
    (969, 1003),  # 8. generace (256)
]

EXPECTED_COUNTS = [1, 2, 4, 8, 16, 32, 64, 128, 256]
INSET_PX = 1


def build_card_mask(image: np.ndarray) -> np.ndarray:
    """Vytvoří masku bílých kartiček včetně tmavého textu uvnitř."""
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB).astype(np.float32)
    target = np.array(CARD_FILL_RGB, dtype=np.float32)

    color_distance = np.linalg.norm(rgb - target, axis=2)
    cream = color_distance < 24
    dark = gray < 135

    mask = cream.copy()
    for offset in range(1, 18):
        left_cream = np.zeros_like(cream)
        right_cream = np.zeros_like(cream)
        left_cream[:, offset:] = cream[:, :-offset]
        right_cream[:, :-offset] = cream[:, offset:]
        mask |= dark & left_cream & right_cream

    mask[:, :CONTENT_LEFT] = False
    return mask.astype(np.uint8)


def detect_bands(card_mask: np.ndarray, start_y: int = 300) -> list[tuple[int, int]]:
    """Automaticky najde horizontální pásma kartiček pod kmenem stromu."""
    height = card_mask.shape[0]
    row_sum = card_mask[start_y:].sum(axis=1).astype(float)
    row_sum = np.convolve(row_sum, np.ones(7) / 7, mode="same")

    bands: list[tuple[int, int]] = []
    band_start: int | None = None

    for index, value in enumerate(row_sum):
        y = index + start_y
        if value > 12 and band_start is None:
            band_start = y
        elif value <= 12 and band_start is not None:
            if y - band_start >= 6:
                bands.append((band_start, y - 1))
            band_start = None

    if band_start is not None and height - band_start >= 6:
        bands.append((band_start, height - 1))

    merged: list[tuple[int, int]] = []
    for band in bands:
        if merged and band[0] - merged[-1][1] < 8:
            merged[-1] = (merged[-1][0], band[1])
        else:
            merged.append(band)

    return merged


def resolve_bands(card_mask: np.ndarray) -> list[tuple[int, int]]:
    detected = detect_bands(card_mask)
    if len(detected) == len(EXPECTED_COUNTS):
        return detected
    return DEFAULT_BANDS


def connected_component_boxes(
    card_mask: np.ndarray,
    y0: int,
    y1: int,
) -> list[tuple[int, int, int, int, int]]:
    slice_mask = card_mask[y0 : y1 + 1, CONTENT_LEFT:CONTENT_RIGHT]
    kernel_height = max(3, min(15, (y1 - y0 + 1) // 2))
    closed = cv2.morphologyEx(
        slice_mask,
        cv2.MORPH_CLOSE,
        cv2.getStructuringElement(cv2.MORPH_RECT, (1, kernel_height)),
    )

    count, _, stats, _ = cv2.connectedComponentsWithStats(closed, connectivity=8)
    boxes: list[tuple[int, int, int, int, int]] = []

    for index in range(1, count):
        x, y, width, height, area = stats[index]
        if area < 25:
            continue
        boxes.append(
            (
                int(x + CONTENT_LEFT),
                int(y + y0),
                int(width),
                int(height),
                int(area),
            )
        )

    return boxes


def grid_boxes(y0: int, y1: int, count: int) -> list[tuple[int, int, int, int]]:
    total_width = CONTENT_RIGHT - CONTENT_LEFT
    cell_width = total_width / count
    band_height = y1 - y0 + 1

    return [
        (
            int(CONTENT_LEFT + index * cell_width),
            y0,
            max(1, int(cell_width)),
            band_height,
        )
        for index in range(count)
    ]


def select_boxes(
    card_mask: np.ndarray,
    y0: int,
    y1: int,
    expected_count: int,
) -> list[tuple[int, int, int, int]]:
    detected = connected_component_boxes(card_mask, y0, y1)

    if expected_count >= 64 and len(detected) < expected_count * 0.55:
        return grid_boxes(y0, y1, expected_count)

    if len(detected) > expected_count:
        detected = sorted(detected, key=lambda item: item[4], reverse=True)[
            :expected_count
        ]
        detected = sorted(detected, key=lambda item: item[0])
        return [(x, y, width, height) for x, y, width, height, _ in detected]

    if len(detected) == expected_count:
        detected = sorted(detected, key=lambda item: item[0])
        return [(x, y, width, height) for x, y, width, height, _ in detected]

    if expected_count >= 8:
        return grid_boxes(y0, y1, expected_count)

    if detected:
        detected = sorted(detected, key=lambda item: item[0])[:expected_count]
        return [(x, y, width, height) for x, y, width, height, _ in detected]

    return grid_boxes(y0, y1, expected_count)


def clean_cards(image: np.ndarray, card_mask: np.ndarray) -> np.ndarray:
    output = image.copy()
    bands = resolve_bands(card_mask)

    if len(bands) != len(EXPECTED_COUNTS):
        raise ValueError(
            f"Počet pásem ({len(bands)}) neodpovídá počtu generací ({len(EXPECTED_COUNTS)}).",
        )

    for (y0, y1), expected_count in zip(bands, EXPECTED_COUNTS):
        for x, y, width, height in select_boxes(card_mask, y0, y1, expected_count):
            x1 = x + width - 1
            y1_box = y + height - 1
            cv2.rectangle(
                output,
                (x + INSET_PX, y + INSET_PX),
                (x1 - INSET_PX, y1_box - INSET_PX),
                CARD_FILL_BGR,
                thickness=-1,
            )

    return output


def clean_image(input_path: Path, output_path: Path) -> None:
    image = cv2.imread(str(input_path), cv2.IMREAD_COLOR)
    if image is None:
        raise FileNotFoundError(f"Nelze načíst obrázek: {input_path}")

    card_mask = build_card_mask(image)
    cleaned = clean_cards(image, card_mask)

    output_path.parent.mkdir(parents=True, exist_ok=True)
    rgb = cv2.cvtColor(cleaned, cv2.COLOR_BGR2RGB)
    Image.fromarray(rgb).save(output_path, format="PNG", optimize=True)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Vymaže texty z bílých kartiček rodokmenové šablony.",
    )
    parser.add_argument(
        "input",
        nargs="?",
        type=Path,
        default=DEFAULT_INPUT,
        help="Vstupní obrázek (.jpg / .png)",
    )
    parser.add_argument(
        "-o",
        "--output",
        type=Path,
        default=DEFAULT_OUTPUT,
        help="Výstupní cesta pro vyčištěný obrázek",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    clean_image(args.input, args.output)
    print(f"Uloženo: {args.output}")


if __name__ == "__main__":
    main()
