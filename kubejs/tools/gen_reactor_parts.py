"""反应器内件（专用元件方块）的 16×16 贴图。

每种元件 = 一块本档金属底板 + 一个"形状"符号：
    催化剂    颗粒
    耐压容器  厚壁环
    炉管      竖管束
    塔板      横向筛板
    催化剂床  细密床层
    树脂      圆珠（带高光点）
    搅拌器    叶轮十字
    衬里      砌砖
底板按材料上色，符号用同色系更暗/更亮的一档画，保证同一族在背包里一眼能认出
"这是催化剂、那是塔板"，同时还能看出是哪种金属。

用法：python kubejs/tools/gen_reactor_parts.py
输出：kubejs/assets/kubejs/textures/block/reactor_part/<id>.png
"""
import math
import os
import random

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "kubejs", "textures", "block", "reactor_part")

SIZE = 16

# 材料底色（跟着 IU 合金块的颜色走：钢灰 / 不锈钢蓝灰 / 因科镍暖灰 / 钛银 / 钒紫灰 /
# 钴铬紫 / 金银 / 钼钢蓝 / 黄铜 / 回火玻璃 / 搪玻璃）
MATERIALS = {
    "steel": (108, 112, 118),
    "stainless": (148, 158, 168),
    "inconel": (156, 143, 124),
    "titanium": (138, 146, 158),
    "vanadium": (124, 112, 142),
    "cobalt": (126, 112, 152),
    "electrum": (212, 188, 110),
    "molybdenum": (96, 104, 124),
    "brass": (188, 150, 84),
    "tempered_glass": (176, 206, 214),
    "glass": (196, 222, 230),
}

# 内件：id → (形状, 材料)
PARTS = {
    # 催化剂
    "catalyst_nickel_alumina": ("pellet", "inconel"),
    "catalyst_iron_chromia": ("pellet", "steel"),
    "catalyst_copper_zinc": ("pellet", "stainless"),
    "catalyst_vanadia": ("pellet", "vanadium"),
    "catalyst_iron_promoted": ("pellet", "cobalt"),
    "catalyst_platinum_rhodium": ("pellet", "electrum"),
    # 耐压容器
    "pressure_vessel_forged_steel": ("barrel", "steel"),
    "pressure_vessel_multilayer": ("barrel", "stainless"),
    "pressure_vessel_wire_wound": ("barrel", "titanium"),
    # 裂解炉管
    "furnace_tube_steel": ("tube", "steel"),
    "furnace_tube_molybdenum": ("tube", "molybdenum"),
    "furnace_tube_inconel": ("tube", "inconel"),
    "furnace_tube_titanium": ("tube", "titanium"),
    # 蒸馏塔板
    "tray_steel": ("tray", "steel"),
    "tray_stainless": ("tray", "stainless"),
    "tray_inconel": ("tray", "inconel"),
    "tray_titanium": ("tray", "titanium"),
    # 催化剂床
    "catalyst_bed_silica_alumina": ("bed", "steel"),
    "catalyst_bed_molecular_sieve": ("bed", "stainless"),
    "catalyst_bed_pt_re": ("bed", "cobalt"),
    # 离子交换树脂
    "resin_gel": ("bead", "tempered_glass"),
    "resin_macroporous": ("bead", "stainless"),
    # 搅拌器
    "agitator_paddle": ("impeller", "steel"),
    "agitator_turbine": ("impeller", "stainless"),
    "agitator_ribbon": ("impeller", "inconel"),
    # 衬里
    "lining_glass": ("tile", "glass"),
    "lining_stainless": ("tile", "stainless"),
    "lining_titanium": ("tile", "titanium"),
    # 装配工位（装配线的升级元件）
    "assembly_cell_manual": ("gear", "steel"),
    "assembly_cell_semi_auto": ("gear", "stainless"),
    "assembly_cell_auto": ("gear", "inconel"),
}


def shade(color, factor):
    return tuple(max(0, min(255, int(round(c * factor)))) for c in color)


def base_plate(color, rng):
    img = Image.new("RGBA", (SIZE, SIZE))
    px = img.load()
    for y in range(SIZE):
        # 上下两端压暗，中间受光：掠光余弦，和机壳那套一致
        lit = 1.06 - 0.22 * math.cos((y + 0.5) / SIZE * 2 * math.pi)
        for x in range(SIZE):
            grain = 1.0 + (rng.random() - 0.5) * 0.05
            stock = 1.0 + 0.04 * math.sin(x * 1.7 + y * 0.3)
            r, g, b = shade(color, lit * grain * stock)
            px[x, y] = (r, g, b, 255)
    return img


def draw_glyph(img, shape, color):
    d = ImageDraw.Draw(img)
    dark = shade(color, 0.55)
    light = shade(color, 1.35)

    if shape == "pellet":
        for gy in (3, 8, 13):
            for gx in (3, 8, 13):
                d.ellipse([gx - 2, gy - 2, gx + 2, gy + 2], fill=dark)
                d.point((gx - 1, gy - 1), fill=light)
                d.ellipse([gx - 2, gy - 2, gx + 2, gy + 2], outline=shade(color, 0.35))
    elif shape == "barrel":
        d.rectangle([1, 1, 14, 14], outline=shade(color, 0.35))
        d.rectangle([3, 3, 12, 12], outline=dark)
        d.rectangle([5, 5, 10, 10], outline=dark)
        d.line([1, 4, 14, 4], fill=light)
        d.line([1, 11, 14, 11], fill=shade(color, 0.45))
    elif shape == "tube":
        for tx in (2, 6, 10, 14):
            d.rectangle([tx - 1, 1, tx, 14], fill=dark)
            d.line([tx - 1, 1, tx - 1, 14], fill=shade(color, 0.45))
            d.line([tx, 1, tx, 14], fill=light)
    elif shape == "tray":
        for ty in (3, 6, 9, 12):
            d.rectangle([1, ty, 14, ty + 1], fill=dark)
            d.line([1, ty, 14, ty], fill=light)
            for hx in (3, 8, 13):
                d.point((hx, ty + 1), fill=shade(color, 0.3))
    elif shape == "bed":
        rng = random.Random(7)
        for _ in range(90):
            x = rng.randrange(1, 15)
            y = rng.randrange(1, 15)
            d.point((x, y), fill=dark if rng.random() < 0.75 else light)
    elif shape == "bead":
        for by in (3, 8, 13):
            for bx in (3, 8, 13):
                d.ellipse([bx - 2, by - 2, bx + 2, by + 2], fill=shade(color, 0.8))
                d.ellipse([bx - 2, by - 2, bx + 2, by + 2], outline=dark)
                d.rectangle([bx - 1, by - 2, bx, by - 1], fill=(255, 255, 255, 150))
    elif shape == "impeller":
        d.line([2, 2, 13, 13], fill=dark, width=2)
        d.line([13, 2, 2, 13], fill=dark, width=2)
        d.line([2, 2, 13, 13], fill=light, width=1)
        d.ellipse([6, 6, 9, 9], fill=shade(color, 1.15), outline=shade(color, 0.4))
    elif shape == "gear":
        # 一个有齿的轮：外圈 8 个齿块 + 内圈轴心，读起来就是"工位 / 机械臂"
        d.ellipse([3, 3, 12, 12], outline=dark, width=2)
        d.ellipse([6, 6, 9, 9], fill=shade(color, 1.2), outline=shade(color, 0.4))
        for gx, gy in ((7, 1), (1, 7), (13, 7), (7, 13)):
            d.rectangle([gx - 1, gy - 1, gx, gy], fill=light)
        d.line([3, 3, 12, 12], fill=light)
    elif shape == "tile":
        d.rectangle([0, 0, 15, 15], outline=shade(color, 0.4))
        d.line([0, 5, 15, 5], fill=dark)
        d.line([0, 10, 15, 10], fill=dark)
        d.line([5, 0, 5, 5], fill=dark)
        d.line([10, 5, 10, 10], fill=dark)
        d.line([5, 10, 5, 15], fill=dark)
        d.line([0, 4, 15, 4], fill=light)
        d.line([0, 9, 15, 9], fill=light)


def build(part_id, shape, material):
    color = MATERIALS[material] if isinstance(material, str) else material
    rng = random.Random(part_id)
    img = base_plate(color, rng)
    draw_glyph(img, shape, color)
    return img


def main():
    os.makedirs(OUT, exist_ok=True)
    for part_id, (shape, material) in PARTS.items():
        build(part_id, shape, material).save(os.path.join(OUT, part_id + ".png"))
    print("生成 %d 张元件贴图 → %s" % (len(PARTS), OUT))

    # 校对用的联系表：一行一个族，方便一眼看过去是不是分得开
    families = [
        ["catalyst_nickel_alumina", "catalyst_iron_chromia", "catalyst_copper_zinc",
         "catalyst_vanadia", "catalyst_iron_promoted", "catalyst_platinum_rhodium"],
        ["pressure_vessel_forged_steel", "pressure_vessel_multilayer", "pressure_vessel_wire_wound"],
        ["furnace_tube_steel", "furnace_tube_molybdenum", "furnace_tube_inconel", "furnace_tube_titanium"],
        ["tray_steel", "tray_stainless", "tray_inconel", "tray_titanium"],
        ["catalyst_bed_silica_alumina", "catalyst_bed_molecular_sieve", "catalyst_bed_pt_re"],
        ["resin_gel", "resin_macroporous"],
        ["agitator_paddle", "agitator_turbine", "agitator_ribbon"],
        ["lining_glass", "lining_stainless", "lining_titanium"],
        ["assembly_cell_manual", "assembly_cell_semi_auto", "assembly_cell_auto"],
    ]
    cols = max(len(r) for r in families)
    scale = 4
    sheet = Image.new("RGBA", (cols * SIZE * scale, len(families) * SIZE * scale), (30, 30, 34, 255))
    for row, ids in enumerate(families):
        for col, pid in enumerate(ids):
            tile = build(pid, *PARTS[pid])
            tile = tile.resize((SIZE * scale, SIZE * scale), Image.NEAREST)
            sheet.paste(tile, (col * SIZE * scale, row * SIZE * scale))
    sheet_path = os.path.join(ROOT, "..", "item_icon_exporter_output", "reactor_parts_sheet.png")
    os.makedirs(os.path.dirname(os.path.abspath(sheet_path)), exist_ok=True)
    sheet.save(sheet_path)
    print("联系表 → %s" % os.path.abspath(sheet_path))


if __name__ == "__main__":
    main()
