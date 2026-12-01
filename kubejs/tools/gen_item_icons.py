#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""16x16 物品图标生成器。

形状、色阶、光照都在 tools/itemart.py 里，这里只登记"哪个物品长什么样、什么颜色"。

    python kubejs/tools/gen_item_icons.py                # 出图 + 预览表到 tools/build/
    python kubejs/tools/gen_item_icons.py --install      # 顺便写进 kubejs/assets/.../item/
    python kubejs/tools/gen_item_icons.py --only oxide   # 只出 id 里带 oxide 的

形状按物料的物理形态分：
    ingot   电解出来的金属锭            plate   板 / 片
    rod     棒 / 管                     gear    齿轮
    dust    金属粉、还原粉（暗、颗粒粗） powder  盐 / 氧化物 / 氟化物（浅、粉面细）
    crystal 晶体（冰晶石、独居石）      sponge  海绵金属（铂、钯）
    chunks  残渣 / 阳极泥 / 精矿（结块）

改颜色只改下面 CATALOG 里的三元组；改形状去 itemart.py。
"""
import argparse
import os
import shutil

from PIL import Image, ImageDraw, ImageFont

import itemart

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
GAME = os.path.join(ROOT, "kubejs", "assets", "kubejs", "textures", "item")
OUT = os.path.join(ROOT, "kubejs", "tools", "build", "item_icons")


def dust(seed=0):
    return itemart.pile(seed, half_width=6.8, peak=5.0, base_y=13, grain=0.8)


def powder(seed=0):
    return itemart.pile(seed, half_width=7.0, peak=4.2, base_y=13, grain=0.45)


SHAPES = {
    "ingot": lambda s: itemart.iso_box(13.4, 5.6, 3.2),
    "plate": lambda s: itemart.plate(11.0, 9.0, 1.6),
    "rod": lambda s: itemart.rod(),
    "gear": lambda s: itemart.gear(),
    "dust": dust,
    "powder": powder,
    "crystal": lambda s: itemart.crystal(),
    "sponge": lambda s: itemart.sponge(s),
    "chunks": lambda s: itemart.chunks(s),
    "pellet": lambda s: itemart.pellet(s),
    "clad_rod": lambda s: itemart.clad_rod(s),
    "wafer": lambda s: itemart.wafer(s),
    "ring": lambda s: itemart.ring(s),
    "bearing": lambda s: itemart.bearing(s),
    "flange": lambda s: itemart.flange(s),
    "tube": lambda s: itemart.tube(s),
    "blade": lambda s: itemart.blade(s),
    "bar": lambda s: itemart.bar(s),
    "gauge": lambda s: itemart.gauge(s),
    "shaft": lambda s: itemart.stepped_shaft(s),
    "housing": lambda s: itemart.cavity_box(s),
    "paper": lambda s: itemart.paper(s),
    "vial": lambda s: itemart.vial(s),
    "beads": lambda s: itemart.beads(s),
}

# id -> (形状, 基色)
CATALOG = {
    # ---- 电解 / 氯碱 / 铝线 ----
    "anode_slime": ("chunks", (86, 80, 72)),
    "selenium_dust": ("dust", (128, 62, 44)),
    "electrolytic_copper": ("ingot", (198, 112, 60)),
    "electrolytic_nickel": ("ingot", (196, 190, 172)),
    "aluminium_oxide": ("powder", (226, 224, 216)),
    "aluminium_hydroxide": ("powder", (232, 230, 222)),
    "aluminium_fluoride": ("powder", (208, 210, 206)),
    "cryolite": ("crystal", (176, 206, 220)),
    "sodium_fluoride": ("powder", (222, 222, 226)),
    "sodium_chloride": ("powder", (238, 238, 240)),
    "magnesium_chloride": ("powder", (216, 216, 210)),
    "zirconium_chloride": ("powder", (206, 210, 214)),
    # ---- 稀土 ----
    "rare_earth_concentrate": ("chunks", (150, 128, 96)),
    "rare_earth_hydroxide": ("powder", (206, 192, 166)),
    "mixed_rare_earth_oxide": ("powder", (198, 182, 152)),
    "cerium_oxide": ("powder", (214, 202, 170)),
    "cerium_rich_residue": ("chunks", (168, 152, 118)),
    "lanthanum_oxide": ("powder", (206, 198, 176)),
    "prnd_oxide": ("powder", (186, 168, 138)),
    "prnd_fluoride": ("powder", (196, 200, 202)),
    "yttrium_oxide": ("powder", (226, 222, 206)),
    "yttrium_fluoride": ("powder", (210, 214, 214)),
    "gadolinium_oxide": ("powder", (204, 196, 178)),
    "gadolinium_fluoride": ("powder", (200, 204, 206)),
    # ---- 铂族 ----
    "pgm_concentrate": ("chunks", (110, 100, 92)),
    "platinum_sponge": ("sponge", (206, 202, 194)),
    "palladium_sponge": ("sponge", (190, 186, 178)),
    "iridium_residue": ("chunks", (94, 90, 88)),
    "iridosmine_residue": ("chunks", (78, 74, 70)),
    "iron_thorium_residue": ("chunks", (112, 88, 66)),
    "ammonium_chloroiridate": ("powder", (140, 106, 176)),
    "ammonium_chloroosmate": ("powder", (152, 120, 92)),
    "ammonium_chloropalladate": ("powder", (168, 120, 128)),
    "ammonium_chloroplatinate": ("powder", (188, 160, 86)),
    # ---- 钼 ----
    "moly_powder": ("dust", (108, 114, 122)),
    "moly_oxide": ("powder", (176, 186, 194)),
    # ---- 已有的棒 / 齿轮 / 晶体，重画用 ----
    "iron_rod": ("rod", (214, 214, 218)),
    "copper_rod": ("rod", (198, 112, 60)),
    "gold_rod": ("rod", (240, 208, 96)),
    "steel_rod": ("rod", (154, 160, 168)),
    "tin_rod": ("rod", (200, 208, 216)),
    "lead_rod": ("rod", (106, 110, 128)),
    "bronze_rod": ("rod", (196, 138, 74)),
    "brass_gear": ("gear", (176, 142, 78)),
    "bronze_gear": ("gear", (196, 138, 74)),
    "monazite": ("crystal", (198, 168, 116)),
    # ---- 核燃料：芯块与燃料棒（包壳是锆，燃料色压在棒身上） ----
    "pellet_ox": ("pellet", (88, 90, 86)),
    "pellet_ni": ("pellet", (118, 114, 102)),
    "pellet_za": ("pellet", (154, 156, 160)),
    "pellet_th": ("pellet", (206, 204, 196)),
    "pellet_u233": ("pellet", (96, 108, 88)),
    "pellet_heu": ("pellet", (110, 112, 114)),
    "pellet_pu": ("pellet", (122, 114, 126)),
    "pellet_mox": ("pellet", (100, 112, 94)),
    "fuel_rod_ox": ("clad_rod", (152, 154, 152)),
    "fuel_rod_ni": ("clad_rod", (158, 154, 144)),
    "fuel_rod_za": ("clad_rod", (170, 174, 180)),
    "fuel_rod_th": ("clad_rod", (192, 192, 188)),
    "fuel_rod_u233": ("clad_rod", (152, 162, 148)),
    "fuel_rod_heu": ("clad_rod", (160, 162, 166)),
    "fuel_rod_pu": ("clad_rod", (170, 162, 174)),
    "fuel_rod_mox": ("clad_rod", (154, 162, 150)),
    "cladding_tube": ("tube", (166, 172, 182)),
    # ---- 精密加工：零件族 ----
    "shaft_blank": ("shaft", (108, 112, 118)),
    "shaft": ("shaft", (154, 160, 168)),
    "shaft_hardened": ("shaft", (94, 98, 106)),
    "flange_blank": ("flange", (110, 114, 122)),
    "flange": ("flange", (156, 162, 170)),
    "control_rod_blank": ("rod", (128, 122, 140)),
    "control_rod": ("rod", (170, 166, 188)),
    "housing_blank": ("housing", (110, 114, 120)),
    "housing": ("housing", (148, 154, 162)),
    "blade_blank": ("blade", (128, 134, 146)),
    "blade_hardened": ("blade", (96, 100, 108)),
    "turbine_blade": ("blade", (178, 182, 192)),
    "bearing_race_blank": ("ring", (118, 122, 130)),
    "bearing_race_hardened": ("ring", (92, 96, 104)),
    "bearing_set": ("bearing", (168, 172, 180)),
    "guide_rail": ("bar", (120, 124, 132)),
    "rail_hardened": ("bar", (94, 98, 106)),
    "gauge": ("gauge", (178, 182, 190)),
    "gauge_hardened": ("gauge", (122, 126, 134)),
    "machined_precision_part": ("gear", (152, 158, 168)),
    # ---- 油线：催化剂颗粒与焦 ----
    "catalyst_silica_alumina": ("beads", (196, 190, 174)),
    "catalyst_molecular_sieve": ("beads", (176, 192, 200)),
    "catalyst_nimo": ("beads", (112, 118, 132)),
    "catalyst_pt_re": ("beads", (196, 186, 150)),
    "coking_coal": ("chunks", (58, 56, 54)),
    "petroleum_coke": ("chunks", (68, 66, 62)),
    "paraffin": ("ingot", (232, 228, 212)),
    "photoresist": ("vial", (176, 116, 58)),
    "initiator_peroxide": ("powder", (228, 230, 234)),
    "low_quality_modularium": ("ingot", (146, 118, 186)),
    "harmony_sounds": ("crystal", (152, 188, 214)),
    "proof_ancients": ("paper", (206, 184, 128)),
    # ---- 研究笔记：纸 + 不同时代的封色 ----
    "research_notes_electric": ("paper", (150, 186, 214)),
    "research_notes_nuclear": ("paper", (176, 196, 132)),
    "research_notes_nuclear_thermal": ("paper", (198, 150, 96)),
    "research_notes_nuclear_reprocess": ("paper", (150, 196, 180)),
    "research_notes_nuclear_beam": ("paper", (170, 160, 210)),
}

# ---- 曝光晶圆：6 代掩模 × 4 级晶圆 ----
# 掩模越细，片子越偏冷（g 线暖白 → ArF 蓝紫）；晶圆等级只是明度上的一档。
_MASK_TONE = {
    1: (206, 196, 150),
    2: (196, 186, 166),
    3: (176, 182, 190),
    4: (166, 176, 200),
    5: (156, 166, 206),
    6: (150, 156, 210),
}
_WAFER_GAIN = {1: 0.78, 2: 0.88, 3: 1.00, 4: 1.08}
for _m, _tone in _MASK_TONE.items():
    for _w, _gain in _WAFER_GAIN.items():
        CATALOG["exposed_m%d_w%d" % (_m, _w)] = (
            "wafer",
            tuple(min(255, round(c * _gain)) for c in _tone),
        )


def build(outdir, only=None):
    os.makedirs(outdir, exist_ok=True)
    made = {}
    for item_id, (shape, color) in CATALOG.items():
        if only and only not in item_id:
            continue
        mask, bias = SHAPES[shape](item_id)
        img = Image.fromarray(itemart.render(mask, bias, color, seed=item_id), "RGBA")
        img.save(os.path.join(outdir, item_id + ".png"))
        made[item_id] = img
    return made


def _tile(img, size, bg=(58, 58, 64, 255)):
    """放大到 size，底下垫棋盘格，透明区才看得清。"""
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(out)
    step = max(2, size // 8)
    for by in range(0, size, step):
        for bx in range(0, size, step):
            if (bx // step + by // step) % 2:
                d.rectangle([bx, by, bx + step - 1, by + step - 1], fill=bg)
    out.alpha_composite(img.resize((size, size), Image.NEAREST))
    return out


def sheet(made, path, scale=8, cols=10):
    """一张总览：8 倍放大 + 底下 1 倍实拍，用来判断"在背包里好不好认"。"""
    font = ImageFont.load_default()
    cell_w = 16 * scale + 10
    cell_h = 16 * scale + 16
    rows = (len(made) + cols - 1) // cols
    W = cols * cell_w + 10
    H = rows * cell_h + 10 + 16 * 2 + 26
    img = Image.new("RGBA", (W, H), (36, 36, 40, 255))
    d = ImageDraw.Draw(img)

    for i, item_id in enumerate(sorted(made)):
        cx = 5 + (i % cols) * cell_w
        cy = 5 + (i // cols) * cell_h
        img.alpha_composite(_tile(made[item_id], 16 * scale), (cx, cy))
        d.text((cx + 2, cy + 16 * scale + 3), item_id[:22], font=font,
               fill=(210, 210, 214, 255))

    y1 = rows * cell_h + 12
    d.text((6, y1 - 12), "1x, on item slot grey", font=font, fill=(170, 170, 176, 255))
    d.rectangle([5, y1, W - 6, y1 + 18], fill=(139, 139, 139, 255))
    x = 8
    for item_id in sorted(made):
        img.alpha_composite(made[item_id], (x, y1 + 1))
        x += 20
    img.convert("RGB").save(path)
    return path


def compare_sheet(made, path, scale=6):
    """左：目录里现在那张；右：这次生成的。只比 id 两边都有的。"""
    font = ImageFont.load_default()
    ids = [i for i in sorted(made) if os.path.isfile(os.path.join(GAME, i + ".png"))]
    if not ids:
        return None
    cell_w = 16 * scale + 12
    row_h = 16 * scale + 6
    W = cell_w * 3 + 70
    H = row_h * len(ids) + 26
    img = Image.new("RGBA", (W, H), (36, 36, 40, 255))
    d = ImageDraw.Draw(img)
    d.text((8, 8), "current", font=font, fill=(170, 170, 176, 255))
    d.text((cell_w + 24, 8), "generated", font=font, fill=(170, 170, 176, 255))
    for r, item_id in enumerate(ids):
        y = 22 + r * row_h
        cur = Image.open(os.path.join(GAME, item_id + ".png")).convert("RGBA")
        if cur.size != (16, 16):
            cur = cur.resize((16, 16), Image.NEAREST)
        img.alpha_composite(_tile(cur, 16 * scale), (70, y))
        img.alpha_composite(_tile(made[item_id], 16 * scale), (70 + cell_w, y))
        d.text((8, y + 16 * scale // 2 - 4), item_id[:16], font=font,
               fill=(210, 210, 214, 255))
    img.convert("RGB").save(path)
    return path


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=OUT)
    ap.add_argument("--only", default=None)
    ap.add_argument("--install", action="store_true",
                    help="写进 kubejs/assets/kubejs/textures/item/")
    args = ap.parse_args()

    made = build(args.out, args.only)
    sheet(made, os.path.join(os.path.dirname(args.out), "item_icons_sheet.png"))
    compare_sheet(made, os.path.join(os.path.dirname(args.out),
                                    "item_icons_compare.png"))
    print("icons:", len(made), "->", args.out)

    if args.install:
        for item_id in made:
            shutil.copyfile(os.path.join(args.out, item_id + ".png"),
                            os.path.join(GAME, item_id + ".png"))
        print("installed ->", GAME)


if __name__ == "__main__":
    main()
