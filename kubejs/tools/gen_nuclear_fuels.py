#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""核燃料表生成器（P1）

口径见 kubejs/docs/NUCLEAR_LINE.md §2：

  * 单锭能量只按代抬：第一代 12 MH、第二代 36 MH、第三代 100 MH；
  * 同代里三种形态（ni 氮化物 / ox 氧化物 / za 锆合金）能量相同，
    功率与换料周期不同 —— 直接沿用 NC 原版给各形态的 heat 与 efficiency；
  * time = 能量 / (heat × efficiency)，即只改“烧多久”，不改“多猛”。

NC 原版给的是「同族同能量、换形态换功率」，本脚本只把能量按代重排，
形态之间的功率关系保持原样（za 最猛、ni 最耐久），所以反应堆设计不需要重学。

输入：mods/nuclearcraftneohaul-*.jar 里的 data/nuclearcraftneohaul/recipe/solid_fission/*.json
输出：kubejs/data/nuclearcraftneohaul/recipe/solid_fission/<同名>.json（完整覆盖）

用法：python kubejs/tools/gen_nuclear_fuels.py
"""

import io
import json
import os
import re
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MODS = os.path.join(ROOT, "mods")
OUT = os.path.join(ROOT, "kubejs", "data", "nuclearcraftneohaul", "recipe", "solid_fission")

GEN_ENERGY = {1: 12.0e6, 2: 36.0e6, 3: 100.0e6}

GEN1 = {"leu_235", "leu_233", "tbu"}
GEN2 = {"heu_235", "heu_233", "lep_239", "lep_241", "hep_239", "hep_241", "mix_239", "mix_241"}
GEN3 = {
    "len_236", "hen_236", "lea_242", "hea_242", "leb_248", "heb_248",
    "lecm_243", "hecm_243", "lecm_245", "hecm_245", "lecm_247", "hecm_247",
    "lecf_249", "hecf_249", "lecf_251", "hecf_251",
}

FORM_NAMES = {"ni": "氮化物", "ox": "氧化物", "za": "锆合金"}


def jar_path():
    for name in sorted(os.listdir(MODS)):
        if name.startswith("nuclearcraftneohaul-") and name.endswith(".jar"):
            return os.path.join(MODS, name)
    raise SystemExit("找不到 nuclearcraftneohaul 的 jar")


def generation(item):
    fam = re.sub(r"_(ni|ox|za)$", "", item)
    if fam in GEN1:
        return 1
    if fam in GEN2:
        return 2
    if fam in GEN3:
        return 3
    raise SystemExit("未归类的燃料：%s" % item)


def write_table(rows):
    """生成一份人和脚本都能查的表（数据库 JSON 里不写注释，避免被配方解析器读进去）。"""
    path = os.path.join(ROOT, "kubejs", "docs", "NUCLEAR_FUELS.md")
    lines = [
        "# 核燃料表（P1 自动生成）",
        "",
        "> 由 `kubejs/tools/gen_nuclear_fuels.py` 生成，**不要手改**。",
        "> 口径见 `NUCLEAR_LINE.md` §2：单锭能量按代钉死，形态只决定功率与换料周期。",
        "",
        "| 代 | 燃料 | 形态 | 单芯 H/t | 效率 | 单锭能量 | 换料周期 |",
        "| ---: | --- | --- | ---: | ---: | ---: | ---: |",
    ]
    for gen, item, heat, eff, ticks, energy in rows:
        lines.append(
            "| %d | `%s` | %s | %d | %.2f | %.0f MH | %d 分钟 |"
            % (gen, item, FORM_NAMES[item.rsplit("_", 1)[1]], heat, eff, energy, ticks // 1200)
        )
    lines.append("")
    lines.append("合计 %d 条；每锭能量：第一代 12 MH、第二代 36 MH、第三代 100 MH。" % len(rows))
    lines.append("")
    with io.open(path, "w", encoding="utf-8", newline="\n") as fh:
        fh.write("\n".join(lines))


def main():
    os.makedirs(OUT, exist_ok=True)
    rows = []
    with zipfile.ZipFile(jar_path()) as jar:
        for name in jar.namelist():
            if not name.startswith("data/nuclearcraftneohaul/recipe/solid_fission/"):
                continue
            if not name.endswith(".json"):
                continue
            recipe = json.loads(jar.read(name))
            item = recipe["itemIngredient"]["ingredient"]["item"].split(":")[1]
            gen = generation(item)
            energy = GEN_ENERGY[gen]
            heat = recipe["heat"]
            eff = recipe["efficiency"]
            ticks = int(round(energy / (heat * eff)))
            recipe.pop("_comment", None)
            recipe["time"] = ticks
            with io.open(os.path.join(OUT, os.path.basename(name)), "w", encoding="utf-8") as fh:
                fh.write(json.dumps(recipe, ensure_ascii=False, indent=2, sort_keys=True))
            rows.append((gen, item, heat, eff, ticks, energy / 1e6))

    rows.sort()
    write_table(rows)
    print("%-4s %-16s %6s %5s %8s %7s %6s" % ("代", "燃料", "H/t", "eff", "tick", "分钟", "MH"))
    for gen, item, heat, eff, ticks, energy in rows:
        print("%-4d %-16s %6d %5.2f %8d %7d %6.0f" % (gen, item, heat, eff, ticks, ticks // 1200, energy))
    print("\n共 %d 条 → %s" % (len(rows), OUT))


if __name__ == "__main__":
    main()
