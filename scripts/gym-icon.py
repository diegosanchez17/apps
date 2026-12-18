"""Draws the Gimchop icon (a pixel-art arm flexing, with a heart tattoo) into public/gym/.

Run: python scripts/gym-icon.py. Edit ART to change the drawing; every output comes from it.
"""
import struct
import zlib
from pathlib import Path

BG = '#1f1c1d'
COLORS = {'S': '#e0a77a', 'D': '#c48a5f', 'R': '#cd3b3b', 'H': '#cd3b3b'}
# 20 x 20 cells. The arm runs off the left edge; the fist stays inside the safe circle of a maskable icon.
ART = [
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '............RRR.....',
    '............SSS.....',
    '.......SSS..SSS.....',
    '......SSSSS.SSS.....',
    '.....SSSSSSSSSS.....',
    'SSSSSSSSSSSSSSS.....',
    'DDDDDDDDDDDDDD......',
    'DDDDDDDDDDDDD.......',
    '....................',
    '....................',
    '....................',
    '....................',
]
# The tattoo, in squares a third of a cell, so it can be a proper heart: it covers cells 7-9 of rows 11-13.
HEART = [
    '.HHH.HHH.',
    'HHHHHHHHH',
    'HHHHHHHHH',
    '.HHHHHHH.',
    '..HHHHH..',
    '...HHH...',
    '....H....',
]
HEART_AT = (7, 11 + 1 / 3)  # top-left corner, in cells
# The fist, in the same small squares: rounded, with the creases of the curled fingers facing the biceps. Cells 11-15 of rows 5-7.
FIST = [
    '....SSSSSSSS...',
    '..SSSSSSSSSSSS.',
    '.SSSSSSSSSSSSSS',
    '.DDDDSSSSSSSSSS',
    'SSSSSSSSSSSSSSS',
    '.DDDDSSSSSSSSSS',
    'SSSSSSSSSSSSSSS',
    '.SSSSSSSSSSSSS.',
    '...SSSSSSSSSS..',
]
FIST_AT = (11, 5)
MINI = 3  # mini squares per cell
OUT = Path(__file__).resolve().parent.parent / 'public' / 'gym'


def rgb(hex_: str) -> tuple[int, int, int]:
    return tuple(int(hex_[i:i + 2], 16) for i in (1, 3, 5))


def small(grid: list[str], at: tuple[float, float], cx: float, cy: float) -> str | None:
    hx, hy = int((cx - at[0]) * MINI // 1), int((cy - at[1]) * MINI // 1)
    if cx >= at[0] and cy >= at[1] and hy < len(grid) and hx < len(grid[0]) and grid[hy][hx] in COLORS:
        return COLORS[grid[hy][hx]]
    return None


def color_at(cx: float, cy: float) -> str:
    fist = small(FIST, FIST_AT, cx, cy)
    if fist:
        return fist
    hx, hy = int((cx - HEART_AT[0]) * MINI // 1), int((cy - HEART_AT[1]) * MINI // 1)
    if cx >= HEART_AT[0] and cy >= HEART_AT[1] and hy < len(HEART) and hx < len(HEART[0]) and HEART[hy][hx] == 'H':
        return COLORS['H']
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
    for grid, at in ((HEART, HEART_AT), (FIST, FIST_AT)):
        cells += ''.join(
            f'<rect x="{at[0] + x * side:.4f}" y="{at[1] + y * side:.4f}" width="{side + 0.01:.4f}" height="{side + 0.01:.4f}" fill="{COLORS[ch]}"/>'
            for y, row in enumerate(grid) for x, ch in enumerate(row) if ch in COLORS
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
