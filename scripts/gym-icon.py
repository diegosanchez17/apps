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
    '............SSS.....',
    '...........SSSSS....',
    '...........SSSSS....',
    '............RRR.....',
    '............SSS.....',
    '.......SSS..SSS.....',
    '......SHSHS.SSS.....',
    '.....SSHHHSSSSS.....',
    'SSSSSSSSHSSSSSS.....',
    'DDDDDDDDDDDDDD......',
    'DDDDDDDDDDDDD.......',
    '....................',
    '....................',
    '....................',
    '....................',
]
OUT = Path(__file__).resolve().parent.parent / 'public' / 'gym'


def rgb(hex_: str) -> tuple[int, int, int]:
    return tuple(int(hex_[i:i + 2], 16) for i in (1, 3, 5))


def png(size: int, path: Path) -> None:
    n = len(ART)
    rows = []
    for y in range(size):
        line = bytearray([0])
        for x in range(size):
            ch = ART[y * n // size][x * n // size]
            line += bytes(rgb(COLORS.get(ch, BG)))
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
