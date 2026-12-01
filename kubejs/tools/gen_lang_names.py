# -*- coding: utf-8 -*-
"""把「核电 / 精密加工 / 研究」三批自建物品的名字挪进语言文件。

为什么：`event.create(id).displayName('中文')` 把名字写死在注册代码里，
en_us 就永远是中文，语言文件里也查不到这些 id（AStages、JEI、任务书都按 key 找）。
这里改成"只注册 id、名字进 lang"，中英各一份。

做两件事：
  1. 删掉 startup 脚本里的 `.displayName(...)` 调用（tooltip 留着）；
  2. 往 assets/kubejs/lang/{zh_cn,en_us}.json 写入 item.kubejs.<id> / block.kubejs.<id>。

幂等：再跑一遍不会重复加键；脚本里已经没有 displayName 可删时那一侧静默跳过。

用法（在 versions/Sink Journey 下执行）：
    python kubejs/tools/gen_lang_names.py
    python kubejs/tools/check_js_rhino.py kubejs/startup_scripts/industrial/*.js
"""
import io
import json
import os
import re

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
LANG_ZH = os.path.join(ROOT, 'assets', 'kubejs', 'lang', 'zh_cn.json')
LANG_EN = os.path.join(ROOT, 'assets', 'kubejs', 'lang', 'en_us.json')

# id: (中文, English, item|block)
NAMES = {
    # ---- 核电：燃料线物料 ----
    'pellet_ox': ('氧化铀芯块', 'Uranium Oxide Pellet', 'item'),
    'pellet_ni': ('氮化铀芯块', 'Uranium Nitride Pellet', 'item'),
    'pellet_za': ('铀锆合金芯块', 'Uranium-Zirconium Pellet', 'item'),
    'cladding_tube': ('锆合金包壳管', 'Zircaloy Cladding Tube', 'item'),
    'fuel_rod_ox': ('燃料棒（氧化物）', 'Fuel Rod (Oxide)', 'item'),
    'fuel_rod_ni': ('燃料棒（氮化物）', 'Fuel Rod (Nitride)', 'item'),
    'fuel_rod_za': ('燃料棒（合金）', 'Fuel Rod (Alloy)', 'item'),
    'pellet_th': ('氧化钍芯块', 'Thorium Oxide Pellet', 'item'),
    'fuel_rod_th': ('燃料棒（钍基）', 'Fuel Rod (Thorium)', 'item'),
    'pellet_u233': ('铀-233 芯块', 'Uranium-233 Pellet', 'item'),
    'fuel_rod_u233': ('燃料棒（铀-233）', 'Fuel Rod (Uranium-233)', 'item'),
    'pellet_heu': ('高浓铀芯块', 'High-Enriched Uranium Pellet', 'item'),
    'pellet_pu': ('钚芯块', 'Plutonium Pellet', 'item'),
    'pellet_mox': ('MOX 芯块', 'MOX Pellet', 'item'),
    'fuel_rod_heu': ('燃料棒（高浓铀）', 'Fuel Rod (High-Enriched)', 'item'),
    'fuel_rod_pu': ('燃料棒（钚）', 'Fuel Rod (Plutonium)', 'item'),
    'fuel_rod_mox': ('燃料棒（MOX）', 'Fuel Rod (MOX)', 'item'),

    # ---- 精密加工件 ----
    'shaft_blank': ('轴坯', 'Shaft Blank', 'item'),
    'shaft': ('传动轴', 'Drive Shaft', 'item'),
    'flange_blank': ('法兰坯', 'Flange Blank', 'item'),
    'flange': ('法兰', 'Flange', 'item'),
    'control_rod_blank': ('控制棒坯', 'Control Rod Blank', 'item'),
    'control_rod': ('控制棒', 'Control Rod', 'item'),
    'housing_blank': ('壳体毛坯', 'Housing Blank', 'item'),
    'housing': ('机架壳体', 'Frame Housing', 'item'),
    'blade_blank': ('叶片半成品', 'Blade Blank', 'item'),
    'blade_hardened': ('淬硬叶片', 'Hardened Blade', 'item'),
    'turbine_blade': ('涡轮叶片', 'Turbine Blade', 'item'),
    'bearing_race_blank': ('轴承圈坯', 'Bearing Race Blank', 'item'),
    'bearing_race_hardened': ('淬硬轴承圈', 'Hardened Bearing Race', 'item'),
    'bearing_set': ('轴承组', 'Bearing Set', 'item'),
    'guide_rail': ('导轨', 'Guide Rail', 'item'),
    'gauge': ('量规', 'Gauge', 'item'),
    'shaft_hardened': ('淬硬轴', 'Hardened Shaft', 'item'),
    'rail_hardened': ('渗碳导轨', 'Carburized Rail', 'item'),
    'gauge_hardened': ('氮化量规坯', 'Nitrided Gauge Blank', 'item'),
    'machined_precision_part': ('精密加工件', 'Machined Precision Part', 'item'),

    # ---- 加工内件（方块） ----
    'chuck_three_jaw': ('三爪卡盘', 'Three-Jaw Chuck', 'block'),
    'chuck_four_jaw': ('四爪卡盘', 'Four-Jaw Chuck', 'block'),
    'chuck_precision': ('精密卡盘', 'Precision Chuck', 'block'),
    'wheel_corundum': ('白刚玉砂轮', 'White Corundum Wheel', 'block'),
    'wheel_silicon_carbide': ('绿碳化硅砂轮', 'Green Silicon Carbide Wheel', 'block'),
    'wheel_cbn': ('CBN 砂轮', 'CBN Wheel', 'block'),
    'wheel_diamond': ('金刚石砂轮', 'Diamond Wheel', 'block'),

    # ---- 装配工位 ----
    'assembly_cell_manual': ('手动装配工位', 'Manual Assembly Cell', 'block'),
    'assembly_cell_semi_auto': ('半自动装配单元', 'Semi-Auto Assembly Cell', 'block'),
    'assembly_cell_auto': ('全自动装配单元', 'Auto Assembly Cell', 'block'),

    # ---- 研究 ----
    'research_notes': ('研究笔记', 'Research Notes', 'item'),
    'research_substrate': ('研究基质', 'Research Substrate', 'item'),
    'research_data': ('演算数据', 'Computation Data', 'item'),
    'blank_blueprint': ('空白蓝图', 'Blank Blueprint', 'item'),
    'blueprint_primitive': ('蓝图·原始', 'Blueprint: Primitive', 'item'),
    'blueprint_steam': ('蓝图·机械', 'Blueprint: Mechanical', 'item'),
    'blueprint_ember': ('蓝图·余烬熔炉', 'Blueprint: Ember Furnace', 'item'),
    'blueprint_radiance': ('蓝图·星辉观测', 'Blueprint: Starlight Observation', 'item'),
    'blueprint_end': ('蓝图·终界门', 'Blueprint: End Gate', 'item'),
    'research_notes_ember': ('研究笔记·余烬', 'Research Notes: Ember', 'item'),
    'research_notes_radiance': ('研究笔记·星辉', 'Research Notes: Starlight', 'item'),
    'research_notes_electric': ('研究笔记·电力', 'Research Notes: Electric', 'item'),
    'research_notes_nuclear': ('研究笔记·核燃料', 'Research Notes: Nuclear Fuel', 'item'),
    'research_notes_nuclear_thermal': ('研究笔记·裂变热工', 'Research Notes: Fission Thermal', 'item'),
    'research_notes_nuclear_reprocess': ('研究笔记·乏燃料', 'Research Notes: Spent Fuel', 'item'),
    'research_notes_nuclear_beam': ('研究笔记·束流', 'Research Notes: Beam', 'item'),
}

SCRIPTS = [
    'kubejs/startup_scripts/industrial/nuclear_items.js',
    'kubejs/startup_scripts/industrial/machining_items.js',
    'kubejs/startup_scripts/industrial/research/items.js'.replace('/research/', '/research/'),
    'kubejs/startup_scripts/research/items.js',
    'kubejs/startup_scripts/industrial/machining_blocks.js',
    'kubejs/startup_scripts/industrial/assembly_line.js',
]


def strip_display_name(text):
    """删掉 .displayName('...') / item.displayName(...) 这两类调用，保留 tooltip。"""
    text = re.sub(r"\n\s*\.displayName\('[^']*'\)", '', text)
    text = re.sub(r"\n\s*item\.displayName\([^)]*\)", '', text)
    return text


def add_lang(path, lang):
    doc = json.load(io.open(path, encoding='utf-8'))
    added = 0
    for rid, (zh, en, kind) in sorted(NAMES.items()):
        key = '%s.kubejs.%s' % (kind, rid)
        if key not in doc:
            doc[key] = zh if lang == 'zh' else en
            added += 1
    # 键排序，方便 diff
    ordered = {k: doc[k] for k in sorted(doc)}
    io.open(path, 'w', encoding='utf-8', newline='\n').write(
        json.dumps(ordered, ensure_ascii=False, indent=2) + '\n')
    return added


def main():
    for rel in SCRIPTS:
        p = os.path.join(ROOT, '..', rel)
        p = os.path.normpath(p)
        if not os.path.exists(p):
            continue
        text = io.open(p, encoding='utf-8', newline='').read()
        new = strip_display_name(text)
        if new != text:
            io.open(p, 'w', encoding='utf-8', newline='\n').write(new)
            print('stripped', rel)
    print('zh keys +%d' % add_lang(LANG_ZH, 'zh'))
    print('en keys +%d' % add_lang(LANG_EN, 'en'))


if __name__ == '__main__':
    main()
