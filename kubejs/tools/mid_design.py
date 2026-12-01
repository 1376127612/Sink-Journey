# -*- coding: utf-8 -*-
"""中期中段三章的设计表：实用设备（EXU）→ 实用拓展（AA）→ 彩虹发电（毕业支线）。

口径（2026-12-01，用户定：IU 的 L3/L4 往后放，中间插 EXU 与 AA，彩虹发电机做毕业支线）：

    第一小步（二阶收口）→ 实用设备 → 实用拓展 → 高级电力（L3）→ ……

  - 实用设备：把采集与物流从手动换成机队（末影采石场是出口），顺带给 FE 一条独立电源；
  - 实用拓展：菜籽油发 CF → 原子重构机的激光把红石照成水晶 → 充能水晶，出口接 L3；
  - 彩虹发电：十六台发电机一支（上半九台 + 下半八台），合成彩虹发电机，主线不靠它。

坐标由 `l2_layout.place` 算，不手填。改完跑 `python kubejs/tools/gen_mid_quests.py`。
"""

GROUP = "1D6589548F232270"   # 科技革命

CHAPTERS = {
    "5f1e0000000000a1": {
        "id": "5F1E0000000000A1", "title": "实用设备",
        "icon": "extrautilitiesreborn:ender_quarry", "order_index": 5,
    },
    "5f2a0000000000a1": {
        "id": "5F2A0000000000A1", "title": "实用拓展",
        "icon": "actuallyadditions:empowerer", "order_index": 6,
    },
    "5f3a0000000000a1": {
        "id": "5F3A0000000000A1", "title": "彩虹发电",
        "icon": "extrautilitiesreborn:rainbow_generator", "order_index": 11,
    },
}

# 旧章节的排位：实用设备与实用拓展插在「第一小步」和「高级电力」之间
REORDER = {
    "25acb136e49b8bb8": 4,   # 第一小步
    "5f0e0000000000a1": 7,   # 高级电力（L3）
    "32c910bdf9b9291a": 9,   # 水晶晶簇
    "345d123b1dd75b75": 10,  # 物质基础
}

SPACE_EXIT = "25AC0000000000E6"      # 第一小步「二阶收口：航天器的料」
EXU_EXIT = "5F1E0000000000C7"        # 实用设备「末影采石场」
AA_EXIT = "5F2A0000000000D3"         # 实用拓展「充能水晶」
EXU_GENERATOR = "5F1E0000000000C2"   # 实用设备「熔炉发电机」
L3_ENTRY = "5F0E0000000000C1"        # 高级电力「高级机壳 139」，入口改指 AA 出口

Q = "5F1E0000000000"
T = "5F1E1C00000000"


def cell(idx):
    """索引 1..n → 号段 C1..C9、D1..D9、E1..E9。"""
    if idx <= 9:
        return "C%d" % idx
    idx -= 9
    if idx <= 9:
        return "D%d" % idx
    return "E%d" % (idx - 9)


def qid(prefix, idx):
    return prefix + cell(idx)


EXU_CELLS = [
    # key, id, tid, deps, x, y, item, count, shape, title, subtitle, desc
    ("mb", qid(Q, 1), qid(T, 1), [SPACE_EXIT], 0.0, 0.0,
     "extrautilitiesreborn:machine_block", 1, "hexagon",
     "机器方块", "这一章每台机器的底子",
     ["基础框架裹一层 304 板与电解铜。",
      "熔炉发电机、分拣机、电动熔炉都要它。",
      "攒一批，后面几格全靠它起。"]),
    ("furnace_gen", qid(Q, 2), qid(T, 2), ["mb"], 0.0, 0.0,
     "extrautilitiesreborn:furnace_generator", 1, "",
     "熔炉发电机", "烧煤换第一度电",
     ["烧煤或木炭，把 FE 发出来。",
      "机器方块加熔炉，再配铁与红石。",
      "别的发电机都拿它当底子。"]),
    ("redcrystal", qid(Q, 3), qid(T, 3), ["furnace_gen"], 0.0, 0.0,
     "extrautilitiesreborn:redstone_crystal", 1, "",
     "红色晶体", "这一章的通用零件",
     ["末影碎片加红石，压成一颗。",
      "碎片要末影珍珠，配玻璃切割器。",
      "分拣、挖矿、无线都要它。"]),
    ("sorter", qid(Q, 4), qid(T, 4), ["redcrystal"], 0.0, 0.0,
     "extrautilitiesreborn:sorting_machine", 1, "",
     "分拣机", "把产物分到各条线",
     ["箱子进去，按物品分到不同出口。",
      "一个出口一条线，矿不再混堆。",
      "下一格采石场的货靠它分流。"]),
    ("miner", qid(Q, 5), qid(T, 5), ["sorter"], 0.0, 0.0,
     "extrautilitiesreborn:mechanical_miner", 1, "",
     "机械矿工", "不用人挖",
     ["塞一把镐，通电就自己挖。",
      "一次一格，顺着墙往下推。",
      "采石场造出来之前先用它顶。"]),
    ("endercore", qid(Q, 6), qid(T, 6), ["miner"], 0.0, 0.0,
     "extrautilitiesreborn:ender_core", 1, "",
     "末影核心", "采石场的心脏",
     ["末影灌注黑曜石裹住魔力木。",
      "中间放一颗末影之眼。",
      "末影采石场就差这一件。"]),
    ("quarry", qid(Q, 7), qid(T, 7), ["endercore"], 0.0, 0.0,
     "extrautilitiesreborn:ender_quarry", 1, "hexagon",
     "末影采石场", "一整片矿自己进箱子",
     ["圈一块地，它把里面的方块挖空。",
      "矿石、土、石头全进输出口。",
      "采集工业化从这一格开始。"]),
    ("wireless", qid(Q, 8), qid(T, 8), ["redcrystal"], 0.0, 0.0,
     "extrautilitiesreborn:wireless_fe_battery", 1, "",
     "无线 FE 电池", "电不用拉线",
     ["两块电池对好频，电就过去了。",
      "要红色晶体，还要石烧。",
      "跨厂房送电先靠它。"]),
    ("stone_drum", qid(Q, 9), qid(T, 9), ["mb"], 0.0, 0.0,
     "extrautilitiesreborn:stone_drum", 1, "",
     "石桶", "十六桶流体",
     ["十六桶，随手摆在产线边上。",
      "油、水、酸都先装它。",
      "下一格换铁桶扩容。"]),
    ("iron_drum", qid(Q, 10), qid(T, 10), ["stone_drum"], 0.0, 0.0,
     "extrautilitiesreborn:iron_drum", 1, "",
     "铁桶", "二百五十六桶",
     ["容量翻十六倍，一排当罐区用。",
      "精制菜籽油这类要攒的存它。"]),
    ("reinforced_drum", qid(Q, 11), qid(T, 11), ["iron_drum"], 0.0, 0.0,
     "extrautilitiesreborn:reinforced_drum", 1, "",
     "强化桶", "一千零二十四桶",
     ["一格顶一条小产线。",
      "到这一档，桶就够用了。"]),
    ("cursed", qid(Q, 12), qid(T, 12), ["redcrystal"], 0.0, 0.0,
     "extrautilitiesreborn:cursed_earth", 1, "",
     "诅咒之地", "怪自己刷",
     ["铺在地上，怪在上面刷不停。",
      "骨、腐肉、末影珍珠都有去处。",
      "产线缺的耗材从这里补。"]),
    ("spikes", qid(Q, 13), qid(T, 13), ["cursed"], 0.0, 0.0,
     "extrautilitiesreborn:diamond_spikes", 1, "",
     "钻石尖刺", "刷怪房的刀",
     ["怪踩上去掉血，掉落物归你。",
      "尖刺越高，伤害越狠。",
      "配诅咒之地就是一座刷怪房。"]),
    ("efurnace", qid(Q, 14), qid(T, 14), ["furnace_gen"], 0.0, 0.0,
     "extrautilitiesreborn:electrical_furnace", 1, "",
     "电动熔炉", "用电烧，不烧煤",
     ["通电就烧，一格一格往下走。",
      "比熔炉快，也不占燃料。",
      "粉料从这一格进电炉线。"]),
]

Q2 = "5F2A0000000000"
T2 = "5F2A1C00000000"

AA_CELLS = [
    ("quartz", qid(Q2, 1), qid(T2, 1), [EXU_EXIT], 0.0, 0.0,
     "actuallyadditions:black_quartz", 1, "hexagon",
     "焦黑石英", "这一章的料从它起",
     ["焦黑石英长在地下深处。",
      "先挖一批，粉和块都要。",
      "铁制外壳与透镜都吃它。"]),
    ("casing", qid(Q2, 2), qid(T2, 2), ["quartz"], 0.0, 0.0,
     "actuallyadditions:iron_casing", 1, "",
     "铁制外壳", "机器的壳",
     ["基础框架外面裹 304 板与焦黑石英。",
      "这一章的机器全用它当外壳。",
      "下一格先装一台煤炭发电机。"]),
    ("coal_gen", qid(Q2, 3), qid(T2, 3), ["casing"], 0.0, 0.0,
     "actuallyadditions:coal_generator", 1, "",
     "煤炭发电机", "CF 第一度电",
     ["烧煤出 CF，水晶通量从这起步。",
      "CF 和 FE 是同一套电，机器直接接。",
      "原子再构机等着它喂电。"]),
    ("reconstructor", qid(Q2, 4), qid(T2, 4), ["coal_gen"], 0.0, 0.0,
     "actuallyadditions:atomic_reconstructor", 1, "",
     "原子再构机", "一道激光改物质",
     ["发一道激光，把方块换个样子。",
      "红石、铁、青金石都能照。",
      "激光要电，也要一张透镜。"]),
    ("restonia", qid(Q2, 5), qid(T2, 5), ["reconstructor"], 0.0, 0.0,
     "actuallyadditions:restonia_crystal", 1, "",
     "红石水晶", "红石照成水晶",
     ["四十 CF 一发，红石粉变水晶。",
      "铁变灰水晶，钻石变蓝水晶。",
      "基础线圈全靠它。"]),
    ("coil", qid(Q2, 6), qid(T2, 6), ["restonia"], 0.0, 0.0,
     "actuallyadditions:basic_coil", 1, "",
     "基础线圈", "这一章的电路",
     ["焦黑石英围一圈红石水晶。",
      "机器都要一圈线圈当心脏。",
      "下面的支线都从这里分。"]),
    ("press", qid(Q2, 7), qid(T2, 7), ["coil"], 0.0, 0.0,
     "actuallyadditions:canola_press", 1, "",
     "油菜压榨机", "菜籽出油",
     ["油菜籽丢进去，压出菜籽油。",
      "这台机器自己吃 CF。",
      "油要发酵过才够纯。"]),
    ("barrel", qid(Q2, 8), qid(T2, 8), ["press"], 0.0, 0.0,
     "actuallyadditions:fermenting_barrel", 1, "",
     "发酵桶", "油放一放就纯了",
     ["菜籽油倒进去，等它发起来。",
      "出来是精制菜籽油。",
      "精制油烧起来更耐。"]),
    ("oil_gen", qid(Q2, 9), qid(T2, 9), ["barrel"], 0.0, 0.0,
     "actuallyadditions:oil_generator", 1, "",
     "原油发电机", "油换电",
     ["精制菜籽油进，CF 出。",
      "比烧煤省心，一桶顶很久。",
      "农业线一条，电就跟着一条。"]),
    ("energizer", qid(Q2, 10), qid(T2, 10), ["oil_gen"], 0.0, 0.0,
     "actuallyadditions:energizer", 1, "",
     "充能站", "给东西充电",
     ["充能站慢慢把物品充上电。",
      "电能从 CF 来，放入等一会就行。",
      "反着装一台，能把充能放掉。"]),
    ("empowerer", qid(Q2, 11), qid(T2, 11), ["energizer"], 0.0, 0.0,
     "actuallyadditions:empowerer", 1, "",
     "充能台", "四角一个中心",
     ["中间放水晶，四角放改料。",
      "通电之后水晶变成充能水晶。",
      "要两台电池撑住功率。"]),
    ("empowered", qid(Q2, 12), qid(T2, 12), ["empowerer"], 0.0, 0.0,
     "actuallyadditions:empowered_restonia_crystal", 1, "hexagon",
     "充能红石水晶", "下一档的料",
     ["充能红石水晶，是高级件的底。",
      "激光继电器与幻灵接口都要它。",
      "水星那一章的门从这里开。"]),
    ("relay", qid(Q2, 13), qid(T2, 13), ["coil"], 0.0, 0.0,
     "actuallyadditions:laser_relay", 1, "",
     "能量激光中继器", "电与物品走激光",
     ["两头一对，中间放继电器。",
      "能量、物品、流体各有各的。",
      "跨厂房不用再拉线。"]),
    ("relay_adv", qid(Q2, 14), qid(T2, 14), ["relay"], 0.0, 0.0,
     "actuallyadditions:laser_relay_advanced", 1, "",
     "高级激光中继器", "射得更远",
     ["高级继电器把距离拉长。",
      "一排接一排，能串整座基地。"]),
    ("phantom", qid(Q2, 15), qid(T2, 15), ["empowered"], 0.0, 0.0,
     "actuallyadditions:phantom_itemface", 1, "",
     "幻灵接口", "方块之间开门",
     ["两个幻灵连接器对好，两边就通了。",
      "物品、流体、能量各有接口。",
      "要幻影膜，得先打幻翼。"]),
]

Q3 = "5F3A0000000000"
T3 = "5F3A1C00000000"

RAINBOW_CELLS = [
    ("culinary", qid(Q3, 1), qid(T3, 1), [EXU_GENERATOR], 0.0, 0.0,
     "extrautilitiesreborn:culinary_generator", 1, "",
     "食物发电机", "喂它吃饭",
     ["熟肉、面包、胡萝卜都能烧。",
      "底子是一台熔炉发电机。",
      "农业线的余料有去处了。"]),
    ("death", qid(Q3, 2), qid(T3, 2), ["culinary"], 0.0, 0.0,
     "extrautilitiesreborn:death_generator", 1, "",
     "死亡发电机", "骨与腐肉换电",
     ["骨、腐肉、蜘蛛眼都能烧。",
      "刷怪房的产出正好喂它。"]),
    ("disenchant", qid(Q3, 3), qid(T3, 3), ["death"], 0.0, 0.0,
     "extrautilitiesreborn:disenchantment_generator", 1, "",
     "解除附魔发电机", "烧附魔书",
     ["附魔书进去，附魔被抽走。",
      "抽出来的附魔换成电。",
      "附魔线用不上的书有去处。"]),
    ("ender_gen", qid(Q3, 4), qid(T3, 4), ["disenchant"], 0.0, 0.0,
     "extrautilitiesreborn:ender_generator", 1, "",
     "末影发电机", "末影珍珠当燃料",
     ["珍珠和末影之眼都能烧。",
      "末影珍珠从刷怪与末地来。"]),
    ("tnt_gen", qid(Q3, 5), qid(T3, 5), ["ender_gen"], 0.0, 0.0,
     "extrautilitiesreborn:tnt_generator", 1, "",
     "TNT 发电机", "火药与 TNT",
     ["TNT 丢进去，炸成电。",
      "火药线多出来的存这里。"]),
    ("frosty", qid(Q3, 6), qid(T3, 6), ["tnt_gen"], 0.0, 0.0,
     "extrautilitiesreborn:frosty_generator", 1, "",
     "冰冻发电机", "冰与雪",
     ["冰、雪球、雪块全吃。",
      "冰星与雪原的货能换电。"]),
    ("halitosis", qid(Q3, 7), qid(T3, 7), ["frosty"], 0.0, 0.0,
     "extrautilitiesreborn:halitosis_generator", 1, "",
     "龙息发电机", "最贵的一口燃料",
     ["龙息当燃料，一发很猛。",
      "末地再打一次龙才够用。"]),
    ("top", qid(Q3, 8), qid(T3, 8), ["halitosis"], 0.0, 0.0,
     "extrautilitiesreborn:rainbow_generator_top", 1, "",
     "上半：九台拼一块",
     "中心是红色晶体",
     ["九台照图摆，熔炉发电机也在里面。",
      "中心一格是红色晶体。",
      "上半拼好，下半还差八台。"]),
    ("netherstar", qid(Q3, 9), qid(T3, 9), ["culinary"], 0.0, 0.0,
     "extrautilitiesreborn:netherstar_generator", 1, "",
     "下界之星发电机", "一颗星换电",
     ["下界之星当燃料，一次很猛。",
      "凋灵打一次，够烧一阵。"]),
    ("overclocked", qid(Q3, 10), qid(T3, 10), ["netherstar"], 0.0, 0.0,
     "extrautilitiesreborn:overclocked_generator", 1, "",
     "超频发电机", "烧油",
     ["燃料进去，超频烧得更快。",
      "油线的燃油与柴油都能喂。"]),
    ("pink", qid(Q3, 11), qid(T3, 11), ["overclocked"], 0.0, 0.0,
     "extrautilitiesreborn:pink_generator", 1, "",
     "粉色发电机", "粉色就是燃料",
     ["粉色染料、粉色羊毛都吃。",
      "花田与染料线顺手就喂了。"]),
    ("potion", qid(Q3, 12), qid(T3, 12), ["pink"], 0.0, 0.0,
     "extrautilitiesreborn:potion_generator", 1, "",
     "药水发电机", "药水换电",
     ["一瓶药水进去，出来的是电。",
      "酿造线剩下的边角料有去处。"]),
    ("slimey", qid(Q3, 13), qid(T3, 13), ["potion"], 0.0, 0.0,
     "extrautilitiesreborn:slimey_generator", 1, "",
     "黏液发电机", "黏液球换电",
     ["黏液球与黏液块都能烧。",
      "史莱姆农场顺手供它。"]),
    ("survival", qid(Q3, 14), qid(T3, 14), ["slimey"], 0.0, 0.0,
     "extrautilitiesreborn:survival_generator", 1, "",
     "生存发电机", "最穷的一台",
     ["一块煤一滴电，几乎白送。",
      "电断了先拿它顶着。"]),
    ("redstone_gen", qid(Q3, 15), qid(T3, 15), ["survival"], 0.0, 0.0,
     "extrautilitiesreborn:redstone_generator", 1, "",
     "红石发电机", "红石就是燃料",
     ["红石粉直接烧。",
      "红石线多出来的全倒这里。"]),
    ("magma_gen", qid(Q3, 16), qid(T3, 16), ["redstone_gen"], 0.0, 0.0,
     "extrautilitiesreborn:magma_generator", 1, "",
     "岩浆发电机", "一桶岩浆",
     ["岩浆桶进去，电出来。",
      "熔岩工厂能一直供。"]),
    ("bottom", qid(Q3, 17), qid(T3, 17), ["magma_gen"], 0.0, 0.0,
     "extrautilitiesreborn:rainbow_generator_bottom", 1, "",
     "下半：八台拼一块",
     "中心还是红色晶体",
     ["下半要八台，摆法与上半一样。",
      "中心一格也是红色晶体。",
      "别把上下半摆反。"]),
    ("rainbow", qid(Q3, 18), qid(T3, 18), ["top", "bottom"], 0.0, 0.0,
     "extrautilitiesreborn:rainbow_generator", 1, "hexagon",
     "彩虹发电机", "毕业支线",
     ["上下半合成一台彩虹发电机。",
      "周围接十六台发电机，全部绑上。",
      "十六口燃料同时喂，它才转。"]),
]

CHAPTER_CELLS = {
    "5f1e0000000000a1": EXU_CELLS,
    "5f2a0000000000a1": AA_CELLS,
    "5f3a0000000000a1": RAINBOW_CELLS,
}
