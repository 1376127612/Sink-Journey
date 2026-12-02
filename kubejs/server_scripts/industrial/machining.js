// ============================================================
// 精密加工 —— 结构、控制器与首批配方（server）
// ------------------------------------------------------------
// 机器注册见 startup_scripts/industrial/machining_machines.js，
// 零件与半成品见 startup_scripts/industrial/machining_items.js。
// 设计说明：kubejs/docs/PRECISION_MACHINING.md
//
// 四台机器，一种骨架（3×3×4，热处理 3×3×3）：
//   y0  XXX      C = 控制器（南墙中层）
//       XXX
//       XCX
//   y1  XFX      F = 切削液 / 磨削液 / 气氛（北墙）
//       IXJ      I = 物品输入（西墙）  J = 物品输出（东墙）
//       XXX
//   y2  XXX      E = 能量输入（南墙）
//       XXX
//       XEX
//   y3  XXX
//       XXX
//       XXX
//
// 刀具族不占槽位，走**配方池**：MMCR 的等级槽是 priority >= 要求，
// 挡不住"金刚石刀满足钢的配方"，所以互斥只能靠池子分开（§3.6）。
// 卡盘 / 砂轮等级方块留到 P3，与内件一起注册。
// ============================================================

MMCREvents.server(event => {
    const api = event.getAPI()

    // 一件一模一样的骨架，只换 id / 机壳 / 内件槽
    //   S = 内件槽（车/铣装卡盘，磨装砂轮）
    const registerBench = (id, casing, levelType) => {
        var structureId = 'sinkjourney:' + id
        var layers = [
            ['XXX', 'XXX', 'XCX'],
            ['XFX', 'IXJ', 'XXX'],
            ['XXX', 'XSX', 'XEX'],
            ['XXX', 'XXX', 'XXX']
        ]

        try {
            var built = event.createStructure(structureId)
            for (var li = 0; li < layers.length; li++) built.pattern(layers[li])
            built
                .set('X', api.block(casing))
                .set('I', 'mmcr:item_input_bus_basic')
                .set('J', 'mmcr:item_output_bus_basic')
                .set('F', 'mmcr:fluid_input_hatch_basic')
                .set('E', 'mmcr:energy_input_hatch_reinforced')
                .set('S', api.levelSlot(levelType))
                .controller('C')
                .build()
        } catch (err) {
            console.warn('[加工] 结构 ' + structureId + ' 本次没有重新注册（同一会话里已注册过，重启生效）：' + err)
        }
    }

    registerBench('lathe', 'industrialupgrade:baseblockalloy/stainless_steel', 'sinkjourney:workholding')
    registerBench('milling_machine', 'industrialupgrade:baseblockalloy/stainless_steel', 'sinkjourney:workholding')
    registerBench('surface_grinder', 'industrialupgrade:blockresource/steel_block', 'sinkjourney:abrasive')

    // ---- 热处理炉 3×3×3：多一路废气/回水出口 ----
    try {
        var ht = event.createStructure('sinkjourney:heat_treatment_furnace')
        ht.pattern(['XXX', 'XXX', 'XCX'])
        ht.pattern(['XFX', 'IXJ', 'XGX'])
        // 炉顶中间换成热源内件槽：热处理是这台机器唯一的判定面，档位就是炉温上限
        ht.pattern(['XEX', 'XXX', 'XHX'])
        ht
            .set('X', api.block('industrialupgrade:baseblockalloy1/molybdenum_steel'))
            .set('I', 'mmcr:item_input_bus_basic')
            .set('J', 'mmcr:item_output_bus_basic')
            .set('F', 'mmcr:fluid_input_hatch_basic')
            .set('G', 'mmcr:fluid_output_hatch_basic')
            .set('E', 'mmcr:energy_input_hatch_reinforced')
            .set('H', api.levelSlot('sinkjourney:heat_source'))
            .controller('C')
            .build()
    } catch (err) {
        console.warn('[加工] 热处理炉结构本次没有重新注册：' + err)
    }

    // ---- 加工中心 5×5×5：后期，一次装夹 ----
    try {
        var mc = event.createStructure('sinkjourney:machining_center')
        mc.pattern(['XXXXX', 'XXXXX', 'XXCXX', 'XXXXX', 'XXXXX'])
        mc.pattern(['XXFXX', 'X   X', 'I   J', 'X   X', 'XXWXX'])
        mc.pattern(['XXXXX', 'X   X', 'X   X', 'X   X', 'XXXXX'])
        mc.pattern(['XXXXX', 'X   X', 'X   X', 'X   X', 'XXAXX'])
        mc.pattern(['XXXXX', 'XXXXX', 'XXEXX', 'XXXXX', 'XXXXX'])
        mc
            .set('X', api.block('industrialupgrade:baseblockingot/titanium'))
            .set('I', 'mmcr:item_input_bus_perfect')
            .set('J', 'mmcr:item_output_bus_perfect')
            .set('F', 'mmcr:fluid_input_hatch_perfect')
            .set('E', 'mmcr:energy_input_hatch_ludicrous')
            .set('W', api.levelSlot('sinkjourney:workholding'))
            .set('A', api.levelSlot('sinkjourney:abrasive'))
            .controller('C')
            .build()
    } catch (err) {
        console.warn('[加工] 加工中心结构本次没有重新注册：' + err)
    }

    console.info('[加工] 四台机器结构已注册（车/铣/磨 3×3×4，热处理 3×3×3）')
})

ServerEvents.recipes(event => {
    // ---- 控制器：八块本档机壳 + 四块本档板 + 一枚精密构件组 ----
    const CONTROLLERS = [
        ['lathe', 'industrialupgrade:baseblockalloy/stainless_steel', { tag: 'c:plates/steel' }],
        ['milling_machine', 'industrialupgrade:baseblockalloy/stainless_steel', { tag: 'c:plates/steel' }],
        ['surface_grinder', 'industrialupgrade:blockresource/steel_block', { tag: 'c:plates/steel' }],
        ['heat_treatment_furnace', 'industrialupgrade:baseblockalloy1/molybdenum_steel', { item: 'industrialupgrade:itemplates/nickel_plate' }]
    ]

    for (const [id, casing, plate] of CONTROLLERS) {
        event.shaped('mmcr:' + id + '_controller', [
            'PCP',
            'CSC',
            'PCP'
        ], {
            P: casing,
            C: plate,
            S: 'kubejs:precision_component_group'
        }).id('kubejs:machining/' + id + '_controller')
    }

    // ---- 加工中心控制器：钛壳 + 因科镍板 + 精密构件组 + 两套轴承 ----
    event.shaped('mmcr:machining_center_controller', [
        'PCP',
        'BSB',
        'PCP'
    ], {
        P: 'industrialupgrade:baseblockingot/titanium',
        C: 'industrialupgrade:baseblockalloy/inconel',
        B: 'kubejs:bearing_set',
        S: 'kubejs:precision_component_group'
    }).id('kubejs:machining/machining_center_controller')

    // ---- 配方助手（必须写在所有配方之前：Rhino 会把声明提升，赋值仍按书写顺序） ----
    const itemIn = (item, count) => ({ type: 'minecraft:item', io: 'input', item: { item: item }, count: count })
    const tagIn = (tag, count) => ({ type: 'minecraft:item', io: 'input', item: { tag: tag }, count: count })
    const itemOut = (item, count) => ({ type: 'minecraft:item', io: 'output', stack: { id: item, count: count } })
    const fluidIn = (fluid, amount) => ({ type: 'minecraft:fluid', io: 'input', fluid: { fluid: fluid }, amount: amount })
    const fluidOut = (fluid, amount) => ({ type: 'minecraft:fluid', io: 'output', stack: { id: fluid, amount: amount } })
    const fe = (perTick) => ({ type: 'neoforge:energy', io: 'input', fe_per_tick: perTick })

    // ---- 温度门槛（℃ → 热源档）----
    // 热处理炉的炉顶放热源内件，槽里的档位就是炉温上限；配方写现实温度。
    // 这张表与 heat/HeatTiers.java、industrial/heat_sources.js 同源，
    // kubejs/tools/lint_temperature.py 会逐项核对。
    const HEAT_SOURCES = [
        ['insulation', 0],
        ['ceramic', 1500],
        ['graphite', 2000],
        ['molybdenum', 3000],
        ['tungsten', 4000],
        ['plasma', 6000]
    ]

    // 能跑到这个温度的最低热源档
    const heat = celsius => {
        for (var hi = 0; hi < HEAT_SOURCES.length; hi++) {
            if (HEAT_SOURCES[hi][1] >= celsius) {
                return {
                    type: 'mmcr:level', io: 'input',
                    level_type: 'sinkjourney:heat_source',
                    level: 'sinkjourney:heat_source_' + HEAT_SOURCES[hi][0]
                }
            }
        }
        throw new Error('配方温度 ' + celsius + ' ℃ 超过全包上限 6000 ℃')
    }

    const add = (id, pool, tick, requirements) => {
        event.custom({
            type: 'mmcr:machine_recipe',
            recipe_pool: 'sinkjourney:' + pool,
            tick_time: tick,
            requirements: requirements
        }).id('kubejs:machining/' + id)
    }

    // 切削 / 磨削液不再直接吃原水：水基乳化液要用软化水配（硬水里的钙镁会把乳化剂打散），
    // 配法在 server_scripts/industrial/water_treatment.js 的 water/cutting_fluid。
    const COOLING = 'kubejs:cutting_fluid'
    const OIL = 'industrialupgrade:iufluidindustrialoil'
    const COOLANT = 'industrialupgrade:iufluidcoolant'

    // ---- 加工中心：一次装夹，把三道工序合成一道（更快，但不省料） ----
    add('mc/precision_part', 'mc_superalloy', 600, [
        itemIn('industrialupgrade:baseblockalloy/inconel', 1),
        fluidIn(COOLANT, 1500),
        itemOut('kubejs:machined_precision_part', 1),
        fe(1024)
    ])
    add('mc/turbine_blade', 'mc_superalloy', 300, [
        itemIn('kubejs:blade_hardened', 1),
        fluidIn(OIL, 600),
        itemOut('kubejs:turbine_blade', 1),
        fe(1024)
    ])
    add('mc/bearing_set', 'mc_hardened', 220, [
        itemIn('kubejs:bearing_race_hardened', 4),
        fluidIn(OIL, 400),
        itemOut('kubejs:bearing_set', 2),
        fe(768)
    ])
    add('mc/gauge', 'mc_hardened', 200, [
        itemIn('kubejs:gauge_hardened', 1),
        fluidIn(OIL, 400),
        itemOut('kubejs:gauge', 2),
        fe(768)
    ])
    add('mc/shaft', 'mc_hardened', 140, [
        itemIn('kubejs:shaft_hardened', 1),
        fluidIn(COOLING, 300),
        itemOut('kubejs:shaft', 1),
        fe(640)
    ])
    add('mc/carbide_gauge', 'mc_carbide', 200, [
        itemIn('industrialupgrade:crafting_elements/crafting_480_element', 2),
        fluidIn(COOLING, 400),
        itemOut('kubejs:gauge', 1),
        fe(896)
    ])

    // ---- 车床：回转体 ----
    // 硬质合金池：钢、不锈钢、铪/锆（控制棒）、轴承钢
    add('lathe/shaft_blank', 'lathe_carbide', 120, [
        itemIn('industrialupgrade:blockresource/steel_block', 1),
        fluidIn(COOLING, 200),
        itemOut('kubejs:shaft_blank', 2),
        fe(128)
    ])
    add('lathe/flange_blank', 'lathe_carbide', 140, [
        itemIn('industrialupgrade:baseblockalloy/stainless_steel', 1),
        fluidIn(COOLING, 200),
        itemOut('kubejs:flange_blank', 2),
        fe(128)
    ])
    add('lathe/bearing_race_blank', 'lathe_carbide', 160, [
        itemIn('industrialupgrade:blockresource/steel_block', 1),
        fluidIn(OIL, 250),
        itemOut('kubejs:bearing_race_blank', 4),
        fe(160)
    ])
    add('lathe/control_rod_blank', 'lathe_carbide', 200, [
        itemIn('industrialupgrade:baseblockingot2/hafnium', 1),
        fluidIn(COOLANT, 500),
        itemOut('kubejs:control_rod_blank', 2),
        fe(160)
    ])

    // 高速钢池：只吃软的铜铝（硬的啃不动）
    add('lathe/bronze_fitting', 'lathe_hss', 100, [
        itemIn('industrialupgrade:blockresource/bronze_block', 1),
        fluidIn(COOLING, 150),
        itemOut('kubejs:flange_blank', 2),
        fe(96)
    ])

    // ---- 铣床：平面、型腔、型面 ----
    add('mill/housing_blank', 'mill_hss', 160, [
        tagIn('c:plates/steel', 4),
        fluidIn(COOLING, 200),
        itemOut('kubejs:housing_blank', 1),
        fe(192)
    ])
    add('mill/blade_blank_titanium', 'mill_carbide', 240, [
        itemIn('industrialupgrade:baseblockingot/titanium', 2),
        fluidIn(COOLANT, 1000),
        itemOut('kubejs:blade_blank', 1),
        fe(320)
    ])
    add('mill/blade_blank_inconel', 'mill_carbide', 300, [
        itemIn('industrialupgrade:baseblockalloy/inconel', 1),
        fluidIn(COOLANT, 1000),
        itemOut('kubejs:blade_blank', 1),
        fe(384)
    ])
    add('mill/flange_drill', 'mill_carbide', 120, [
        itemIn('kubejs:flange_blank', 1),
        itemOut('kubejs:flange', 1),
        fe(160)
    ])

    // ---- 热处理炉：四道工序 ----
    // 去应力：焊接机架（粗铣后）
    add('ht/stress_relief', 'ht_stress_relief', 400, [
        heat(600),
        itemIn('kubejs:housing_blank', 1),
        fluidIn('industrialupgrade:iufluidnitrogen', 1000),
        itemOut('kubejs:housing', 1),
        fe(512)
    ])
    // 调质：轴、叶片、轴承圈
    add('ht/quench_shaft', 'ht_quench_temper', 600, [
        heat(850),
        itemIn('kubejs:shaft_blank', 1),
        fluidIn(OIL, 500),
        itemOut('kubejs:shaft_hardened', 1),
        fe(512)
    ])
    add('ht/quench_blade', 'ht_quench_temper', 600, [
        heat(850),
        itemIn('kubejs:blade_blank', 1),
        fluidIn(OIL, 500),
        itemOut('kubejs:blade_hardened', 1),
        fe(512)
    ])
    add('ht/quench_race', 'ht_quench_temper', 600, [
        heat(850),
        itemIn('kubejs:bearing_race_blank', 4),
        fluidIn(OIL, 750),
        itemOut('kubejs:bearing_race_hardened', 4),
        fe(512)
    ])
    // 渗碳：导轨
    add('ht/carburize_rail', 'ht_carburize', 900, [
        heat(930),
        itemIn('industrialupgrade:blockresource/steel_block', 1),
        fluidIn('industrialupgrade:iufluidmethanol', 1000),
        itemOut('kubejs:rail_hardened', 2),
        fe(512)
    ])
    // 氮化：量规（变形极小，磨量 0.05 mm）
    add('ht/nitride_gauge', 'ht_nitride', 900, [
        heat(560),
        itemIn('industrialupgrade:blockresource/steel_block', 1),
        fluidIn('industrialupgrade:iufluidnitrogenhydride', 1000),
        itemOut('kubejs:gauge_hardened', 2),
        fe(512)
    ])

    // ---- 磨床：只吃淬硬件 ----
    // 白刚玉：磨钢轴与导轨
    add('grind/shaft', 'grind_corundum', 240, [
        itemIn('kubejs:shaft_hardened', 1),
        fluidIn(COOLING, 300),
        itemOut('kubejs:shaft', 1),
        fe(256)
    ])
    add('grind/guide_rail', 'grind_corundum', 300, [
        itemIn('kubejs:rail_hardened', 1),
        fluidIn(COOLING, 300),
        itemOut('kubejs:guide_rail', 1),
        fe(256)
    ])
    add('grind/control_rod', 'grind_corundum', 240, [
        itemIn('kubejs:control_rod_blank', 1),
        fluidIn(COOLANT, 500),
        itemOut('kubejs:control_rod', 1),
        fe(256)
    ])
    // CBN：磨淬硬钢（轴承圈、量规）与高温合金（叶片）
    add('grind/bearing_set', 'grind_cbn', 300, [
        itemIn('kubejs:bearing_race_hardened', 4),
        fluidIn(OIL, 400),
        itemOut('kubejs:bearing_set', 1),
        fe(320)
    ])
    add('grind/turbine_blade', 'grind_cbn', 480, [
        itemIn('kubejs:blade_hardened', 1),
        fluidIn(OIL, 600),
        itemOut('kubejs:turbine_blade', 1),
        fe(320)
    ])
    add('grind/gauge', 'grind_cbn', 300, [
        itemIn('kubejs:gauge_hardened', 1),
        fluidIn(OIL, 400),
        itemOut('kubejs:gauge', 1),
        fe(320)
    ])
    // 金刚石：磨硬质合金（碳化钨量规块）；金刚石不能碰钢
    add('grind/carbide_gauge', 'grind_diamond', 360, [
        itemIn('industrialupgrade:crafting_elements/crafting_480_element', 2),
        fluidIn(COOLING, 400),
        itemOut('kubejs:gauge', 1),
        fe(384)
    ])

    console.info('[加工] 配方已注册：车 5 / 铣 4 / 热处理 6 / 磨 7 / 加工中心 6')
})
