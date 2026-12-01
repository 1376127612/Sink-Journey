// ============================================================
// 精密加工 —— 四台机床注册（startup）
// ------------------------------------------------------------
//   sinkjourney:lathe                    3×3×4  车床    回转体    并行 4
//   sinkjourney:milling_machine          3×3×4  铣床    平面/型腔  并行 2
//   sinkjourney:surface_grinder          3×3×4  磨床    淬硬面    并行 1
//   sinkjourney:heat_treatment_furnace   3×3×3  热处理炉 四道工序  并行 2
//
// 池子按**刀具族**开，不按机器开：MMCR 的等级槽是 `priority >= 要求`，
// 表达不了互斥（金刚石刀不能切钢），所以互斥只能靠池子分开。
// 见 kubejs/docs/PRECISION_MACHINING.md §3.6。
//
// 结构与配方在 server_scripts/industrial/machining.js（/reload 生效，P2 补）。
// 内件（刀具/卡盘/砂轮）在 P2 随专用方块一起注册，本文件只登记类型。
// 改完本文件必须**完全重启**。
// ============================================================

MMCREvents.startup(event => {
    const api = event.getAPI()

    // ---- 车床：四个刀具族 ----
    event.createMachine('sinkjourney:lathe')
        .displayNameKey('machine.sinkjourney.lathe')
        .recipePool(
            'sinkjourney:lathe_hss',
            'sinkjourney:lathe_carbide',
            'sinkjourney:lathe_ceramic',
            'sinkjourney:lathe_diamond'
        )
        .appearance('industrialupgrade:baseblockalloy/stainless_steel')
        .allowModifiers()
        .allowParallelism()
        .maxParallelAmount(4)
        .register()

    // ---- 铣床：四个刀具族 + 分度件 ----
    event.createMachine('sinkjourney:milling_machine')
        .displayNameKey('machine.sinkjourney.milling_machine')
        .recipePool(
            'sinkjourney:mill_hss',
            'sinkjourney:mill_carbide',
            'sinkjourney:mill_ceramic',
            'sinkjourney:mill_diamond'
        )
        .appearance('industrialupgrade:baseblockalloy/stainless_steel')
        .allowModifiers()
        .allowParallelism()
        .maxParallelAmount(2)
        .register()

    // ---- 磨床：只吃淬硬件，按磨料分四池 ----
    event.createMachine('sinkjourney:surface_grinder')
        .displayNameKey('machine.sinkjourney.surface_grinder')
        .recipePool(
            'sinkjourney:grind_corundum',
            'sinkjourney:grind_silicon_carbide',
            'sinkjourney:grind_diamond',
            'sinkjourney:grind_cbn'
        )
        .appearance('industrialupgrade:blockresource/steel_block')
        .allowModifiers()
        .allowParallelism()
        .maxParallelAmount(1)
        .register()

    // ---- 热处理炉：四道工序各自一池 ----
    event.createMachine('sinkjourney:heat_treatment_furnace')
        .displayNameKey('machine.sinkjourney.heat_treatment_furnace')
        .recipePool(
            'sinkjourney:ht_stress_relief',
            'sinkjourney:ht_quench_temper',
            'sinkjourney:ht_carburize',
            'sinkjourney:ht_nitride',
            'sinkjourney:ht_sinter'
        )
        .appearance('industrialupgrade:baseblockalloy1/molybdenum_steel')
        .allowModifiers()
        .allowParallelism()
        .maxParallelAmount(2)
        .register()

    // ---- 加工中心：后期，一台顶三台（一次装夹），并行 4 ----
    event.createMachine('sinkjourney:machining_center')
        .displayNameKey('machine.sinkjourney.machining_center')
        .recipePool(
            'sinkjourney:mc_superalloy',
            'sinkjourney:mc_hardened',
            'sinkjourney:mc_carbide'
        )
        .appearance('industrialupgrade:baseblockingot/titanium')
        .allowModifiers()
        .allowParallelism()
        .maxParallelAmount(4)
        .register()

    // ---- 内件类型 ----
    const LEVEL_TYPES = [
        ['tool', 'level.sinkjourney.tool'],
        ['workholding', 'level.sinkjourney.workholding'],
        ['abrasive', 'level.sinkjourney.abrasive']
    ]

    for (const [type, key] of LEVEL_TYPES) {
        event.createLevelType('sinkjourney:' + type)
            .displayNameKey(key)
            .register()
    }

    // ---- 内件等级 ----
    // [等级名, priority, 方块, 时长乘数, 能耗乘数, 并行加成]
    // 卡盘只影响装夹精度与时间；砂轮档越高越快也越费电。
    // 刀具不在这里：刀具族是配方池，等级槽表达不了互斥（见文档 §3.6）。
    const LEVELS = {
        workholding: [
            ['three_jaw', 0, 'kubejs:chuck_three_jaw', 1.00, 1.00, 0],
            ['four_jaw', 1, 'kubejs:chuck_four_jaw', 0.92, 0.95, 0],
            ['precision', 2, 'kubejs:chuck_precision', 0.85, 1.10, 1]
        ],
        abrasive: [
            ['corundum', 0, 'kubejs:wheel_corundum', 1.00, 1.00, 0],
            ['silicon_carbide', 1, 'kubejs:wheel_silicon_carbide', 0.95, 1.10, 0],
            ['cbn', 2, 'kubejs:wheel_cbn', 0.80, 1.25, 0],
            ['diamond', 3, 'kubejs:wheel_diamond', 0.85, 1.35, 0]
        ]
    }

    for (const type in LEVELS) {
        for (const [name, priority, state, duration, energy, parallel] of LEVELS[type]) {
            event.createLevel('sinkjourney:' + type + '_' + name)
                .type('sinkjourney:' + type)
                .priority(priority)
                .state(state)
                .modifier(api.modifierDefinition([
                    api.modifier('duration', 'input', duration, 'multiply', false),
                    api.modifier('energy', 'input', energy, 'multiply', false),
                    api.modifier('parallelism', 'machine', parallel, 'add', false)
                ]))
                .register()
        }
    }

    console.info('[加工] 车床 / 铣床 / 磨床 / 热处理炉已注册（刀具 4 族 + 磨料 4 池 + 热处理 4 池）')
})
