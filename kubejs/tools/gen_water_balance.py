#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""水处理厂 —— 物料衡算与能耗发生器。

口径必须与 server_scripts/industrial/water_treatment.js 的 STAGES 表一致：
改参数就两边一起改，别手算。跑一遍会把「每级回收率 / 累计回收率 / FE per mB /
每片晶圆从原水到超纯水」全部打出来，文档里的表就是这里的输出。

    python kubejs/tools/gen_water_balance.py

现实基线（写进 docs/WATER_TREATMENT.md 的数）：
  多介质 + 活性炭       反洗水 3–5%
  钠离子软化            再生废液 2–4%
  两级反渗透            回收率 70–80%
  EDI                   回收率 90–95%
  抛光（UV + 0.1 µm UF） 排放 3–5%
  多效蒸馏（MED）        蒸馏回收 85–90%，0.25–0.3 kg 蒸汽 / kg 蒸馏水
"""

# ---------------- 参数 ----------------
BATCH = 4000  # 一轮处理的水量 mB

# 名字 / 进水 mB / 出水 [(流体, mB)] / 节拍 tick / 功耗 FE/t
STAGES = [
    dict(id="pretreat", name="多介质过滤机组", inn=("原水", BATCH),
         out=[("过滤水", 3800), ("反洗废水", 200)], ticks=200, fe=16),
    dict(id="softener", name="钠离子软化器", inn=("过滤水", BATCH),
         out=[("软化水", 3880), ("再生废液", 120)], ticks=160, fe=16),
    dict(id="mixed_bed", name="混床离子交换器", inn=("过滤水", BATCH),
         out=[("去离子水", 3500), ("再生废液", 500)], ticks=200, fe=32),
    dict(id="ro_skid", name="反渗透机组", inn=("软化水", BATCH),
         out=[("反渗透产水", 3000), ("反渗透浓水", 1000)], ticks=240, fe=32),
    dict(id="edi_stage", name="EDI 电去离子装置", inn=("反渗透产水", BATCH),
         out=[("去离子水", 3600), ("反渗透浓水", 400)], ticks=200, fe=24),
    dict(id="upw_polish", name="超纯水抛光机组", inn=("去离子水", BATCH),
         out=[("超纯水", 3800), ("中性排放水", 200)], ticks=160, fe=16),
    # 热法支线，不在超纯水链上：离子路线去盐，热法去挥发物
    dict(id="water_distiller", name="多效蒸馏塔", inn=("反渗透产水", BATCH),
         out=[("蒸馏水", 3600), ("反渗透浓水", 400)], ticks=240, fe=48),
]

# 超纯水路线（原水 → … → 超纯水），按倒推算「1 mB 超纯水要多少原水」
# 蒸馏不在链上：它是 RO 产水的另一条支线，产蒸馏水喂冷却剂与 6N 清洗
UPW_CHAIN = ["pretreat", "softener", "ro_skid", "edi_stage", "upw_polish"]

# 清洗站：一片晶圆走三步，药液与纯水在站里现场稀释（point-of-use）
CLEAN = [
    dict(id="sc1", name="SC-1 碱洗", bath=("SC-1 浓缩液", 160), water=700,
         note="稀释 400 + 冲洗 300", waste=860, ticks=300, fe=128),
    dict(id="sc2", name="SC-2 酸洗", bath=("SC-2 浓缩液", 120), water=800,
         note="稀释 500 + 冲洗 300", waste=920, ticks=300, fe=128),
    dict(id="dhf", name="DHF 去氧化层 + 终洗", bath=("稀释氢氟酸", 150), water=400,
         note="终洗 400", waste=550, ticks=240, fe=64),
]

# 药液：两液一路在化学反应釜里配（SC-1 / SC-2 不含水，水在站里加）
LIQUOR = [
    dict(id="sc1_concentrate", name="SC-1 浓缩液", chem=[("氨", 80), ("双氧水", 80)], water=0, out=160),
    dict(id="sc2_concentrate", name="SC-2 浓缩液", chem=[("盐酸", 60), ("双氧水", 60)], water=0, out=120),
    dict(id="dhf_bath", name="稀释氢氟酸", chem=[("氢氟酸", 20)], water=980, out=1000),
]


def stage_map():
    return {s["id"]: s for s in STAGES}


def recovery(stage):
    produced = sum(amount for name, amount in stage["out"] if name != stage["inn"][0])
    produce = stage["out"][0][1]
    return produce / stage["inn"][1]


def energy_per_mb(stage):
    return stage["ticks"] * stage["fe"] / stage["inn"][1]


def chain_need():
    """1 mB 超纯水 → 每一级进水量与累计能耗（按 UPW_CHAIN 正序累计上游需求）。"""
    stages = stage_map()
    # 每一级产出 1 mB 目标产物所需的进水量
    ratio = {s["id"]: 1.0 / recovery(s) for s in STAGES}
    need = {}
    amount = 1.0
    for stage_id in reversed(UPW_CHAIN):
        need[stage_id] = amount
        amount *= ratio[stage_id]
    raw = amount
    energy = sum(need[s["id"]] * energy_per_mb(s) for s in STAGES if s["id"] in need)
    return need, raw, energy


def main():
    print("== 单级衡算（每轮 %d mB）==" % BATCH)
    print("| 工序 | 进水 | 产物 | 副产/废水 | 回收率 | 节拍 | 功耗 | FE/mB |")
    print("| --- | --- | --- | --- | ---: | ---: | ---: | ---: |")
    for s in STAGES:
        produce = s["out"][0]
        waste = " + ".join("%s %d" % pair for pair in s["out"][1:])
        print("| %s | %s %d mB | %s %d mB | %s | %.1f%% | %d tick | %d FE/t | %.2f |" % (
            s["name"], s["inn"][0], s["inn"][1], produce[0], produce[1], waste,
            recovery(s) * 100, s["ticks"], s["fe"], energy_per_mb(s)))
    print()

    need, raw, energy = chain_need()
    print("== 每 1 mB 超纯水的上游需求 ==")
    total = 0.0
    for stage_id in UPW_CHAIN:
        s = stage_map()[stage_id]
        total += need[stage_id] * energy_per_mb(s)
        print("  %-10s 进水量 %.3f mB  累计能耗 %.3f FE" % (stage_id, need[stage_id], total))
    print("  原水 %.3f mB -> 1 mB 超纯水（总回收率 %.1f%%），总能耗 %.2f FE/mB = %d FE/m³"
          % (raw, 100.0 / raw, energy, energy * 1000))
    print()

    water = 0
    waste = 0
    clean_energy = 0
    print("== 晶圆清洗站（一片）==")
    print("| 步骤 | 药液 | 纯水 | 废液 | 节拍 | 功耗 | FE |")
    print("| --- | --- | --- | --- | ---: | ---: | ---: |")
    for c in CLEAN:
        water += c["water"]
        waste += c["waste"]
        clean_energy += c["ticks"] * c["fe"]
        print("| %s | %s %d mB | %d mB（%s） | %d mB | %d tick | %d FE/t | %d |" % (
            c["name"], c["bath"][0], c["bath"][1], c["water"], c["note"], c["waste"],
            c["ticks"], c["fe"], c["ticks"] * c["fe"]))
    print()

    liquor_water = 0
    for l in LIQUOR:
        liquor_water += l["water"]
    dhf_water = [c for c in CLEAN if c["id"] == "dhf"][0]["bath"][1] * liquor_water / 1000.0
    upw_per_wafer = water + dhf_water
    print("药液：SC-1 / SC-2 是浓缩液（不含水），稀释氢氟酸自带 %d mB 水/1000 mB" % liquor_water)
    print("一片晶圆：纯水 %.0f mB（站内 %d + 稀释氢氟酸里 %.0f），废液 %d mB" % (
        upw_per_wafer, water, dhf_water, waste))
    print("一片晶圆 -> 从原水算起 %.0f mB 原水，净水能耗 %.0f FE + 清洗机台 %d FE = %d FE" % (
        upw_per_wafer * raw, upw_per_wafer * energy, clean_energy,
        round(upw_per_wafer * energy + clean_energy)))
    print()

    # 废水线：废液 → 中性排放水 → 回用过滤水
    print("== 废水线 ==")
    print("| 工序 | 进水 | 产物 | 固废 | 回收率 |")
    print("| --- | --- | --- | --- | ---: |")
    wwt = [
        ("反洗废水沉淀", "反洗废水 4000", "过滤水 3900", "沉渣 1", 0.975),
        ("清洗废液中各除氟", "清洗废液 4000 + 熟石灰 4", "中性排放水 3400", "化学污泥 8", 0.85),
        ("再生废液中和", "再生废液 2000 + 盐酸 300", "中性排放水 2100", "化学污泥 2", 0.91),
        ("浓水软化", "反渗透浓水 4000 + 熟石灰 2", "中性排放水 3400", "化学污泥 6", 0.85),
        ("达标水回用", "中性排放水 4000", "过滤水 3400", "化学污泥 2", 0.85),
    ]
    for name, inn, out, solid, rate in wwt:
        print("| %s | %s | %s | %s | %.0f%% |" % (name, inn, out, solid, rate * 100))
    print()
    print("闭环：一片晶圆的 %d mB 废液 → 中性排放水 %.0f mB → 回用过滤水 %.0f mB"
          % (waste, waste * 0.85, waste * 0.85 * 0.85))


if __name__ == "__main__":
    main()
