// ============================================================
// 水晶晶簇：分档给的可再生矿源（照 DJ2 神秘农业的手法）
// ------------------------------------------------------------
// 这个模组的母岩（budding）是固定的十几种，不是任意材质，所以这条支线只做
// 「给几种关键矿可再生」，不假装能种钨和铍。
//
// DJ2 的种子链长这样：每档 = 上一档的种子 + 本档真实材料，合成站换一个模组；
// 所以没采过的东西种不出来，跳档也不可能。这里把"换模组"换成"换系统"：
//
//   C1 铜铁锌金        样本 ×8 + 粗糙地元素宝石        （地元素）
//   C2 石英红石青金石  样本 ×4 + 粗糙火元素宝石 + 一块 C1 母岩（火元素）
//   C3 绿宝石钻石      样本 ×4 + 粗糙气元素宝石 + 一块 C2 母岩（气元素）
//   C4 fluix / 回响    样本 ×4 + 粗糙水元素宝石 + 一块 C3 母岩（水元素）
//   C5 远古残骸        样本 ×4 + 至纯元素球 + 一块 C4 母岩（四元素同灌）
//
// 元素工艺（ElementalCraft）是这条线的前置，章在「物质基础」；
// 所以晶簇不再是电力时代的产物，而是四元素第一次同框之后才有的事。
//
// 三条硬规矩（写进任务文案，也写在这里）：
//   1. 母岩种子只能来一次：真实样本消耗掉，所以它不替代采矿；
//   2. 每档要上一档的母岩做模板，模板也消耗掉，所以跳不了档；
//   3. 晶簇出的是原矿/碎矿，收率低于浮选线，只解决"这颗星太远"。
//
// 模板是**具体某一块母岩**（不是"任选一种"）：KubeJS 的 Ingredient.of 不接受
// 数组形式的多选，而给每种材料各写一条"任选"配方会把配方表撑成三倍。
// 一块指定模板 + 表内任意样本，已经够表达"要先有上一档"。
// ============================================================

ServerEvents.recipes(event => {
    const CR = 'create_crystal_industry:'

    // ---- C1：四种基础矿，各自一份母岩 ----
    // 催生器在配方里出现一次，等于"这条线要先有电"。
    const T1 = [
        ['raw_copper_budding', 'c:raw_materials/copper'],
        ['raw_iron_budding', 'c:raw_materials/iron'],
        ['raw_zinc_budding', 'c:raw_materials/zinc'],
        ['raw_gold_budding', 'c:raw_materials/gold']
    ]

    T1.forEach(([out, tag]) => {
        event.shaped(Item.of(CR + out), ['SSS', 'SAS', 'SSS'], {
            S: { tag: tag },
            A: { item: 'elementalcraft:crude_earth_gem' }
        }).id('kubejs:crystal_line/' + out)
    })

    // ---- C2 ~ C5：上一档母岩 + 样本 + 本档系统件 ----
    const tiers = [
        {
            key: 'c2',
            template: 'raw_iron_budding',
            samples: [
                ['quartz_budding', 'c:gems/quartz'],
                ['redstone_budding', 'minecraft:redstone'],
                ['lapis_budding', 'c:gems/lapis']
            ],
            system: 'elementalcraft:crude_fire_gem',
            systemName: '粗糙火元素宝石'
        },
        {
            key: 'c3',
            template: 'quartz_budding',
            samples: [
                ['emerald_budding', 'c:gems/emerald'],
                ['diamond_budding', 'c:gems/diamond']
            ],
            system: 'elementalcraft:crude_air_gem',
            systemName: '粗糙气元素宝石'
        },
        {
            key: 'c4',
            template: 'diamond_budding',
            samples: [
                ['fluix_budding', 'ae2:fluix_crystal'],
                ['echo_budding', 'minecraft:echo_shard']
            ],
            system: 'elementalcraft:crude_water_gem',
            systemName: '粗糙水元素宝石'
        },
        {
            key: 'c5',
            template: 'fluix_budding',
            samples: [
                ['ancient_debris_budding', 'minecraft:ancient_debris']
            ],
            system: 'elementalcraft:pure_element_holder',
            systemName: '至纯元素球'
        }
    ]

    tiers.forEach(tier => {
        tier.samples.forEach(([out, tag]) => {
            event.shaped(Item.of(CR + out), ['SPS', 'STS', 'SPS'], {
                S: { tag: tag },
                P: { item: tier.system },
                T: { item: CR + tier.template }
            }).id('kubejs:crystal_line/' + out)
            console.info('[晶簇] ' + tier.key + ' ' + out + '：模板 ' + tier.template
                + ' + 样本 + ' + tier.systemName)
        })
    })
})
