"""热源内件（温度档）的 16×16 贴图。

一族六档，档位越高底色越冷、发热体越亮：

    保温层    T0      0 ℃   矿棉毡，没有发热体
    陶瓷发热体 T1   1500 ℃   氧化铝管里一根暗红螺旋丝
    石墨发热体 T2   2000 ℃   石墨块 + 橘黄电热槽
    钼发热体   T3   3000 ℃   反射屏环 + 白黄炉膛
    钨发热体   T4   4000 ℃   钨丝网 + 白炽中心
    等离子炬   T5   6000 ℃   紫蓝弧光 + 亮芯

底板沿用元件贴图那套（掠光余弦 + 细噪声），符号用发热色画，
所以背包里一眼能看出"这是热源、这是第几档"。用法：

    python kubejs/tools/gen_heat_sources.py

输出：kubejs/assets/kubejs/textures/block/heat_source/<id>.png
     外加一张校对用联系表 item_icon_exporter_output/heat_sources_sheet.png
"""
import math
import os
import random

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "kubejs", "textures", "block", "heat_source")

SIZE = 16

# id → (形状, 底板色, 发热色, 摄氏度)
SOURCES = {
    "heat_source_insulation": ("felt", (152, 148, 140), (176, 168, 150), 0),
    "heat_source_ceramic": ("coil", (206, 178, 146), (186, 74, 44), 1500),
    "heat_source_graphite": ("block", (86, 88, 92), (232, 148, 52), 2000),
    "heat_source_molybdenum": ("reflector", (96, 104, 124), (250, 214, 120), 3000),
    "heat_source_tungsten": ("mesh", (108, 106, 118), (255, 246, 214), 4000),
    "heat_source_plasma": ("arc", (112, 116, 150), (188, 164, 255), 6000),
}


def shade(color, factor):
    return tuple(max(0, min(255, int(round(c * factor)))) for c in color)


def base_plate(color, rng):
    img = Image.new("RGBA", (SIZE, SIZE))
    px = img.load()
    for y in range(SIZE):
        lit = 1.06 - 0.22 * math.cos((y + 0.5) / SIZE * 2 * math.pi)
        for x in range(SIZE):
            grain = 1.0 + (rng.random() - 0.5) * 0.05
            stock = 1.0 + 0.04 * math.sin(x * 1.7 + y * 0.3)
            r, g, b = shade(color, lit * grain * stock)
            px[x, y] = (r, g, b, 255)
    return img


def draw_glyph(img, shape, base, hot):
    d = ImageDraw.Draw(img)
    dark = shade(base, 0.55)
    hi = shade(hot, 1.15)

    if shape == "felt":
        # 矿棉毡：斜向短纤维，没有热源，只有一层布纹
        for i in range(-16, 16, 3):
            d.line([i, 0, i + 16, 15], fill=dark)
        for i in range(1, 16, 6):
            d.line([0, i, 15, i], fill=shade(base, 1.15))
    elif shape == "coil":
        # 陶瓷管 + 一根螺旋丝：五个折点，读起来就是电炉丝
        d.rectangle([3, 1, 12, 14], outline=shade(base, 0.45))
        d.rectangle([4, 2, 11, 13], outline=dark)
        pts = [(5, 3), (10, 5), (5, 7), (10, 9), (5, 11), (10, 13)]
        d.line(pts, fill=hot, width=1)
        d.line(pts, fill=hi, width=1)
    elif shape == "block":
        # 石墨块：六边形晶格 + 中间一道烧红的槽
        d.rectangle([1, 1, 14, 14], outline=shade(base, 0.4))
        for cy in (4, 9):
            for cx in (4, 9, 13):
                d.ellipse([cx - 2, cy - 2, cx + 2, cy + 2], outline=dark)
                d.point((cx - 1, cy - 1), fill=shade(base, 1.2))
        d.line([1, 12, 14, 12], fill=hot)
        d.line([1, 13, 14, 13], fill=shade(hot, 0.7))
    elif shape == "reflector":
        # 反射屏：三层同心环，越往里越亮
        for r, f in ((7, 0.5), (5, 0.75), (3, 1.0)):
            d.ellipse([7 - r, 7 - r, 8 + r, 8 + r], outline=shade(base, f + 0.2))
        d.rectangle([6, 6, 9, 9], fill=hot)
        d.point((7, 6), fill=hi)
    elif shape == "mesh":
        # 钨丝网：密网格 + 正中的白炽点
        for x in range(1, 15, 3):
            d.line([x, 1, x, 14], fill=dark)
        for y in range(1, 15, 3):
            d.line([1, y, 14, y], fill=dark)
        d.ellipse([5, 5, 10, 10], fill=hot)
        d.ellipse([6, 6, 9, 9], fill=hi)
        d.point((7, 7), fill=(255, 255, 255, 255))
    elif shape == "arc":
        # 等离子炬：两根电极之间一道弧，周围一圈电离光
        d.rectangle([2, 1, 4, 6], fill=shade(base, 0.6))
        d.rectangle([11, 9, 13, 14], fill=shade(base, 0.6))
        d.line([4, 6, 8, 8, 11, 9], fill=hot, width=1)
        d.line([4, 5, 8, 7, 11, 8], fill=hi, width=1)
        d.ellipse([6, 6, 9, 9], fill=hi)
        for gx, gy in ((5, 3), (12, 4), (8, 12), (3, 10)):
            d.point((gx, gy), fill=shade(hot, 1.2))


def build(source_id):
    shape, base, hot, _ = SOURCES[source_id]
    rng = random.Random(source_id)
    img = base_plate(base, rng)
    draw_glyph(img, shape, base, hot)
    return img


def main():
    os.makedirs(OUT, exist_ok=True)
    for source_id in SOURCES:
        build(source_id).save(os.path.join(OUT, source_id + ".png"))
    print("生成 %d 张热源贴图 → %s" % (len(SOURCES), OUT))

    scale = 4
    sheet = Image.new("RGBA", (len(SOURCES) * SIZE * scale, SIZE * scale), (30, 30, 34, 255))
    for col, source_id in enumerate(SOURCES):
        tile = build(source_id).resize((SIZE * scale, SIZE * scale), Image.NEAREST)
        sheet.paste(tile, (col * SIZE * scale, 0))
    sheet_path = os.path.join(ROOT, "..", "item_icon_exporter_output", "heat_sources_sheet.png")
    os.makedirs(os.path.dirname(os.path.abspath(sheet_path)), exist_ok=True)
    sheet.save(sheet_path)
    print("联系表 → %s" % os.path.abspath(sheet_path))


if __name__ == "__main__":
    main()
