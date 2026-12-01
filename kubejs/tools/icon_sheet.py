#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""预览表：把一批 16x16 图标拼成 8 倍总览，以及"现在 vs 新"的对照表。

    from icon_sheet import sheet, compare_sheet
    sheet(icons, "build/sheet.png")
"""
import os

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = os.path.abspath(os.path.join(HERE, "..", "assets", "kubejs", "textures",
                                    "item"))


def tile(img, size, bg=(58, 58, 64, 255)):
    """放大到 size，垫棋盘格，透明区才看得清。"""
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(out)
    step = max(2, size // 8)
    for by in range(0, size, step):
        for bx in range(0, size, step):
            if (bx // step + by // step) % 2:
                d.rectangle([bx, by, bx + step - 1, by + step - 1], fill=bg)
    out.alpha_composite(img.resize((size, size), Image.NEAREST))
    return out


def sheet(icons, path, scale=8, cols=10, title=None):
    """icons: {id: RGBA Image}。上面 8 倍放大，下面一行 1 倍实拍。"""
    font = ImageFont.load_default()
    cell_w = 16 * scale + 10
    cell_h = 16 * scale + 16
    rows = (len(icons) + cols - 1) // cols
    W = cols * cell_w + 10
    top = 18 if title else 4
    H = top + rows * cell_h + 10 + 22
    img = Image.new("RGBA", (W, H), (36, 36, 40, 255))
    d = ImageDraw.Draw(img)
    if title:
        d.text((8, 5), title, font=font, fill=(196, 196, 202, 255))

    for i, item_id in enumerate(sorted(icons)):
        cx = 5 + (i % cols) * cell_w
        cy = top + (i // cols) * cell_h
        img.alpha_composite(tile(icons[item_id], 16 * scale), (cx, cy))
        d.text((cx + 2, cy + 16 * scale + 3), item_id[:22], font=font,
               fill=(210, 210, 214, 255))

    y1 = top + rows * cell_h + 8
    d.text((6, y1 - 11), "1x, on item slot grey", font=font, fill=(170, 170, 176, 255))
    d.rectangle([5, y1, W - 6, y1 + 18], fill=(139, 139, 139, 255))
    x = 8
    for item_id in sorted(icons):
        img.alpha_composite(icons[item_id], (x, y1 + 1))
        x += 20
    img.convert("RGB").save(path)
    return path


def compare_sheet(icons, path, scale=6):
    """左：目录里现在那张；中：新图标；只比两边都有的 id。"""
    font = ImageFont.load_default()
    ids = [i for i in sorted(icons) if os.path.isfile(os.path.join(GAME, i + ".png"))]
    if not ids:
        return None
    cell_w = 16 * scale + 12
    row_h = 16 * scale + 6
    W = cell_w * 2 + 150
    H = row_h * len(ids) + 26
    img = Image.new("RGBA", (W, H), (36, 36, 40, 255))
    d = ImageDraw.Draw(img)
    d.text((76, 8), "current", font=font, fill=(170, 170, 176, 255))
    d.text((76 + cell_w, 8), "new", font=font, fill=(170, 170, 176, 255))
    for r, item_id in enumerate(ids):
        y = 22 + r * row_h
        cur = Image.open(os.path.join(GAME, item_id + ".png")).convert("RGBA")
        if cur.size != (16, 16):
            cur = cur.resize((16, 16), Image.NEAREST)
        img.alpha_composite(tile(cur, 16 * scale), (70, y))
        img.alpha_composite(tile(icons[item_id], 16 * scale), (70 + cell_w, y))
        d.text((8, y + 16 * scale // 2 - 4), item_id[:14], font=font,
               fill=(210, 210, 214, 255))
    img.convert("RGB").save(path)
    return path
