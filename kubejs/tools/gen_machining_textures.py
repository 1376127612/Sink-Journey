#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""加工内件贴图生成器（P3）

七个 16×16 方块贴图，全部按“一块机加工过的钢件”画，不写死具体分辨率之外的细节：

  卡盘（workholding）  chuck_three_jaw / chuck_four_jaw / chuck_precision
  砂轮（abrasive）     wheel_corundum / wheel_silicon_carbide / wheel_cbn / wheel_diamond

画法：底色钢板 + 四周倒角阴影，中间按用途叠不同图案——
卡盘是同心圆 + 爪齿，砂轮是圆盘 + 磨粒噪点（金刚石另加分段块）。

输出：kubejs/assets/kubejs/textures/block/machining/<id>.png
用法：python kubejs/tools/gen_machining_textures.py
"""

import os
import random

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "kubejs", "assets", "kubejs", "textures", "block", "machining")

STEEL = (108, 113, 118)
STEEL_DARK = (74, 78, 83)
STEEL_LIGHT = (138, 144, 150)


def plate(base, edge_dark=True):
    img = Image.new("RGBA", (16, 16), base + (255,))
    px = img.load()
    for i in range(16):
        px[i, 0] = STEEL_LIGHT + (255,)
        px[0, i] = STEEL_LIGHT + (255,)
        if edge_dark:
            px[i, 15] = STEEL_DARK + (255,)
            px[15, i] = STEEL_DARK + (255,)
    return img


def disc(img, color, hole=STEEL_DARK):
    px = img.load()
    for y in range(16):
        for x in range(16):
            d = ((x - 7.5) ** 2 + (y - 7.5) ** 2) ** 0.5
            if d <= 7.0:
                px[x, y] = color + (255,)
            if d <= 2.0:
                px[x, y] = hole + (255,)
    return img


def jaws(img, count, color, offset=0):
    px = img.load()
    for k in range(count):
        # 沿 16 格画一条从边缘指向中心的爪齿
        import math
        a = math.radians(offset + k * (360.0 / count))
        for t in range(3, 8):
            x = int(round(7.5 + math.cos(a) * t))
            y = int(round(7.5 + math.sin(a) * t))
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    if 0 <= x + dx < 16 and 0 <= y + dy < 16:
                        px[x + dx, y + dy] = color + (255,)
    return img


def grit(img, color, density=0.30, seed=1):
    rnd = random.Random(seed)
    px = img.load()
    for y in range(16):
        for x in range(16):
            d = ((x - 7.5) ** 2 + (y - 7.5) ** 2) ** 0.5
            if d <= 7.0 and rnd.random() < density:
                px[x, y] = color + (255,)
    return img


def rings(img, color):
    px = img.load()
    for y in range(16):
        for x in range(16):
            d = ((x - 7.5) ** 2 + (y - 7.5) ** 2) ** 0.5
            if 3.0 < d < 6.4 and int(d) % 2 == 0:
                px[x, y] = color + (255,)
    return img


def main():
    os.makedirs(OUT, exist_ok=True)

    img = disc(plate(STEEL), (86, 90, 95))
    jaws(img, 3, STEEL_LIGHT, offset=-90)
    img.save(os.path.join(OUT, "chuck_three_jaw.png"))

    img = disc(plate(STEEL), (86, 90, 95))
    jaws(img, 4, STEEL_LIGHT, offset=-90)
    img.save(os.path.join(OUT, "chuck_four_jaw.png"))

    img = disc(plate((116, 122, 130)), (96, 102, 110), hole=(58, 62, 68))
    rings(img, (150, 158, 166))
    jaws(img, 6, (168, 176, 184), offset=-90)
    img.save(os.path.join(OUT, "chuck_precision.png"))

    img = disc(plate(STEEL), (226, 216, 200))
    grit(img, (204, 190, 172), 0.45, seed=3)
    img.save(os.path.join(OUT, "wheel_corundum.png"))

    img = disc(plate(STEEL), (58, 86, 68))
    grit(img, (36, 58, 46), 0.45, seed=7)
    img.save(os.path.join(OUT, "wheel_silicon_carbide.png"))

    img = disc(plate(STEEL), (138, 106, 62))
    grit(img, (104, 78, 44), 0.35, seed=11)
    rings(img, (168, 132, 82))
    img.save(os.path.join(OUT, "wheel_cbn.png"))

    img = disc(plate((124, 130, 138)), (72, 76, 82), hole=(52, 56, 62))
    rings(img, (196, 232, 228))
    grit(img, (208, 238, 234), 0.10, seed=13)
    img.save(os.path.join(OUT, "wheel_diamond.png"))

    print("贴图已生成 → %s" % OUT)


if __name__ == "__main__":
    main()
