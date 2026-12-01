#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""以现成物品贴图为模板改色（保持原画风，只换金属/物料颜色）。

这是 modpack 里最省事的路线：形状借 IU / 原版的现成贴图，颜色按物料重算。
和 `gen_metal_rods.py` 那种"亮度一一对应"的换色比，这里多做三件事：

  1. **按亮度重排到一条新色阶**，而不是把模板的 7 档硬塞进锭贴图的 7 档——
     模板有几个色阶，输出就有几个，档数不够时自动合并；
  2. **色相跟着明暗走**：暗部偏冷、亮部偏暖，饱和度高一点点，颜色才"活"；
  3. **对比拉伸**（默认 1.18），像 IU 那种偏灰的银灰模板，拉完才有金属感。

    python kubejs/tools/recolor_item.py             # 出到 tools/build/recolored/
    python kubejs/tools/recolor_item.py --install   # 写进 assets/kubejs/textures/item/
    python kubejs/tools/recolor_item.py --only gear # 只出 id 含 gear 的

模板取自：IU 的 silver_* 一套（dust / gear / plate / ingot / stick / crushed），
原版的 sugar / amethyst_shard / netherite_scrap（粉、晶体、海绵）。
"""
import argparse
import colorsys
import glob
import io
import os
import zipfile

import numpy as np
from PIL import Image

import icon_sheet
from gen_item_icons import CATALOG

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
GAME = os.path.join(ROOT, "kubejs", "assets", "kubejs", "textures", "item")
OUT = os.path.join(ROOT, "kubejs", "tools", "build", "recolored")

SHAPE_TEMPLATE = {
    "ingot": "iu:silver_ingot",
    "plate": "iu:silver_plate",
    "rod": "iu:silver_stick",
    "gear": "iu:silver_gear",
    "dust": "iu:silver_dust",
    "powder": "mc:sugar",
    "crystal": "mc:amethyst_shard",
    "sponge": "mc:netherite_scrap",
    "chunks": "iu:silver_crushed",
}

_LEGACY_JAR = None
_IU_JAR = None


def _client_jar():
    global _LEGACY_JAR
    if _LEGACY_JAR:
        return _LEGACY_JAR
    for path in sorted(glob.glob(os.path.join(ROOT, "*.jar")),
                       key=os.path.getsize, reverse=True):
        if os.path.basename(path).startswith("libraries"):
            continue
        with zipfile.ZipFile(path) as jar:
            if "assets/minecraft/textures/item/iron_ingot.png" in jar.namelist():
                _LEGACY_JAR = path
                return path
    raise SystemExit("找不到原版客户端 jar（版本目录下带 assets/minecraft 的那个）")


def _iu_jar():
    global _IU_JAR
    if _IU_JAR:
        return _IU_JAR
    hits = glob.glob(os.path.join(ROOT, "mods", "*IndustrialUpgrade*.jar"))
    if not hits:
        raise SystemExit("找不到 IU jar：mods/*IndustrialUpgrade*.jar")
    _IU_JAR = hits[0]
    return _IU_JAR


def load_template(ref):
    """ref = 'iu:silver_gear' / 'mc:sugar' / 直接一个 png 路径。"""
    if ref.startswith("iu:"):
        jar, name = _iu_jar(), "assets/industrialupgrade/textures/item/%s.png" % ref[3:]
    elif ref.startswith("mc:"):
        jar, name = _client_jar(), "assets/minecraft/textures/item/%s.png" % ref[3:]
    else:
        return Image.open(ref).convert("RGBA")
    with zipfile.ZipFile(jar) as z:
        return Image.open(io.BytesIO(z.read(name))).convert("RGBA")


# ---------------------------------------------------------------- 改色

def vivid_ramp(base, sat=1.06, dark=(0.40, 0.66), light=(0.45, 0.62), bright=1.0,
               shadow_hue=-0.020, light_hue=0.018):
    """目标物料的 5 个色阶：暗部偏冷、亮部偏暖，饱和度整体抬高一点。"""
    r, g, b = [c / 255.0 for c in base]
    h, l, s = colorsys.rgb_to_hls(r, g, b)
    if l > 0.62:
        l = 0.62 + (l - 0.62) * 0.45
    l = min(0.86, max(l, 0.14) * bright)
    spec = (
        (l * dark[0], min(1.0, s * sat * 1.05), shadow_hue * 1.7),
        (l * dark[1], min(1.0, s * sat * 1.02), shadow_hue),
        (l, min(1.0, s * sat), 0.0),
        (l + (0.84 - l) * light[0], min(1.0, s * sat * 0.96), light_hue),
        (l + (0.96 - l) * light[1], min(1.0, s * 0.62 + 0.08), light_hue * 1.8),
    )
    out = []
    for ll, ss, hh in spec:
        rr, gg, bb = colorsys.hls_to_rgb((h + hh) % 1.0,
                                         min(1.0, max(0.0, ll)),
                                         min(1.0, max(0.0, ss)))
        out.append((rr * 255, gg * 255, bb * 255))
    return np.array(out, dtype=float)


def recolor(img, base, contrast=1.06, sat=1.06, levels=None, dark=(0.40, 0.66),
            light=(0.45, 0.62), bright=1.50):
    """把模板的明暗结构搬到 base 这条色阶上。"""
    arr = np.asarray(img, dtype=float)
    alpha = arr[..., 3]
    mask = alpha > 127
    if not mask.any():
        return img

    lum = arr[..., :3] @ np.array([0.299, 0.587, 0.114])
    lo, hi = np.percentile(lum[mask], 4), np.percentile(lum[mask], 96)
    if hi - lo < 1.0:
        hi = lo + 1.0
    t = np.clip((lum - lo) / (hi - lo), 0.0, 1.0)
    t = np.clip(0.5 + (t - 0.5) * contrast, 0.0, 1.0)

    # 档数跟模板的色数对齐：够细的地方细，糊的地方也不硬凑
    if levels is None:
        n = len(np.unique(lum[mask]))
        levels = int(min(max(n, 5), 8))
    t = np.rint(t * (levels - 1)) / (levels - 1)

    ramp = vivid_ramp(base, sat, dark=dark, light=light, bright=bright)
    stops = np.array([0.0, 0.28, 0.55, 0.80, 1.0])
    col = np.stack([np.interp(t, stops, ramp[:, c]) for c in range(3)], axis=-1)

    out = np.zeros_like(arr)
    out[..., :3] = np.clip(col, 0, 255)
    out[..., 3] = np.where(mask, 255, 0)
    return Image.fromarray(out.astype(np.uint8), "RGBA")


def add_sheen(img, base, spec=0.85, glint=0.70, edge_dark=0.62, sat=1.15,
              outline=0.0):
    """金属质感：受光侧的轮廓出高光、背光侧的轮廓压暗，中间再点一两粒反光。

    16x16 里"金属感"靠三件事：窄而亮的高光、比中间调更深的接触阴影、几颗
    近白的反光点。参数给足，同一张模板可以拉到"哑光"也可以拉到"抛光"：

        spec      受光侧轮廓往高光色混多少（0~1）
        glint     表面最亮几颗往高光色混多少
        edge_dark 背光侧轮廓乘多少（越小越深）
        sat       中途整体饱和度倍率
        outline   整圈轮廓往深色混多少（0 不描边）
    """
    arr = np.asarray(img, dtype=float)
    mask = arr[..., 3] > 127
    if not mask.any():
        return img

    lum = arr[..., :3] @ np.array([0.299, 0.587, 0.114])
    silhouette = mask & ~_erode(mask)
    up = _edge(mask, -1)
    left = _edge(mask, -2)
    down = _edge(mask, 1)
    right = _edge(mask, 0)

    r, g, b = [c / 255.0 for c in base]
    h, l, g_sat = colorsys.rgb_to_hls(r, g, b)
    hr, hg, hb = colorsys.hls_to_rgb((h + 0.03) % 1.0,
                                     min(1.0, l + (1.0 - l) * 0.94),
                                     max(0.04, g_sat * 0.25))
    spec_rgb = np.array([hr, hg, hb]) * 255.0

    dr, dg, db = colorsys.hls_to_rgb((h - 0.02) % 1.0, 0.09, max(0.25, g_sat))
    dark_rgb = np.array([dr, dg, db]) * 255.0

    if outline > 0:
        arr[..., :3][silhouette] += (dark_rgb - arr[..., :3][silhouette]) * outline

    if sat != 1.0:
        cols = arr[..., :3][mask]
        hh, ll, ss = np.array([colorsys.rgb_to_hls(*(c / 255.0)) for c in cols]).T
        arr[..., :3][mask] = np.array(
            [colorsys.hls_to_rgb(a, b2, min(1.0, c2 * sat)) for a, b2, c2
             in zip(hh, ll, ss)]) * 255.0

    # 只挑受光侧轮廓里最亮的那部分，才不会糊成一层白雾
    lum = arr[..., :3] @ np.array([0.299, 0.587, 0.114])
    lit = silhouette & (up | left) & (lum >= np.percentile(lum[mask], 60))
    arr[..., :3][lit] += (spec_rgb - arr[..., :3][lit]) * spec

    # 背光侧轮廓压暗，保留原有的层次（不是压成一个平色）
    dark = silhouette & (down | right)
    arr[..., :3][dark] *= edge_dark

    # 表面最亮的 1~3 个像素再往白里推一点，当作反光点
    top = np.percentile(lum[mask], 94)
    spark = mask & (lum >= top) & (lum >= 150)
    arr[..., :3][spark] += (spec_rgb - arr[..., :3][spark]) * glint

    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGBA")


def _erode(mask):
    out = mask.copy()
    out[1:, :] &= mask[:-1, :]
    out[:-1, :] &= mask[1:, :]
    out[:, 1:] &= mask[:, :-1]
    out[:, :-1] &= mask[:, 1:]
    return out


def _edge(mask, which):
    """which: -1 上边 / 1 下边 / -2 左边 / 0 右边，返回"没有邻居的那一圈"。"""
    if which == -1:
        return mask & ~np.roll(mask, -1, axis=0)
    if which == 1:
        return mask & ~np.roll(mask, 1, axis=0)
    if which == -2:
        return mask & ~np.roll(mask, -1, axis=1)
    return mask & ~np.roll(mask, 1, axis=1)


def build(outdir, only=None, missing_only=False):
    os.makedirs(outdir, exist_ok=True)
    made, cache = {}, {}
    for item_id, (shape, color) in CATALOG.items():
        if only and only not in item_id:
            continue
        if missing_only and os.path.isfile(os.path.join(GAME, item_id + ".png")):
            continue
        tpl = SHAPE_TEMPLATE[shape]
        if tpl not in cache:
            cache[tpl] = load_template(tpl)
        icon = add_sheen(recolor(cache[tpl], color), color)
        icon.save(os.path.join(outdir, item_id + ".png"))
        made[item_id] = icon
    return made


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=OUT)
    ap.add_argument("--only", default=None)
    ap.add_argument("--install", action="store_true")
    ap.add_argument("--missing-only", action="store_true",
                    help="跳过目录里已经有贴图的 id，只补缺的")
    ap.add_argument("--sheet", default=os.path.join(ROOT, "kubejs", "tools",
                                                    "build", "recolored_sheet.png"))
    args = ap.parse_args()

    made = build(args.out, args.only, args.missing_only)
    icon_sheet.sheet(made, args.sheet, title="recolored from IU / vanilla shapes")
    icon_sheet.compare_sheet(made, os.path.join(os.path.dirname(args.sheet),
                                                "recolored_compare.png"))
    print("icons:", len(made), "->", args.out)
    print("sheet:", args.sheet)

    if args.install:
        for item_id, icon in made.items():
            icon.save(os.path.join(GAME, item_id + ".png"))
        print("installed ->", GAME)


if __name__ == "__main__":
    main()
