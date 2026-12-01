// ============================================================
// 核燃料线 —— 湿法与氟化（server）
// ------------------------------------------------------------
// 设计说明：kubejs/docs/NUCLEAR_LINE.md §6.1（P6）
//
//   ① 浸出   六档釜 · 浸出池     碎铀 2 + 硫酸 1000 + 水 500 → 黄饼 2 + 尾矿浆 500
//   ② 制 HF  通用反应器 · 流化床  萤石粉 1 + 硫酸 1000        → 氢氟酸 2000
//   ③ 氟化   通用反应器 · 流化床  黄饼 1 + 氢氟酸 1000 + 氟 500 → UF6 1000
//   ④ 浓缩   NC 离心机            由 data/nuclearcraftneohaul/recipe/centrifuge/uf6_enrich.json 定义
//   ⑤ 还原   通用反应器 · 流化床  低浓 UF6 1000 + 氢 1500     → 低浓铀 2 + 氢氟酸 1200
//
// 一级离心只给低浓铀（3.5%）；高浓铀要二级级联，留给 P6b 和钚一起做。
// 铀矿本身不新增：碎铀来自主线选矿，萤石来自 NC 的萤石粉（本包萤石只此一家）。
// ============================================================

ServerEvents.recipes(event => {
    const itemIn = (item, count) => ({ type: 'minecraft:item', io: 'input', item: { item: item }, count: count })
    const tagIn = (tag, count) => ({ type: 'minecraft:item', io: 'input', item: { tag: tag }, count: count })
    const itemOut = (item, count) => ({ type: 'minecraft:item', io: 'output', stack: { id: item, count: count } })
    const fluidIn = (fluid, amount) => ({ type: 'minecraft:fluid', io: 'input', fluid: { fluid: fluid }, amount: amount })
    const fluidOut = (fluid, amount) => ({ type: 'minecraft:fluid', io: 'output', stack: { id: fluid, amount: amount } })
    const fe = (perTick) => ({ type: 'neoforge:energy', io: 'input', fe_per_tick: perTick })

    const add = (id, pool, tick, requirements) => {
        event.custom({
            type: 'mmcr:machine_recipe',
            recipe_pool: 'sinkjourney:' + pool,
            tick_time: tick,
            requirements: requirements
        }).id('kubejs:nuclear_fuel/' + id)
    }

    const SULFURIC = 'industrialupgrade:iufluidsulfuricacid'
    const FLUORINE = 'industrialupgrade:iufluidfluor'
    const HYDROGEN = 'industrialupgrade:iufluidhydrogen'
    const TAILINGS = 'kubejs:tailings_slurry'
    const NITRIC = 'industrialupgrade:iufluidnitricacid'

    // ① 浸出：碎铀 + 硫酸，两段逆流洗涤压成一步；尾矿浆接现有选矿尾矿池
    add('leach_yellowcake', 'chemical_reactor_leach', 240, [
        itemIn('industrialupgrade:crushed/uranium', 2),
        fluidIn(SULFURIC, 1000),
        fluidIn('minecraft:water', 500),
        itemOut('kubejs:yellowcake', 2),
        fluidOut(TAILINGS, 500),
        fe(96)
    ])

    // ② 制 HF：CaF2 + H2SO4 → CaSO4 + 2HF，石膏走渣（不建新物品）
    add('hydrofluoric_acid', 'reactor_fluidized', 200, [
        tagIn('c:dusts/fluorite', 1),
        fluidIn(SULFURIC, 1000),
        fluidOut('kubejs:hydrofluoric_acid', 2000),
        fe(128)
    ])

    // ③ 氟化：U3O8 → UF6，氟过量推动反应
    add('uf6_from_yellowcake', 'reactor_fluidized', 300, [
        itemIn('kubejs:yellowcake', 1),
        fluidIn('kubejs:hydrofluoric_acid', 1000),
        fluidIn(FLUORINE, 500),
        fluidOut('kubejs:uf6', 1000),
        fe(192)
    ])

    // ⑤ 还原：UF6 + H2 → U + 6HF（这里只记 2 份金属 + 回氢氟酸）
    add('reduce_low_enriched', 'reactor_fluidized', 260, [
        fluidIn('kubejs:uf6_le', 1000),
        fluidIn(HYDROGEN, 1500),
        itemOut('kubejs:uranium_low_enriched', 2),
        fluidOut('kubejs:hydrofluoric_acid', 1200),
        fe(160)
    ])


    // ⑤b 二级级联：低浓 → 高浓（20%+），再还原成高浓铀金属
    add('reduce_high_enriched', 'reactor_fluidized', 300, [
        fluidIn('kubejs:uf6_he', 1000),
        fluidIn(HYDROGEN, 1500),
        itemOut('kubejs:uranium_high_enriched', 1),
        fluidOut('kubejs:hydrofluoric_acid', 1200),
        fe(224)
    ])

    // ---- 芯块：氧化 / 氮化 / 合金，三步都在热处理炉的烧结池 ----
    // 现实里是"制粉 → 压制 → 烧结"，这里把制粉并进反应物（氧 / 氨 / 锆粉）。
    add('sinter_pellet_ox', 'ht_sinter', 600, [
        itemIn('kubejs:uranium_low_enriched', 2),
        fluidIn('industrialupgrade:iufluidoxygen', 500),
        itemOut('kubejs:pellet_ox', 4),
        fe(640)
    ])
    add('sinter_pellet_ni', 'ht_sinter', 600, [
        itemIn('kubejs:uranium_low_enriched', 2),
        fluidIn('industrialupgrade:iufluidnitrogenhydride', 500),
        itemOut('kubejs:pellet_ni', 4),
        fe(640)
    ])
    add('cast_pellet_za', 'ht_sinter', 480, [
        itemIn('kubejs:uranium_low_enriched', 2),
        itemIn('industrialupgrade:itemdust/zirconium_dust', 1),
        itemOut('kubejs:pellet_za', 4),
        fe(512)
    ])

    // ---- 包壳管：车床镗孔（Φ8×0.6 的 Zr-4 薄壁管，一根锭出四根） ----
    add('cladding_tube', 'lathe_carbide', 240, [
        itemIn('industrialupgrade:baseblockingot2/zirconium', 1),
        fluidIn('industrialupgrade:iufluidcoolant', 500),
        itemOut('kubejs:cladding_tube', 4),
        fe(192)
    ])

    // ---- 燃料棒：装配线片 1 芯块 ×8 + 片 2 包壳 ×1 ----
    const rod = (id, pellet, output) => {
        event.custom({
            type: 'mmcr:machine_recipe',
            recipe_pool: 'sinkjourney:assembly_line_fuel',
            tick_time: 200,
            requirements: [
                { type: 'sinkjourneycore:slice_item', slice: 1, item: { item: pellet }, count: 8 },
                { type: 'sinkjourneycore:slice_item', slice: 2, item: { item: 'kubejs:cladding_tube' }, count: 1 },
                { type: 'minecraft:item', io: 'output', stack: { id: output, count: 1 } },
                fe(256)
            ]
        }).id('kubejs:nuclear_fuel/rod_' + id)
    }

    rod('ox', 'kubejs:pellet_ox', 'kubejs:fuel_rod_ox')
    rod('ni', 'kubejs:pellet_ni', 'kubejs:fuel_rod_ni')
    rod('za', 'kubejs:pellet_za', 'kubejs:fuel_rod_za')

    // ---- NC 燃料件：低浓铀那一族改吃自己的燃料棒，其余仍走 NC 默认（等各自的同位素链） ----
    const FUELS = [
        ['leu_235_ox', 'kubejs:fuel_rod_ox'],
        ['leu_235_ni', 'kubejs:fuel_rod_ni'],
        ['leu_235_za', 'kubejs:fuel_rod_za']
    ]
    for (const [fuel, rodItem] of FUELS) {
        event.remove({ output: 'nuclearcraftneohaul:' + fuel })
        event.shaped(Item.of('nuclearcraftneohaul:' + fuel, 1), ['R'], { R: rodItem })
            .id('kubejs:nuclear_fuel/item_' + fuel)
    }


    // ================= 钍基链（P6c） =================
    // 钍的来源有两条：稀土线的铁钍渣（`RARE_EARTH_LINE` 的副产）与钍矿粉。
    // 现实里是硝酸溶解 → TBP 萃取 → 草酸沉淀 → 煅烧 → 压片烧结，这里压成"硝酸钍一步"。
    add('thorium_nitrate_residue', 'chemical_reactor_leach', 260, [
        itemIn('kubejs:iron_thorium_residue', 1),
        fluidIn(NITRIC, 1000),
        fluidIn('minecraft:water', 500),
        fluidOut('kubejs:thorium_nitrate', 1000),
        fluidOut(TAILINGS, 250),
        fe(112)
    ])
    add('thorium_nitrate_ore', 'chemical_reactor_leach', 240, [
        itemIn('nuclearcraftneohaul:thorium_dust', 1),
        fluidIn(NITRIC, 1000),
        fluidOut('kubejs:thorium_nitrate', 1000),
        fe(112)
    ])

    // 烧结：硝酸钍 + 氧 → ThO2 芯块（煅烧与烧结压成一步）
    add('sinter_pellet_th', 'ht_sinter', 600, [
        fluidIn('kubejs:thorium_nitrate', 1000),
        fluidIn('industrialupgrade:iufluidoxygen', 300),
        itemOut('kubejs:pellet_th', 4),
        fe(640)
    ])

    // 装棒：钍基
    rod('th', 'kubejs:pellet_th', 'kubejs:fuel_rod_th')

    // 后处理：乏钍棒 → 硝酸溶解 → U-233（钍链自己长出来的燃料）
    add('recover_u233', 'chemical_reactor_leach', 400, [
        itemIn('nuclearcraftneohaul:depleted_tbu_ox', 2),
        fluidIn(NITRIC, 1000),
        itemOut('nuclearcraftneohaul:uranium_233', 1),
        fluidOut(TAILINGS, 500),
        fe(160)
    ])

    // U-233 芯块与棒
    add('sinter_pellet_u233', 'ht_sinter', 600, [
        itemIn('nuclearcraftneohaul:uranium_233', 2),
        fluidIn('industrialupgrade:iufluidoxygen', 300),
        itemOut('kubejs:pellet_u233', 4),
        fe(640)
    ])
    rod('u233', 'kubejs:pellet_u233', 'kubejs:fuel_rod_u233')

    // 钍基与 U-233 两族的燃料件换成本包的棒（原配方删掉）
    const TH_FUELS = [
        ['tbu_ox', 'kubejs:fuel_rod_th'],
        ['tbu_ni', 'kubejs:fuel_rod_th'],
        ['tbu_za', 'kubejs:fuel_rod_th'],
        ['leu_233_ox', 'kubejs:fuel_rod_u233'],
        ['leu_233_ni', 'kubejs:fuel_rod_u233'],
        ['leu_233_za', 'kubejs:fuel_rod_u233']
    ]
    for (const [fuel, rodItem] of TH_FUELS) {
        event.remove({ output: 'nuclearcraftneohaul:' + fuel })
        event.shaped(Item.of('nuclearcraftneohaul:' + fuel, 1), ['R'], { R: rodItem })
            .id('kubejs:nuclear_fuel/item_' + fuel)
    }


    // ================= 第二代：钚与 MOX（P6d） =================
    // 钚只从乏燃料里来：低浓铀乏燃料 + 硝酸溶解 → 钚（这里不细分同位素，按 Pu-239 记）。
    add('reprocess_plutonium', 'chemical_reactor_leach', 420, [
        itemIn('nuclearcraftneohaul:depleted_leu_235_ox', 2),
        fluidIn(NITRIC, 1000),
        itemOut('nuclearcraftneohaul:plutonium_239', 1),
        fluidOut(TAILINGS, 500),
        fe(192)
    ])

    add('sinter_pellet_heu', 'ht_sinter', 600, [
        itemIn('kubejs:uranium_high_enriched', 2),
        fluidIn('industrialupgrade:iufluidoxygen', 300),
        itemOut('kubejs:pellet_heu', 4),
        fe(640)
    ])
    add('sinter_pellet_pu', 'ht_sinter', 600, [
        itemIn('nuclearcraftneohaul:plutonium_239', 2),
        fluidIn('industrialupgrade:iufluidoxygen', 300),
        itemOut('kubejs:pellet_pu', 4),
        fe(640)
    ])
    // MOX：钚芯块 + 铀芯块混烧，这是"不新开矿的第二代燃料"在配方上的样子
    add('sinter_pellet_mox', 'ht_sinter', 720, [
        itemIn('kubejs:pellet_pu', 2),
        itemIn('kubejs:pellet_ox', 2),
        itemOut('kubejs:pellet_mox', 4),
        fe(768)
    ])

    rod('heu', 'kubejs:pellet_heu', 'kubejs:fuel_rod_heu')
    rod('pu', 'kubejs:pellet_pu', 'kubejs:fuel_rod_pu')
    rod('mox', 'kubejs:pellet_mox', 'kubejs:fuel_rod_mox')

    // 第二代八族：高浓铀、钚、MOX
    const GEN2 = [
        ['heu_235', 'kubejs:fuel_rod_heu'],
        ['heu_233', 'kubejs:fuel_rod_u233'],
        ['lep_239', 'kubejs:fuel_rod_pu'],
        ['lep_241', 'kubejs:fuel_rod_pu'],
        ['hep_239', 'kubejs:fuel_rod_pu'],
        ['hep_241', 'kubejs:fuel_rod_pu'],
        ['mix_239', 'kubejs:fuel_rod_mox'],
        ['mix_241', 'kubejs:fuel_rod_mox']
    ]
    const FORMS = ['ox', 'ni', 'za']
    for (const [family, rodItem] of GEN2) {
        for (const form of FORMS) {
            var fuelId = family + '_' + form
            event.remove({ output: 'nuclearcraftneohaul:' + fuelId })
            event.shaped(Item.of('nuclearcraftneohaul:' + fuelId, 1), ['R'], { R: rodItem })
                .id('kubejs:nuclear_fuel/item_' + fuelId)
        }
    }

    console.info('[核电] 燃料线配方已注册：浸出 / 制 HF / 氟化 / 还原 / 二级级联 / 芯块 / 包壳 / 燃料棒（低浓 / 钍基 / U-233 / 高浓 / 钚 / MOX 共五类棒、十一族已接）')
})
