# -*- coding: utf-8 -*-
"""把核电线写进「深入原子」章（config/ftbquests/quests/chapters/7c4e2f5cb393c0ae.snbt）。

只往这一章追加，不动别的章：
  原有的 5 格铀钍矿脉（7C4E0000000000C1..C5）与光刻/硅片那 7 格原样保留，
  本章新增 14 格主链（7C4E0000000000D1..DE），从「料齐了」往右接。

为什么用脚本写、不手搓 SNBT：
  quest / task 的 id 一旦进存档就不能改，改了等于清零玩家进度。
  这里 id 是常量表里写死的，跑一遍是「有就替换、没有就追加」，可以反复跑。

布局（不手写坐标，摆错会被 check_quest_geometry.py 抓到）：
  D1..D8 在 y = 0 一排往右，x = 8..22，每格 2.0；
  D9 在 (22, -4) 折下来，D10..D14 在 y = -4 往左回到 x = 12。
  折角是竖线，不穿格；其余相邻两格 2.0，连线沿格心走。

文案从配方里抄，改配方要重跑本脚本。规矩按 check_quest_text.py：
标题 ≤20 字、每句 ≤25 字、正文 ≤3 段、不许分号、不许「进行 / 做出」这类名词化动词。

用法（在 versions/Sink Journey 下执行）：
    python kubejs/tools/gen_nuclear_quests.py
    python kubejs/tools/check_quests.py 7c4e2f5cb393c0ae
    python kubejs/tools/check_quest_text.py 7c4e2f5cb393c0ae
"""
import io
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fix_quest_lang as fql  # noqa: E402

CH_DIR = 'config/ftbquests/quests/chapters'
CH_FILE = os.path.join(CH_DIR, '7c4e2f5cb393c0ae.snbt')
LANG = 'config/ftbquests/quests/lang/zh_cn.snbt'

ROOT_QUEST = '7C4E0000000000C4'   # 「料齐了：三条来源都通」，本章原子链的入口


def q(qid, title, subtitle, desc, icon, tasks, shape=None):
    return dict(id=qid, title=title, subtitle=subtitle, desc=desc,
                icon=icon, tasks=tasks, shape=shape)


QUESTS = [
    q('7C4E0000000000D1', '研究笔记·核燃料', '先拿执照，再碰铀',
      [
          '研究站第四页，核燃料段第一张。',
          '材料：粗铀 4、锆粉 4、铅板 8、演算数据 16。',
          '刻完授予 era.nuclear.fuel。三台铀线机器一起开。',
      ],
      'kubejs:research_notes_nuclear',
      [('kubejs:research_notes_nuclear', 1)], shape='hexagon'),

    q('7C4E0000000000D2', '黄饼', '铀进液相的第一步',
      [
          '六档釜的浸出池，240 tick、96 FE/t。',
          '碎铀 2 加硫酸 1000、水 500，出黄饼 2。',
          '黄饼直接出 Mek 那块，全包通用一个物品。',
      ],
      'mekanism:yellow_cake_uranium',
      [('mekanism:yellow_cake_uranium', 4)]),

    q('7C4E0000000000D3', '氢氟酸', '萤石换氟',
      [
          '通用反应器的流化床池。',
          '萤石粉 1 加硫酸 1000，出氢氟酸 2000。',
          '交一桶 Mek 的氢氟酸，化学罐与流体两头都能装。',
      ],
      'mekanism:hydrofluoric_acid_bucket',
      [('mekanism:hydrofluoric_acid_bucket', 1)]),

    q('7C4E0000000000D4', '六氟化铀', '气体离心才带得动',
      [
          '还是流化床池，300 tick、192 FE/t。',
          '黄饼 1 加氢氟酸 1000、氟 500，出 UF6 1000。',
          '交一桶 Mek 的六氟化铀。',
      ],
      'mekanism:uranium_hexafluoride_bucket',
      [('mekanism:uranium_hexafluoride_bucket', 1)]),

    q('7C4E0000000000D5', '同位素分离', '3.5% 的铀-235',
      [
          'NC 离心机按 1000 份 UF6 分开两股。',
          '常规档出铀-235 一块、铀-238 八块。',
          '高档出铀-235 四块、铀-238 五块。',
      ],
      'nuclearcraftneohaul:uranium_235',
      [('nuclearcraftneohaul:uranium_235', 2)]),

    q('7C4E0000000000D6', '精密加工件', '控制器都吃它',
      [
          '加工中心 5×5×5 出的件。',
          '反应堆、热交换器、涡轮机的控制器各要一个。',
          '研究笔记·热工也要一个。',
      ],
      'kubejs:machined_precision_part',
      [('kubejs:machined_precision_part', 1)]),

    q('7C4E0000000000D7', '烧结芯块', '氧化、氮化、锆合金',
      [
          '热处理炉的烧结池。',
          '铀-235 一块配铀-238 八块，加氧 500 出芯块 4。',
          '换氨出氮化芯块，换锆粉出锆合金。',
      ],
      'kubejs:pellet_ox',
      [('kubejs:pellet_ox', 8)]),

    q('7C4E0000000000D8', '包壳管', 'Φ8×0.6 的薄壁',
      [
          '车床，硬质合金刀具池。',
          '锆锭 1 加冷却液 500，出包壳管 4。',
          '一根管配八块芯块。',
      ],
      'kubejs:cladding_tube',
      [('kubejs:cladding_tube', 2)]),

    q('7C4E0000000000D9', '装棒', '片 1 芯块，片 2 包壳',
      [
          '装配线的燃料棒池。',
          '片 1 放芯块 8，片 2 放包壳管 1。',
          '出燃料棒 1，等于一件 NC 燃料。',
      ],
      'kubejs:fuel_rod_ox',
      [('kubejs:fuel_rod_ox', 4)]),

    q('7C4E0000000000DA', '研究笔记·热工', '从燃料走到热量',
      [
          '材料：精密加工件 1、320 号元件 8。',
          '另加因科镍块 2、演算数据 24。',
          '刻完授予 era.nuclear.thermal。热工三台一起开。',
      ],
      'kubejs:research_notes_nuclear_thermal',
      [('kubejs:research_notes_nuclear_thermal', 1)], shape='hexagon'),

    q('7C4E0000000000DB', '固体燃料反应堆', '一格烧一件燃料',
      [
          '控制器摆在 3×3×4 的壳上。',
          '燃料件就是燃料棒，一格烧一件。',
          '热量走热交换器，蒸汽进涡轮机。',
      ],
      'nuclearcraftneohaul:solid_fuel_fission_controller',
      [('nuclearcraftneohaul:solid_fuel_fission_controller', 1)]),

    q('7C4E0000000000DC', '研究笔记·后处理', '把烧过的拆开',
      [
          '材料：铅板 12、不锈钢块 4。',
          '另加精密组件组 2、演算数据 24。',
          '刻完授予 era.nuclear.reprocess。废料线一起开。',
      ],
      'kubejs:research_notes_nuclear_reprocess',
      [('kubejs:research_notes_nuclear_reprocess', 1)], shape='hexagon'),

    q('7C4E0000000000DD', '钚与 MOX', '第二代燃料的起点',
      [
          '乏低浓燃料 2 加硝酸 1000，出钚 1。',
          '钚芯块 2 配铀芯块 2，烧出 MOX 4。',
          '高浓铀走离心机高档，八族燃料都回到棒上。',
      ],
      'kubejs:fuel_rod_mox',
      [('nuclearcraftneohaul:plutonium_239', 2), ('kubejs:fuel_rod_mox', 1)]),

    q('7C4E0000000000DE', '研究笔记·束流', '原子核的最后一扇门',
      [
          '材料：铌钛合金 4、钛板 8。',
          '另加精密加工件 2、演算数据 32。',
          '刻完授予 era.nuclear.beam。QMD 三台一起开。',
      ],
      'kubejs:research_notes_nuclear_beam',
      [('kubejs:research_notes_nuclear_beam', 1)], shape='hexagon'),
]

# 坐标：0..7 在 y=0 一排往右；第 9 格折到 y=-4，再往左走
POSITIONS = []
for i in range(8):
    POSITIONS.append((8.0 + i * 2.0, 0.0))
POSITIONS.append((22.0, -4.0))
for i in range(5):
    POSITIONS.append((20.0 - i * 2.0, -4.0))


def block(quest, dep, pos, ti):
    out = ['\t\t{']
    if dep:
        out.append('\t\t\tdependencies: ["%s"]' % dep)
    out.append('\t\t\ticon: {')
    out.append('\t\t\t\tid: "%s"' % quest['icon'])
    out.append('\t\t\t}')
    out.append('\t\t\tid: "%s"' % quest['id'])
    if quest['shape']:
        out.append('\t\t\tshape: "%s"' % quest['shape'])
    out.append('\t\t\ttasks: [')
    for n, (item, count) in enumerate(quest['tasks']):
        out.append('\t\t\t\t{')
        out.append('\t\t\t\t\tcount: %dL' % count)
        out.append('\t\t\t\t\tid: "7C4E1C00000000%02X"' % (0xD1 + ti * 2 + n))
        out.append('\t\t\t\t\titem: { count: 1, id: "%s" }' % item)
        out.append('\t\t\t\t\ttype: "item"')
        out.append('\t\t\t\t}')
    out.append('\t\t\t]')
    out.append('\t\t\tx: %.1fd' % pos[0])
    out.append('\t\t\ty: %.1fd' % pos[1])
    out.append('\t\t}')
    return out


def main():
    text = io.open(CH_FILE, encoding='utf-8', newline='').read().replace('\r\n', '\n')
    head, body = text.split('\tquests: [\n', 1)
    body = '\n' + body
    at = body.rindex('\n\t]')
    quests_txt, tail = body[:at], body[at:]

    ids = set(q['id'] for q in QUESTS)
    kept = []
    for m in re.finditer(r'\n\t\t\{\n(.*?)\n\t\t\}', quests_txt, re.S):
        b = m.group(0)
        qid = re.search(r'\n\t\t\tid: "([0-9A-F]{16})"', b).group(1)
        if qid not in ids:
            kept.append(b)

    dep = ROOT_QUEST
    for i, quest in enumerate(QUESTS):
        kept.append('\n'.join(block(quest, dep, POSITIONS[i], i)))
        dep = quest['id']

    out = head + '\tquests: [\n' + '\n'.join(b.strip('\n') for b in kept) + '\n' + tail.lstrip('\n')
    io.open(CH_FILE, 'w', encoding='utf-8', newline='\n').write(out)

    doc = fql.load(LANG)
    for quest in QUESTS:
        fql.set_string(doc, 'quest.%s.title' % quest['id'], quest['title'])
        fql.set_string(doc, 'quest.%s.quest_subtitle' % quest['id'], quest['subtitle'])
        fql.set_array(doc, 'quest.%s.quest_desc' % quest['id'], quest['desc'])
    fql.save(LANG, doc)

    print('chapter quests:', len(kept), '(+%d new)' % len(QUESTS))
    print('lang keys:', len(doc['order']))


if __name__ == '__main__':
    main()
