// ============================================================
// 水处理厂 —— 结构、控制器与配方（server）
// ------------------------------------------------------------
// 机器注册见 startup_scripts/industrial/water_machines.js，
// 物料见 startup_scripts/industrial/water_items.js，
// 设计说明：kubejs/docs/WATER_TREATMENT.md，衡算口径：kubejs/tools/gen_water_balance.py
//
// 九台共用一套 3×3×3 模板（混床多一层，装第三路进液）：
//
//   z0 北墙   y2 XQX   Q = 物品输出
//             y1 XPX   P = 物品输入（滤料 / 膜 / 晶圆）
//             y0 XEX   E = 能量输入
//   z1 侧墙   y2 XXX
//             y1 URG   U = 第二路进液（西墙）  R = 腔体  G = 第一路出液（东墙）
//             y0 FXH   F = 第一路进液（西墙）  H = 第二路出液（东墙）
//   z2 南墙   y1 XCX   C = 控制器
//
// 没用到的口自动退回机壳（下面的 slice() 干的活），所以预处理机不装物品输出总线、
// 混床不装物品总线也不会组不起来，玩家按 JEI 预览摆就行。
//
// 每台机器一个配方池，一轮 4000 mB：
//   预处理  原水 4000 → 过滤水 3800 + 反洗废水 200
//   软化    过滤水 4000 + 氯化钠 4 → 软化水 3880 + 再生废液 120
//   混床    过滤水 4000 + 盐酸 40 + 烧碱 40 → 去离子水 3500 + 再生废液 500
//   RO      软化水 4000 → 反渗透产水 3000 + 浓水 1000（75% 回收）
//   EDI     产水 4000 → 去离子水 3600 + 浓水 400
//   抛光    去离子水 4000 → 超纯水 3800 + 去离子水 200（抛光循环回水回 DI 罐）
//   蒸馏    反渗透产水 4000 + 蒸汽 1000 → 蒸馏水 3600 + 浓水 400（热法，去挥发物）
//   废水站  废液 / 反洗水 / 再生废液 / 浓水 → 中性排放水或过滤水 + 污泥
//
// 反渗透机组吃三样耗材：膜元件（0.2% 换新）、保安滤芯、阻垢剂；
// 其余各台的滤料、树脂、灯管、超滤组件都按 consume_chance 磨损，进料仓里必须有货。
// ============================================================

MMCREvents.server(event => {
    const api = event.getAPI()

    // 3×3×3：一层腔体
    const LAYOUT3 = [
        ['XEX', 'XPX', 'XQX'],
        ['FXH', 'URG', 'XXX'],
        ['XXX', 'XCX', 'XXX']
    ]

    // 3×3×4：两层腔体，西墙上层多一路进液（混床的盐酸 / 烧碱 + 进水）
    const LAYOUT4 = [
        ['XEX', 'XPX', 'XQX', 'XXX'],
        ['FXH', 'URG', 'XRX', 'WXX'],
        ['XXX', 'XRX', 'XRX', 'XXX'],
        ['XXX', 'XCX', 'XXX', 'XXX']
    ]

    // 这一台没用到的端口位退回机壳；pattern 只认写出来的符号
    const slice = (row, ports) => {
        var out = ''
        for (var i = 0; i < row.length; i++) {
            var ch = row[i]
            out += (ch === 'X' || ch === 'R' || ch === 'C' || ports[ch]) ? ch : 'X'
        }
        return out
    }

    // 每台单独 try：MMCR 0.1.7 同一次会话里不允许同一结构 id 注册第二次
    const register = (id, casing, ports, layout) => {
        try {
            var built = event.createStructure('sinkjourney:' + id)
            for (var z = 0; z < layout.length; z++) {
                var rows = []
                for (var r = 0; r < layout[z].length; r++) rows.push(slice(layout[z][r], ports))
                built.pattern(rows)
            }
            built.set('X', casing).set('R', api.air())
            for (var key in ports) built.set(key, ports[key])
            built.controller('C').build()
        } catch (err) {
            console.warn('[水处理] 结构 sinkjourney:' + id + ' 本次没有重新注册（同一会话里已注册过，重启生效）：' + err)
        }
    }

    const energy = (tier) => 'mmcr:energy_input_hatch' + (tier ? '_' + tier : '')
    const port = (kind, era) => 'mmcr:' + kind + '_' + era

    register('water_pretreat', 'industrialupgrade:blockresource/bronze_block', {
        E: energy('small'),
        P: port('item_input_bus', 'kinetic'),
        F: port('fluid_input_hatch', 'kinetic'),
        G: port('fluid_output_hatch', 'kinetic'),
        H: port('fluid_output_hatch', 'kinetic')
    }, LAYOUT3)

    register('water_softener', 'industrialupgrade:blockresource/steel_block', {
        E: energy(''),
        P: port('item_input_bus', 'steam'),
        F: port('fluid_input_hatch', 'steam'),
        G: port('fluid_output_hatch', 'steam'),
        H: port('fluid_output_hatch', 'steam')
    }, LAYOUT3)

    register('mixed_bed', 'industrialupgrade:blockresource/steel_block', {
        E: energy(''),
        P: port('item_input_bus', 'steam'),
        F: port('fluid_input_hatch', 'steam'),
        U: port('fluid_input_hatch', 'steam'),
        W: port('fluid_input_hatch', 'steam'),
        G: port('fluid_output_hatch', 'steam'),
        H: port('fluid_output_hatch', 'steam')
    }, LAYOUT4)

    register('ro_skid', 'industrialupgrade:baseblockalloy/stainless_steel', {
        E: energy('reinforced'),
        P: port('item_input_bus', 'basic'),
        F: port('fluid_input_hatch', 'basic'),
        G: port('fluid_output_hatch', 'basic'),
        H: port('fluid_output_hatch', 'basic')
    }, LAYOUT3)

    register('edi_stage', 'industrialupgrade:baseblockalloy/inconel', {
        E: energy('big'),
        P: port('item_input_bus', 'improved'),
        F: port('fluid_input_hatch', 'improved'),
        G: port('fluid_output_hatch', 'improved'),
        H: port('fluid_output_hatch', 'improved')
    }, LAYOUT3)

    register('upw_polish', 'industrialupgrade:baseblockingot/titanium', {
        E: energy('huge'),
        P: port('item_input_bus', 'advanced'),
        F: port('fluid_input_hatch', 'advanced'),
        G: port('fluid_output_hatch', 'advanced'),
        H: port('fluid_output_hatch', 'advanced')
    }, LAYOUT3)

    register('water_distiller', 'industrialupgrade:baseblockalloy/stainless_steel', {
        E: energy('big'),
        P: port('item_input_bus', 'basic'),
        F: port('fluid_input_hatch', 'basic'),
        U: port('fluid_input_hatch', 'basic'),
        G: port('fluid_output_hatch', 'basic'),
        H: port('fluid_output_hatch', 'basic')
    }, LAYOUT3)

    register('wafer_clean', 'industrialupgrade:baseblockalloy/stainless_steel', {
        E: api.anyOfEnergyInput(),
        P: port('item_input_bus', 'steam'),
        Q: port('item_output_bus', 'steam'),
        F: port('fluid_input_hatch', 'steam'),
        U: port('fluid_input_hatch', 'steam'),
        G: port('fluid_output_hatch', 'steam')
    }, LAYOUT3)

    register('wwt_reclaim', 'industrialupgrade:blockresource/steel_block', {
        E: energy(''),
        P: port('item_input_bus', 'steam'),
        Q: port('item_output_bus', 'steam'),
        F: port('fluid_input_hatch', 'steam'),
        G: port('fluid_output_hatch', 'steam'),
        H: port('fluid_output_hatch', 'steam')
    }, LAYOUT3)

    console.info('[水处理] 九台结构已注册（预处理 / 软化 / 混床 / RO / EDI / 抛光 / 蒸馏 / 晶圆清洗 / 废水回收）')
})

ServerEvents.recipes(event => {
    // ---- 流体名（和 water_items.js 一一对应） ----
    const RAW = 'minecraft:water'
    const FILTERED = 'kubejs:filtered_water'
    const SOFT = 'kubejs:soft_water'
    const PERMEATE = 'kubejs:ro_permeate'
    const DI = 'kubejs:di_water'
    const UPW = 'kubejs:upw'
    const CONCENTRATE = 'kubejs:ro_concentrate'
    const REGENERANT = 'kubejs:spent_regenerant'
    const BACKWASH = 'kubejs:filter_backwash'
    const SC_WASTE = 'kubejs:sc_waste'
    const NEUTRAL = 'kubejs:neutral_effluent'
    const STILL = 'industrialupgrade:iufluiddistilled_water'
    const CUTTING = 'kubejs:cutting_fluid'

    const HCL = 'qmd:hydrochloric_acid'
    const NAOH = 'industrialupgrade:iufluidsodiumhydroxide'
    const H2SO4 = 'industrialupgrade:iufluidsulfuricacid'
    const H3PO4 = 'industrialupgrade:iufluidorthophosphoricacid'
    const STEAM = 'industrialupgrade:iufluidsteam'
    const OIL = 'industrialupgrade:iufluidindustrialoil'
    const PLAST = 'industrialupgrade:plast'
    const SALT = 'kubejs:sodium_chloride'
    const LIME = 'industrialupgrade:itemdust/slaked_lime_dust'
    const QUARTZ_SAND = 'industrialupgrade:itemdust/quartz_dust'
    const FLUORITE = 'industrialupgrade:itemdust/calcium_fluoride_dust'

    // ---- 配方助手（必须写在所有配方之前：Rhino 会提升声明、赋值按书写顺序） ----
    const itemIn = (item, count) => ({ type: 'minecraft:item', io: 'input', item: { item: item }, count: count })
    const itemOut = (item, count) => ({ type: 'minecraft:item', io: 'output', stack: { id: item, count: count } })
    // 耗材按概率磨损：数量 1 + consume_chance，仓里没有这件东西配方就跑不起来
    const wear = (item, chance) => ({ type: 'minecraft:item', io: 'input', item: { item: item }, count: 1, consume_chance: chance })
    const fluidIn = (fluid, amount) => ({ type: 'minecraft:fluid', io: 'input', fluid: { fluid: fluid }, amount: amount })
    const fluidOut = (fluid, amount) => ({ type: 'minecraft:fluid', io: 'output', stack: { id: fluid, amount: amount } })
    const fe = (perTick) => ({ type: 'neoforge:energy', io: 'input', fe_per_tick: perTick })

    const add = (id, pool, tick, requirements) => {
        event.custom({
            type: 'mmcr:machine_recipe',
            recipe_pool: 'sinkjourney:' + pool,
            tick_time: tick,
            requirements: requirements
        }).id('kubejs:water/' + id)
    }

    // ---- 控制器：八块机壳 + 四块本档板 + 一枚传动件 ----
    const CONTROLLERS = [
        ['water_pretreat', 'industrialupgrade:blockresource/bronze_block', 'industrialupgrade:itemplates/bronze_plate', 'create:cogwheel'],
        ['water_softener', 'industrialupgrade:blockresource/steel_block', 'industrialupgrade:itemplates/steel_plate', 'create:precision_mechanism'],
        ['mixed_bed', 'industrialupgrade:blockresource/steel_block', 'industrialupgrade:itemplates/steel_plate', 'create:precision_mechanism'],
        ['ro_skid', 'industrialupgrade:baseblockalloy/stainless_steel', 'industrialupgrade:itemplates/steel_plate', 'kubejs:precision_component_group'],
        ['edi_stage', 'industrialupgrade:baseblockalloy/inconel', 'industrialupgrade:itemplates/titanium_plate', 'kubejs:precision_component_group'],
        ['upw_polish', 'industrialupgrade:baseblockingot/titanium', 'industrialupgrade:itemplates/titanium_plate', 'kubejs:precision_component_group'],
        ['water_distiller', 'industrialupgrade:baseblockalloy/stainless_steel', 'industrialupgrade:itemplates/steel_plate', 'kubejs:precision_component_group'],
        ['wafer_clean', 'industrialupgrade:baseblockalloy/stainless_steel', 'industrialupgrade:itemplates/steel_plate', 'kubejs:precision_component_group'],
        ['wwt_reclaim', 'industrialupgrade:blockresource/steel_block', 'industrialupgrade:itemplates/steel_plate', 'create:precision_mechanism']
    ]

    for (const [id, casing, plate, drive] of CONTROLLERS) {
        event.shaped('mmcr:' + id + '_controller', [
            'PCP',
            'CDC',
            'PCP'
        ], {
            P: casing,
            C: plate,
            D: drive
        }).id('kubejs:water/' + id + '_controller')
    }

    // ---- 一级：多介质过滤 + 活性炭吸附 ----
    // 反洗水按 5% 计（现实 3–5%），滤料分别按 2% 磨损：石英砂撑起滤层，活性炭吸余氯与有机物。
    add('pretreat', 'water_pretreat', 200, [
        fluidIn(RAW, 4000),
        wear(QUARTZ_SAND, 0.02),
        wear('kubejs:activated_carbon', 0.02),
        fluidOut(FILTERED, 3800),
        fluidOut(BACKWASH, 200),
        fe(16)
    ])

    // ---- 二级：钠离子软化 ----
    // 每轮 4 份工业盐做再生（现实中每 m³ 树脂 3–5 kg NaCl），硬度换出钙镁，进再生废液。
    add('softener', 'water_softener', 160, [
        fluidIn(FILTERED, 4000),
        itemIn(SALT, 4),
        wear('kubejs:ion_exchange_resin', 0.01),
        fluidOut(SOFT, 3880),
        fluidOut(REGENERANT, 120),
        fe(16)
    ])

    // ---- 去离子水路线 A：混床（化学再生，机器本身不吃电） ----
    // 酸碱再生按每轮 1% 体积分摊，出水 87.5%，比 RO + EDI 高，但要吃盐酸和烧碱——
    // 这两样出自氯碱段，所以"最早能建"与"最早能用"之间还隔着电力时代。
    add('mixed_bed', 'mixed_bed', 200, [
        fluidIn(FILTERED, 4000),
        fluidIn(HCL, 40),
        fluidIn(NAOH, 40),
        wear('kubejs:ion_exchange_resin', 0.02),
        fluidOut(DI, 3500),
        fluidOut(REGENERANT, 500),
        fe(32)
    ])

    // ---- 去离子水路线 B-1：反渗透 ----
    // 75% 回收、25% 浓水；膜元件 0.2% 换新，保安滤芯与阻垢剂常耗。
    add('ro', 'ro_skid', 240, [
        fluidIn(SOFT, 4000),
        wear('kubejs:ro_membrane', 0.002),
        wear('kubejs:filter_cartridge', 0.02),
        wear('kubejs:antiscalant', 0.02),
        fluidOut(PERMEATE, 3000),
        fluidOut(CONCENTRATE, 1000),
        fe(32)
    ])

    // ---- 去离子水路线 B-2：EDI 电去离子 ----
    // 90% 回收，只吃电：直流电场把离子搬过离子交换膜，树脂就地电再生，所以没有酸碱废水。
    add('edi', 'edi_stage', 200, [
        fluidIn(PERMEATE, 4000),
        wear('kubejs:ion_exchange_resin', 0.01),
        fluidOut(DI, 3600),
        fluidOut(CONCENTRATE, 400),
        fe(24)
    ])

    // ---- 抛光：185 nm UV + 0.1 µm 超滤 + 脱气 ----
    // 回水（5%）回 DI 罐，不进废水：抛光循环本来就是闭路。
    add('polish', 'upw_polish', 160, [
        fluidIn(DI, 4000),
        wear('kubejs:uv_lamp', 0.005),
        wear('kubejs:uf_module', 0.005),
        fluidOut(UPW, 3800),
        fluidOut(DI, 200),
        fe(16)
    ])

    // ---- 热法支线：多效蒸馏（MED） ----
    // 离子路线（RO / 混床 / EDI）把盐拿走，热法把挥发物拿走：蒸馏水里钙镁氯早就是零，
    // 这一级真正去掉的是随蒸汽以外的方式带不走的那部分——有机物与颗粒。
    // 三效串联、TVC 补压，现实里 0.25–0.3 kg 低压蒸汽换 1 kg 蒸馏水，所以这里 1000 mB 蒸汽配 4000 mB 进水。
    // 冷却剂（液体合成器）与 6N 晶圆清洗要的就是这一档，产量小、指标硬。
    add('distill', 'water_distiller', 240, [
        fluidIn(PERMEATE, 4000),
        fluidIn(STEAM, 1000),
        wear('kubejs:antiscalant', 0.02),
        fluidOut(STILL, 3600),
        fluidOut(CONCENTRATE, 400),
        fe(48)
    ])

    // ---- 废水站：中和 / 除氟 / 沉淀 / 回用 ----
    // 反洗水只是浑，沉一沉就能回用；
    add('wwt/backwash', 'wwt_reclaim', 120, [
        fluidIn(BACKWASH, 4000),
        fluidOut(FILTERED, 3900),
        itemOut('industrialupgrade:itemdust/stone_dust', 1),
        fe(16)
    ])
    // 清洗废液含 NH₄⁺ / Cl⁻ / F⁻：投熟石灰中和并把氟沉成 CaF₂；
    add('wwt/sc_waste', 'wwt_reclaim', 200, [
        fluidIn(SC_WASTE, 4000),
        itemIn(LIME, 4),
        fluidOut(NEUTRAL, 3400),
        itemOut('kubejs:chemical_sludge', 8),
        fe(16)
    ])
    // 再生废液是高盐高酸碱，中和后排放，不回收（含盐量太高，回用会把盐又带回系统）；
    add('wwt/regenerant', 'wwt_reclaim', 160, [
        fluidIn(REGENERANT, 2000),
        fluidIn(HCL, 300),
        fluidOut(NEUTRAL, 2100),
        itemOut('kubejs:chemical_sludge', 2),
        fe(16)
    ])
    // 浓水先软化除硬再排，避免结垢堵管；
    add('wwt/concentrate', 'wwt_reclaim', 160, [
        fluidIn(CONCENTRATE, 4000),
        itemIn(LIME, 2),
        fluidOut(NEUTRAL, 3400),
        itemOut('kubejs:chemical_sludge', 6),
        fe(16)
    ])
    // 达标水回用：UF 过一遍回到过滤水罐，省掉一次取原水；
    add('wwt/reclaim', 'wwt_reclaim', 120, [
        fluidIn(NEUTRAL, 4000),
        fluidOut(FILTERED, 3400),
        itemOut('kubejs:chemical_sludge', 2),
        fe(16)
    ])
    // 含氟污泥干化：CaF₂ 混着滤渣，干基可当萤石粉回用（冶金熔剂）；
    add('wwt/sludge_dry', 'wwt_reclaim', 160, [
        itemIn('kubejs:chemical_sludge', 4),
        itemOut(FLUORITE, 1),
        fe(16)
    ])

    // ---- 净水耗材 ----
    // 活性炭：木炭 800–900℃ 水蒸气活化，比表面撑到 900–1200 m²/g
    event.custom({
        type: 'mmcr:machine_recipe',
        recipe_pool: 'sinkjourney:chemical_reactor_gas',
        tick_time: 300,
        requirements: [
            itemIn('minecraft:charcoal', 4),
            fluidIn(STEAM, 1000),
            itemOut('kubejs:activated_carbon', 3),
            fe(128)
        ]
    }).id('kubejs:water/activated_carbon')

    // 离子交换树脂：苯乙烯-二乙烯苯共聚物磺化（用塑料代表共聚物骨架，硫酸做磺化剂）
    event.custom({
        type: 'mmcr:machine_recipe',
        recipe_pool: 'sinkjourney:chemical_reactor_liquid',
        tick_time: 200,
        requirements: [
            itemIn(PLAST, 2),
            fluidIn(H2SO4, 500),
            itemOut('kubejs:ion_exchange_resin', 2),
            fe(96)
        ]
    }).id('kubejs:water/ion_exchange_resin')

    // 阻垢剂：磷酸 + 烧碱中和后缩聚成六偏磷酸钠
    event.custom({
        type: 'mmcr:machine_recipe',
        recipe_pool: 'sinkjourney:chemical_reactor_liquid',
        tick_time: 240,
        requirements: [
            fluidIn(H3PO4, 500),
            fluidIn(NAOH, 500),
            itemOut('kubejs:antiscalant', 2),
            fe(128)
        ]
    }).id('kubejs:water/antiscalant')

    // 切削液：5% 矿物油在软化水里乳化。硬水会把乳化液打散，所以这里只能吃软化水。
    event.custom({
        type: 'mmcr:machine_recipe',
        recipe_pool: 'sinkjourney:chemical_reactor_liquid',
        tick_time: 120,
        requirements: [
            fluidIn(SOFT, 950),
            fluidIn(OIL, 50),
            fluidOut(CUTTING, 1000),
            fe(48)
        ]
    }).id('kubejs:water/cutting_fluid')

    // 反渗透膜元件：聚酰胺脱盐层 + 聚砜支撑 + 无纺布底层，卷成一支（纸代表无纺支撑层）
    event.shapeless('2x kubejs:ro_membrane', [
        '4x industrialupgrade:plast',
        '4x minecraft:paper',
        'kubejs:ion_exchange_resin'
    ]).id('kubejs:water/ro_membrane')

    // 保安滤芯：熔喷聚丙烯
    event.shapeless('2x kubejs:filter_cartridge', [
        '4x industrialupgrade:plast'
    ]).id('kubejs:water/filter_cartridge')

    // 超滤组件：中空纤维束灌进塑料壳
    event.shapeless('kubejs:uf_module', [
        '4x industrialupgrade:plast',
        '2x minecraft:paper',
        'kubejs:ion_exchange_resin'
    ]).id('kubejs:water/uf_module')

    // 紫外灯管：合成石英套管 + 铜电极 + 荧光粉（代表汞齐与荧光层）
    event.shaped('kubejs:uv_lamp', [
        ' G ',
        'QCQ',
        ' G '
    ], {
        G: 'minecraft:glowstone_dust',
        Q: 'ae2:quartz_glass',
        C: 'minecraft:copper_ingot'
    }).id('kubejs:water/uv_lamp')

    console.info('[水处理] 结构与配方就绪：九台机器、7 条净水、6 条废水、4 条耗材、4 条耗材合成、9 个控制器')
})
