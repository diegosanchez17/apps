"""Draws the Gimchop icon (a pixel-art dumbbell, with a little heart above it) into public/gym/.

Run: python scripts/gym-icon.py. Edit ART and HEART to change the drawing; every output comes from them.
"""
import struct
import zlib
from pathlib import Path

BG = '#1f1c1d'
COLORS = {
    'L': '#d9dde3',  # steel, lit edge
    'P': '#9aa0a9',  # steel
    'D': '#5f646c',  # steel, shadow
    'K': '#3e4248',  # steel, deep shadow
    'H': '#cd3b3b',  # heart
    'h': '#f28b8b',  # heart shine
}
# 20 x 20 cells. Everything stays inside (or a hair outside) the safe circle of a maskable icon.
ART = [
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '...LLL........LLL...',
    '...LPDL......LLPD...',
    '..DLPDP......PLPDD..',
    '..DLPDPLLLLLLPLPDD..',
    '..KLPDPDDDDDDPLPDK..',
    '..KLPDP......PLPDK..',
    '...LPDK......KLPD...',
    '...KKK........KKK...',
    '....................',
    '....................',
    '....................',
    '....................',
]
# The heart, in squares half a cell wide, so it reads as a proper heart next to the chunkier dumbbell.
HEART = [
    '.HHH.HHH.',
    'HhhHHHHHH',
    'HhHHHHHHH',
    '.HHHHHHH.',
    '..HHHHH..',
    '...HHH...',
    '....H....',
]
HEART_AT = (13.25, 3.5)  # top-left corner, in cells: up and to the right of the dumbbell
MINI = 2  # mini squares per cell
OUT = Path(__file__).resolve().parent.parent / 'public' / 'gym'


def rgb(hex_: str) -> tuple[int, int, int]:
    return tuple(int(hex_[i:i + 2], 16) for i in (1, 3, 5))


def color_at(cx: float, cy: float) -> str:
    hx, hy = int((cx - HEART_AT[0]) * MINI // 1), int((cy - HEART_AT[1]) * MINI // 1)
    if cx >= HEART_AT[0] and cy >= HEART_AT[1] and hy < len(HEART) and hx < len(HEART[0]) and HEART[hy][hx] != '.':
        return COLORS[HEART[hy][hx]]
    return COLORS.get(ART[int(cy)][int(cx)], BG)


def png(size: int, path: Path) -> None:
    n = len(ART)
    rows = []
    for y in range(size):
        line = bytearray([0])
        for x in range(size):
            line += bytes(rgb(color_at((x + 0.5) * n / size, (y + 0.5) * n / size)))
        rows.append(bytes(line))
    def chunk(kind: bytes, data: bytes) -> bytes:
        return struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data) & 0xFFFFFFFF)
    data = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0)) \
        + chunk(b'IDAT', zlib.compress(b''.join(rows), 9)) + chunk(b'IEND', b'')
    path.write_bytes(data)


def svg(path: Path) -> None:
    n = len(ART)
    cells = ''.join(
        f'<rect x="{x}" y="{y}" width="1.02" height="1.02" fill="{COLORS[ch]}"/>'
        for y, row in enumerate(ART) for x, ch in enumerate(row) if ch in COLORS
    )
    side = 1 / MINI
    cells += ''.join(
        f'<rect x="{HEART_AT[0] + x * side:.4f}" y="{HEART_AT[1] + y * side:.4f}" width="{side + 0.01:.4f}" height="{side + 0.01:.4f}" fill="{COLORS[ch]}"/>'
        for y, row in enumerate(HEART) for x, ch in enumerate(row) if ch != '.'
    )
    path.write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {n} {n}" shape-rendering="crispEdges">'
        f'<!-- Made by scripts/gym-icon.py --><rect width="{n}" height="{n}" rx="4.4" fill="{BG}"/>{cells}</svg>\n',
        encoding='utf-8',
    )


assert len(ART) == 20 and all(len(r) == 20 for r in ART)
png(512, OUT / 'icon-512.png')
png(192, OUT / 'icon-192.png')
png(180, OUT / 'apple-touch-icon.png')
svg(OUT / 'icon.svg')
print('ok')
