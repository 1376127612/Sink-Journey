// ============================================================
// 通用反应器（两族 × 四档 × 大小两端）—— 结构与配方
// ------------------------------------------------------------
// 机器与内件注册见 startup_scripts/industrial/reactors_v2.js。
//
//   档位  基础 / 改良 / 高级 / 完美（与仓、与 IU 机器等级、与六档釜同一套）
//   标准  通用反应器 3×3×6   气固 / 流化 / 高压 / 管式裂解（控制器里选池）
//         通用塔器   3×3×8   塔器（气液吸收 / 反应精馏）
//   大型  通用反应器 5×5×7~10、塔器 5×5×9~12，是标准机型的放大升级版
//
// 四档 × 两族 × 大小两端 = 16 台，端口位全部锁在本档：
// 基础位只认 mmcr:*_basic 那套仓，放别的档的仓组不起来，壳与能量仓也同档。
//
// MMCR 的 pattern(...) 一次收一张「竖直切面」，不是模型机那种「一层一层往上叠」：
// 一次调用 = 一个 Z 位置上的整面墙，行是 Y（注册时按自下而上排好），切面沿 Z 推进。
// 按「一层一层叠」写的话，3×3×8 会变成一个 3 高 × 8 长的横躺结构——塔器就是这么躺下的。
// 所以下面全部按 y 分层写（levels[y][z]，y 从上往下），registerStructure 负责转置成切面。
//
// 机壳 X 用 sinkjourneycore:reactor_casing_<档>：四档各一种方块，Athena 连通纹理，
// 控制器与仓的 appearance 指到同一个方块，成型后整台机器是一张连续钢板。
//
// 通用反应器（每层三行 = z 由北到南）：
//
//   y5  XHX      F = 流体输入（北）      I = 物品输入（西）   J = 流体输入（东）
//       XXX      R = 催化剂等级槽（北）  G/K = 流体输出（北/东）
//       XXX      O = 物品输出（西）      P = 耐压容器槽（北）
//   y4  XPX      E = 能量输入（南）      T = 炉管等级槽（南）
//       X X      H = 热源内件槽（北）    C = 控制器（北墙底层）
//       XEX
//   y3  XGX
//       O K
//       XXX
//   y2  XRX
//       X X
//       XTX
//   y1  XFX
//       I J
//       XXX
//   y0  XCX
//       XXX
//       XXX
//
// 塔器：
//
//   y7  XEX      C = 控制器（北墙底层）  E = 能量输入（北）  H = 热源内件槽（南）
//       XXX      F = 气体输入（北，塔底进气）  O = 液体输出（南，塔底釜液）
//       XHX      A = 液体输入（北，塔顶回流/吸收剂）  K = 气体输出（南，尾气）
//   y6  XAX      T = 塔板等级槽（北）    R = 树脂等级槽（北，反应精馏用）
//       X X
//       XKX
//   y5  XRX
//       X X
//       XXX
//   y4  XXX
//       X X
//       XXX
//   y3  XTX
//       X X
//       XXX
//   y2  XXX
//       X X
//       XXX
//   y1  XFX
//       X X
//       XOX
//   y0  XCX
//       XXX
//       XXX
//
// 温度门槛：热量仓（H，大型机型另有 W 位）是热源内件槽，槽里的热源决定这台机器能到多少度
// （保温层 0 / 陶瓷 1500 / 石墨 2000 / 钼 3000 / 钨 4000 / 等离子 6000 ℃）。
// 配方用 heat(℃) 写现实温度，换算成所需的最低热源档；300 ℃ 以下的冷工艺不加这条。
// 不用 Mekanism 的热：本包没有稳定的热源链条，接了会把温度做成"拉热管"问题。
//
// 设计文档：kubejs/docs/REACTOR_TYPES_PLAN.md
// ============================================================

MMCREvents.server(event => {
    const api = event.getAPI()

    // 一套表驱动四档 × 两族 × 大小两端：
    //   [档名, 本档机壳, 本档端口时代, 本档能量仓, 大型机型的垫层数]
    // 档名与仓、与 IU 机器等级、与六档釜同一套：基础 → 改良 → 高级 → 完美。
    const GRADES = [
        ['basic', 'sinkjourneycore:reactor_casing_basic', 'basic', 'mmcr:energy_input_hatch_reinforced', 0],
        ['improved', 'sinkjourneycore:reactor_casing_improved', 'improved', 'mmcr:energy_input_hatch_big', 1],
        ['advanced', 'sinkjourneycore:reactor_casing_advanced', 'advanced', 'mmcr:energy_input_hatch_huge', 2],
        ['perfect', 'sinkjourneycore:reactor_casing_perfect', 'perfect', 'mmcr:energy_input_hatch_ludicrous', 3]
    ]

    // levels[y][z]：y 0 是顶层（和文件头的图同一顺序），z 由北到南。
    // 注册时转置：每个 z 一张切面，行按 y 升序（MMCR 的 row 0 = 最底层）。
    const registerStructure = (id, levels, casing, ports) => {
        var depth = levels[0].length
        var width = levels[0][0].length
        for (var li = 0; li < levels.length; li++) {
            if (levels[li].length !== depth) throw new Error(id + ' 第 ' + li + ' 层的 Z 切片数不一致')
            for (var zi = 0; zi < depth; zi++) {
                if (levels[li][zi].length !== width) throw new Error(id + ' 第 ' + li + ' 层第 ' + zi + ' 片宽度不一致')
            }
        }

        try {
            var built = event.createStructure(id)
            for (var z = 0; z < depth; z++) {
                var rows = []
                for (var y = levels.length - 1; y >= 0; y--) rows.push(levels[y][z])
                built.pattern(rows)
            }
            built.set('X', api.block(casing))
            for (var key in ports) built.set(key, ports[key])
            built.controller('C').build()
        } catch (err) {
            console.warn('[化工] 结构 ' + id + ' 本次没有重新注册（同一会话里已注册过，重启生效）：' + err)
        }
    }

    // ---- 标准反应器（3×3×6）----
    const REACTOR_LEVELS = [
        ['XHX', 'XXX', 'XXX'],
        ['XPX', 'X X', 'XEX'],
        ['XGX', 'O K', 'XXX'],
        ['XRX', 'X X', 'XTX'],
        ['XFX', 'I J', 'XXX'],
        ['XCX', 'XXX', 'XXX']
    ]

    // ---- 标准塔器（3×3×8）----
    const COLUMN_LEVELS = [
        ['XEX', 'XXX', 'XHX'],
        ['XAX', 'X X', 'XKX'],
        ['XRX', 'X X', 'XXX'],
        ['XXX', 'X X', 'XXX'],
        ['XTX', 'X X', 'XXX'],
        ['XXX', 'X X', 'XXX'],
        ['XFX', 'X X', 'XOX'],
        ['XCX', 'XXX', 'XXX']
    ]

    for (var gi = 0; gi < GRADES.length; gi++) {
        var grade = GRADES[gi][0]
        var casing = GRADES[gi][1]
        var era = GRADES[gi][2]
        var energy = GRADES[gi][3]

        registerStructure('sinkjourney:universal_reactor_' + grade, REACTOR_LEVELS, casing, {
            F: 'mmcr:fluid_input_hatch_' + era,
            J: 'mmcr:fluid_input_hatch_' + era,
            G: 'mmcr:fluid_output_hatch_' + era,
            K: 'mmcr:fluid_output_hatch_' + era,
            I: 'mmcr:item_input_bus_' + era,
            O: 'mmcr:item_output_bus_' + era,
            R: api.levelSlot('sinkjourney:catalyst'),
            T: api.levelSlot('sinkjourney:furnace_tube'),
            P: api.levelSlot('sinkjourney:pressure_vessel'),
            E: energy,
            // 热量仓位换成热源内件槽：这台反应器最高能到多少度由槽里那块热源决定
            H: api.levelSlot('sinkjourney:heat_source')
        })

        registerStructure('sinkjourney:column_reactor_' + grade, COLUMN_LEVELS, casing, {
            F: 'mmcr:fluid_input_hatch_' + era,
            A: 'mmcr:fluid_input_hatch_' + era,
            O: 'mmcr:fluid_output_hatch_' + era,
            K: 'mmcr:fluid_output_hatch_' + era,
            T: api.levelSlot('sinkjourney:tray'),
            R: api.levelSlot('sinkjourney:resin'),
            E: energy,
            // 塔器的热量仓同理：吸收与精馏多半是冷工艺，放保温层就能组成
            H: api.levelSlot('sinkjourney:heat_source')
        })
    }

    // ---- 大型反应器（5×5×7~10）----
    // 端口按大宗与多股工艺留：4 流体进 / 5 流体出 / 1 物品对，两路能量、热量进出口各一。
    const registerLargeReactor = (id, casing, era, energy, padding) => {
        var levels = [
            ['XXXXX', 'XXXXX', 'XXXXX', 'XXXXX', 'XXXXX'],
            ['XXEXX', 'H   W', 'X   X', 'X   X', 'XXEXX'],
            ['XGOGX', 'M   N', 'X   X', 'X   X', 'XXSXX'],
            ['XXPXX', 'X   X', 'X   X', 'X   X', 'XXTXX'],
            ['XXRXX', 'X   X', 'X   X', 'X   X', 'XXXXX'],
            ['XFIFX', 'J   K', 'X   X', 'X   X', 'XXAXX'],
            ['XXCXX', 'XXXXX', 'XXXXX', 'XXXXX', 'XXXXX']
        ]
        // padding 层插在进料层和内件层之间：塔身长一档
        for (var pi = 0; pi < padding; pi++) {
            levels.splice(5, 0, ['XXXXX', 'X   X', 'X   X', 'X   X', 'XXXXX'])
        }

        registerStructure(id, levels, casing, {
            F: 'mmcr:fluid_input_hatch_' + era,
            J: 'mmcr:fluid_input_hatch_' + era,
            K: 'mmcr:fluid_input_hatch_' + era,
            I: 'mmcr:item_input_bus_' + era,
            A: api.anyOfAirInput(),
            R: api.levelSlot('sinkjourney:catalyst'),
            P: api.levelSlot('sinkjourney:pressure_vessel'),
            T: api.levelSlot('sinkjourney:furnace_tube'),
            G: 'mmcr:fluid_output_hatch_' + era,
            M: 'mmcr:fluid_output_hatch_' + era,
            N: 'mmcr:fluid_output_hatch_' + era,
            S: 'mmcr:fluid_output_hatch_' + era,
            O: 'mmcr:item_output_bus_' + era,
            E: energy,
            // 大型机型的热量进出口：H 换成热源内件槽，W 仍是热量出口（可留机壳）
            H: api.levelSlot('sinkjourney:heat_source'),
            W: api.anyOf(api.block(casing), api.anyOfHeatPorts())
        })
    }

    // ---- 大型塔器（5×5×9~12）----
    // 两个塔板槽分上下两段，树脂槽在塔顶下沿；气体两路进、液体两路进，
    // 塔底三路出、塔顶一路尾气。
    const registerLargeColumn = (id, casing, era, energy, padding) => {
        var levels = [
            ['XXEXX', 'XXXXX', 'XXXXX', 'XXXXX', 'XXWXX'],
            ['XXAXX', 'X   X', 'X   X', 'X   X', 'XXQXX'],
            ['XXRXX', 'X   X', 'X   X', 'X   X', 'XXXXX'],
            ['XXXXX', 'X   X', 'X   X', 'X   X', 'XXXXX'],
            ['XXTXX', 'X   X', 'X   X', 'X   X', 'XXXXX'],
            ['XXXXX', 'X   X', 'X   X', 'X   X', 'XXXXX'],
            ['XXTXX', 'X   X', 'X   X', 'X   X', 'XXXXX'],
            ['XFFXX', 'J   K', 'X   X', 'X   X', 'XOOOX'],
            ['XXCXX', 'XXXXX', 'XXXXX', 'XXXXX', 'XXXXX']
        ]
        for (var ci = 0; ci < padding; ci++) {
            levels.splice(7, 0, ['XXXXX', 'X   X', 'X   X', 'X   X', 'XXXXX'])
        }

        registerStructure(id, levels, casing, {
            F: 'mmcr:fluid_input_hatch_' + era,
            J: 'mmcr:fluid_input_hatch_' + era,
            K: 'mmcr:fluid_input_hatch_' + era,
            O: 'mmcr:fluid_output_hatch_' + era,
            T: api.levelSlot('sinkjourney:tray'),
            R: api.levelSlot('sinkjourney:resin'),
            A: 'mmcr:fluid_input_hatch_' + era,
            Q: 'mmcr:fluid_output_hatch_' + era,
            E: energy,
            // 塔顶的热量仓：塔器同样由热源内件决定上限（反应精馏要用到）
            W: api.levelSlot('sinkjourney:heat_source')
        })
    }

    for (var gj = 0; gj < GRADES.length; gj++) {
        registerLargeReactor('sinkjourney:large_reactor_' + GRADES[gj][0], GRADES[gj][1], GRADES[gj][2], GRADES[gj][3], GRADES[gj][4])
        registerLargeColumn('sinkjourney:large_column_' + GRADES[gj][0], GRADES[gj][1], GRADES[gj][2], GRADES[gj][3], GRADES[gj][4])
    }
})

ServerEvents.recipes(event => {
    const SILICON = 'nuclearcraftneohaul:silicon_gem'
    const TCS = 'kubejs:trichlorosilane'
    const SILANE = 'kubejs:silane'
    const STC = 'kubejs:silicon_tetrachloride'
    const HCL_GAS = 'industrialupgrade:iufluidhydrogenchloride'
    const HCL_ACID = 'qmd:hydrochloric_acid'
    const HYDROGEN = 'industrialupgrade:iufluidhydrogen'
    const METHANE = 'industrialupgrade:iufluidmethane'
    const STEAM = 'industrialupgrade:iufluidsteam'
    const WATER = 'minecraft:water'
    const CO = 'industrialupgrade:iufluidcarbonmonoxide'
    const CO2 = 'industrialupgrade:iufluidcarbondioxide'
    const OXYGEN = 'industrialupgrade:iufluidoxygen'
    const NITROGEN = 'industrialupgrade:iufluidnitrogen'
    const AMMONIA = 'industrialupgrade:iufluidnitrogenhydride'
    const NITRIC_OXIDE = 'industrialupgrade:iufluidnitricoxide'
    const NITROGEN_DIOXIDE = 'industrialupgrade:iufluidnitrogendioxide'
    const NITRIC_ACID = 'industrialupgrade:iufluidnitricacid'
    const METHANOL = 'industrialupgrade:iufluidmethanol'
    const NAPHTHA = 'kubejs:naphtha'
    const TREATED = 'kubejs:treated_naphtha'
    const SUPERHEATED = 'industrialupgrade:iufluidsuperheated_steam'
    const HYDROGEN_SULFIDE = 'industrialupgrade:iufluidhydrogensulfide'
    const ETHYLENE = 'industrialupgrade:iufluidethylene'
    const PROPYLENE = 'industrialupgrade:iufluidpropylene'
    const BUTENE = 'industrialupgrade:iufluidbutene'
    const GASOLINE = 'industrialupgrade:iufluidgasoline'
    const PETCOKE = 'kubejs:petroleum_coke'
    const SO2 = 'industrialupgrade:iufluidsulfuroxide'
    const SO3 = 'industrialupgrade:iufluidsulfurtrioxide'
    const SULFURIC = 'industrialupgrade:iufluidsulfuricacid'

    // ---- 温度门槛（℃ → 热源档）----
    // 配方写现实温度，机器能到多少度由炉膛里的热源内件决定（T0 保温层 … T5 等离子炬）。
    // 这张表与 heat/HeatTiers.java、startup_scripts/industrial/heat_sources.js 是同一条线，
    // 调档要三处一起改，kubejs/tools/lint_temperature.py 会核对。
    const HEAT_SOURCES = [
        ['insulation', 0],
        ['ceramic', 1500],
        ['graphite', 2000],
        ['molybdenum', 3000],
        ['tungsten', 4000],
        ['plasma', 6000]
    ]

    // 能跑到这个温度的最低热源档：写进配方就是"炉膛里至少要有这块热源"。
    // 300 ℃ 以下的工序（吸收、精馏、歧化、甲醇合成）不加这条，保温层就够。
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

    // ---- 机壳 ----
    // 配方在 industrial/casings.js（六档，反应器与釜共用）；本文件的配方只用本档板。

    // ---- 控制器：只有装配线能做 ----
    // 四档 × 四条线的控制器全部是装配线专属配方（industrial/assembly_line.js §一）：
    // 片 1 本档机壳 ×8 → 片 2 本档板 ×4 → 片 3 精密构件 → 片 4 本族工艺内件
    // （大型两族再加片 5 的第二件内件、改良起加末片的电路），
    // 配焊料 1440–4320 mB + 工业油 1000–3000 mB，高级起再加氮气保护。
    //
    // 合成格里不再有控制器：这台机器的造价由「一条线 + 一张片序」决定，
    // 不是九宫格里点九下。控制器 id 仍是 mmcr:<族>_<档>_controller，产物没变。

    // 内件不另造方块：催化剂槽与耐压槽放的就是等级定义里的那些合金块（见 startup 脚本），
    // 台子上要换催化剂，把槽里的块换掉就行——这就是"内件决定工艺"的操作面。

    // ============================================================
    // 通用反应器 · 气固固定床（reactor_gas_solid）
    // ============================================================

    // 蒸汽重整：CH4 + H2O -> CO + 3H2，镍催化，现实 850~900℃、2~3 MPa
    event.custom({
        type: 'mmcr:machine_recipe',
        recipe_pool: 'sinkjourney:reactor_gas_solid',
        tick_time: 200,
        requirements: [
            heat(900),
            {
                type: 'mmcr:level', io: 'input',
                level_type: 'sinkjourney:catalyst',
                level: 'sinkjourney:catalyst_nickel_alumina'
            },
            { type: 'minecraft:fluid', io: 'input', fluid: { fluid: METHANE }, amount: 1000 },
            { type: 'minecraft:fluid', io: 'input', fluid: { fluid: STEAM }, amount: 1000 },
            { type: 'pneumaticcraft:air', io: 'input', air_per_tick: 40, min_pressure: 3.0 },
            { type: 'minecraft:fluid', io: 'output', stack: { id: CO, amount: 1000 } },
            { type: 'minecraft:fluid', io: 'output', stack: { id: HYDROGEN, amount: 3000 } },
            { type: 'neoforge:energy', io: 'input', fe_per_tick: 320 }
        ]
    }).id('kubejs:reactors/reforming')

    // 一氧化碳变换：CO + H2O -> CO2 + H2，铁铬催化，350~450℃ 绝热床
    event.custom({
        type: 'mmcr:machine_recipe',
        recipe_pool: 'sinkjourney:reactor_gas_solid',
        tick_time: 120,
        requirements: [
            heat(450),
            {
                type: 'mmcr:level', io: 'input',
                level_type: 'sinkjourney:catalyst',
                level: 'sinkjourney:catalyst_iron_chromia'
            },
            { type: 'minecraft:fluid', io: 'input', fluid: { fluid: CO }, amount: 1000 },
            { type: 'minecraft:fluid', io: 'input', fluid: { fluid: STEAM }, amount: 1000 },
            { type: 'minecraft:fluid', io: 'output', stack: { id: CO2, amount: 1000 } },
            { type: 'minecraft:fluid', io: 'output', stack: { id: HYDROGEN, amount: 1000 } },
            { type: 'neoforge:energy', io: 'input', fe_per_tick: 160 }
        ]
    }).id('kubejs:reactors/water_gas_shift')

    // 二氧化硫氧化：2SO2 + O2 -> 2SO3，V2O5 四段绝热床，420~450℃，段间换热
    event.custom({
        type: 'mmcr:machine_recipe',
        recipe_pool: 'sinkjourney:reactor_gas_solid',
        tick_time: 150,
        requirements: [
            heat(450),
            {
                type: 'mmcr:level', io: 'input',
                level_type: 'sinkjourney:catalyst',
                level: 'sinkjourney:catalyst_vanadia'
            },
            { type: 'minecraft:fluid', io: 'input', fluid: { fluid: SO2 }, amount: 1000 },
            { type: 'minecraft:fluid', io: 'input', fluid: { fluid: OXYGEN }, amount: 500 },
            { type: 'minecraft:fluid', io: 'output', stack: { id: SO3, amount: 1000 } },
            { type: 'neoforge:energy', io: 'input', fe_per_tick: 256 }
        ]
    }).id('kubejs:reactors/so2_oxidation')

    // 氨氧化（Ostwald）：4NH3 + 5O2 -> 4NO + 6H2O，铂铑网 800~900℃，常压
    event.custom({
        type: 'mmcr:machine_recipe',
        recipe_pool: 'sinkjourney:reactor_gas_solid',
        tick_time: 120,
        requirements: [
            heat(850),
            {
                type: 'mmcr:level', io: 'input',
                level_type: 'sinkjourney:catalyst',
                level: 'sinkjourney:catalyst_platinum_rhodium'
            },
            { type: 'minecraft:fluid', io: 'input', fluid: { fluid: AMMONIA }, amount: 1000 },
            { type: 'minecraft:fluid', io: 'input', fluid: { fluid: OXYGEN }, amount: 1250 },
            { type: 'minecraft:fluid', io: 'output', stack: { id: NITRIC_OXIDE, amount: 1000 } },
            { type: 'minecraft:fluid', io: 'output', stack: { id: WATER, amount: 1500 } },
            { type: 'neoforge:energy', io: 'input', fe_per_tick: 224 }
        ]
    }).id('kubejs:reactors/ammonia_oxidation')

    // ============================================================
    // 通用反应器 · 流化床（reactor_fluidized）
    // ============================================================

    // 沸腾氯化：Si + 3HCl -> SiHCl3 + H2，硅粉 300~350℃、0.3 MPa 流化床
    event.custom({
        type: 'mmcr:machine_recipe',
        recipe_pool: 'sinkjourney:reactor_fluidized',
        tick_time: 120,
        requirements: [
            heat(300),
            { type: 'minecraft:item', io: 'input', item: { item: SILICON }, count: 1 },
            { type: 'minecraft:fluid', io: 'input', fluid: { fluid: HCL_GAS }, amount: 1000 },
            { type: 'pneumaticcraft:air', io: 'input', air_per_tick: 20, min_pressure: 3.0 },
            { type: 'minecraft:fluid', io: 'output', stack: { id: TCS, amount: 1000 } },
            { type: 'minecraft:fluid', io: 'output', stack: { id: HYDROGEN, amount: 1000 } },
            { type: 'neoforge:energy', io: 'input', fe_per_tick: 192 }
        ]
    }).id('kubejs:reactors/chlorination')

    // 冷氢化：Si + 2H2 + 3SiCl4 -> 4SiHCl3，铜基催化，500~550℃、3 MPa
    // 现实里这是氯闭路的关键一步：把歧化出来的四氯化硅直接变回三氯硅烷。
    event.custom({
        type: 'mmcr:machine_recipe',
        recipe_pool: 'sinkjourney:reactor_fluidized',
        tick_time: 240,
        requirements: [
            heat(500),
            { type: 'minecraft:item', io: 'input', item: { item: SILICON }, count: 1 },
            { type: 'minecraft:fluid', io: 'input', fluid: { fluid: STC }, amount: 3000 },
            { type: 'minecraft:fluid', io: 'input', fluid: { fluid: HYDROGEN }, amount: 2000 },
            { type: 'pneumaticcraft:air', io: 'input', air_per_tick: 40, min_pressure: 20.0 },
            { type: 'minecraft:fluid', io: 'output', stack: { id: TCS, amount: 4000 } },
            { type: 'neoforge:energy', io: 'input', fe_per_tick: 320 }
        ]
    }).id('kubejs:reactors/cold_hydrogenation')

    // ============================================================
    // 通用反应器 · 高压合成（reactor_high_pressure）
    // ============================================================

    // 甲醇合成（CO 路线）：CO + 2H2 -> CH3OH，Cu/ZnO/Al2O3，250~280℃、5~10 MPa
    event.custom({
        type: 'mmcr:machine_recipe',
        recipe_pool: 'sinkjourney:reactor_high_pressure',
        tick_time: 160,
        requirements: [
            {
                type: 'mmcr:level', io: 'input',
                level_type: 'sinkjourney:catalyst',
                level: 'sinkjourney:catalyst_copper_zinc'
            },
            {
                type: 'mmcr:level', io: 'input',
                level_type: 'sinkjourney:pressure_vessel',
                level: 'sinkjourney:pressure_vessel_multilayer'
            },
            { type: 'minecraft:fluid', io: 'input', fluid: { fluid: CO }, amount: 1000 },
            { type: 'minecraft:fluid', io: 'input', fluid: { fluid: HYDROGEN }, amount: 2000 },
            { type: 'pneumaticcraft:air', io: 'input', air_per_tick: 40, min_pressure: 20.0 },
            { type: 'minecraft:fluid', io: 'output', stack: { id: METHANOL, amount: 1000 } },
            { type: 'neoforge:energy', io: 'input', fe_per_tick: 256 }
        ]
    }).id('kubejs:reactors/methanol_from_co')

    // 甲醇合成（CO2 路线）：CO2 + 3H2 -> CH3OH + H2O
    event.custom({
        type: 'mmcr:machine_recipe',
        recipe_pool: 'sinkjourney:reactor_high_pressure',
        tick_time: 180,
        requirements: [
            {
                type: 'mmcr:level', io: 'input',
                level_type: 'sinkjourney:catalyst',
                level: 'sinkjourney:catalyst_copper_zinc'
            },
            {
                type: 'mmcr:level', io: 'input',
                level_type: 'sinkjourney:pressure_vessel',
                level: 'sinkjourney:pressure_vessel_multilayer'
            },
            { type: 'minecraft:fluid', io: 'input', fluid: { fluid: CO2 }, amount: 1000 },
            { type: 'minecraft:fluid', io: 'input', fluid: { fluid: HYDROGEN }, amount: 3000 },
            { type: 'pneumaticcraft:air', io: 'input', air_per_tick: 40, min_pressure: 20.0 },
            { type: 'minecraft:fluid', io: 'output', stack: { id: METHANOL, amount: 1000 } },
            { type: 'minecraft:fluid', io: 'output', stack: { id: WATER, amount: 1000 } },
            { type: 'neoforge:energy', io: 'input', fe_per_tick: 224 }
        ]
    }).id('kubejs:reactors/methanol_from_co2')

    // 氨合成：N2 + 3H2 -> 2NH3，熔铁催化，400~500℃、15~30 MPa，循环气
    event.custom({
        type: 'mmcr:machine_recipe',
        recipe_pool: 'sinkjourney:reactor_high_pressure',
        tick_time: 200,
        requirements: [
            heat(450),
            {
                type: 'mmcr:level', io: 'input',
                level_type: 'sinkjourney:catalyst',
                level: 'sinkjourney:catalyst_iron_promoted'
            },
            {
                type: 'mmcr:level', io: 'input',
                level_type: 'sinkjourney:pressure_vessel',
                level: 'sinkjourney:pressure_vessel_wire_wound'
            },
            { type: 'minecraft:fluid', io: 'input', fluid: { fluid: NITROGEN }, amount: 1000 },
            { type: 'minecraft:fluid', io: 'input', fluid: { fluid: HYDROGEN }, amount: 3000 },
            { type: 'pneumaticcraft:air', io: 'input', air_per_tick: 40, min_pressure: 20.0 },
            { type: 'minecraft:fluid', io: 'output', stack: { id: AMMONIA, amount: 2000 } },
            { type: 'neoforge:energy', io: 'input', fe_per_tick: 320 }
        ]
    }).id('kubejs:reactors/ammonia_synthesis')

    // ============================================================
    // 塔器 · 气液逆流吸收（reactor_gas_liquid）
    // ============================================================

    // 三氧化硫吸收：SO3 + H2O -> H2SO4，现实是 98% 硫酸循环吸收、吸收塔 + 酸冷却器
    event.custom({
        type: 'mmcr:machine_recipe',
        recipe_pool: 'sinkjourney:reactor_gas_liquid',
        tick_time: 120,
        requirements: [
            {
                type: 'mmcr:level', io: 'input',
                level_type: 'sinkjourney:tray',
                level: 'sinkjourney:tray_stainless'
            },
            { type: 'minecraft:fluid', io: 'input', fluid: { fluid: SO3 }, amount: 1000 },
            { type: 'minecraft:fluid', io: 'input', fluid: { fluid: WATER }, amount: 1000 },
            { type: 'minecraft:fluid', io: 'output', stack: { id: SULFURIC, amount: 1000 } },
            { type: 'neoforge:energy', io: 'input', fe_per_tick: 160 }
        ]
    }).id('kubejs:reactors/so3_absorption')

    // 硝酸吸收：3NO2 + H2O -> 2HNO3 + NO，水逆流吸收，30~50℃ 需冷却，NO 回氧化段
    event.custom({
        type: 'mmcr:machine_recipe',
        recipe_pool: 'sinkjourney:reactor_gas_liquid',
        tick_time: 140,
        requirements: [
            {
                type: 'mmcr:level', io: 'input',
                level_type: 'sinkjourney:tray',
                level: 'sinkjourney:tray_steel'
            },
            { type: 'minecraft:fluid', io: 'input', fluid: { fluid: NITROGEN_DIOXIDE }, amount: 3000 },
            { type: 'minecraft:fluid', io: 'input', fluid: { fluid: WATER }, amount: 1000 },
            { type: 'minecraft:fluid', io: 'output', stack: { id: NITRIC_ACID, amount: 2000 } },
            { type: 'minecraft:fluid', io: 'output', stack: { id: NITRIC_OXIDE, amount: 1000 } },
            { type: 'neoforge:energy', io: 'input', fe_per_tick: 160 }
        ]
    }).id('kubejs:reactors/nitric_absorption')

    // 氯化氢吸收：HCl 气体 + 水 -> 盐酸，尾气洗涤同一条塔
    event.custom({
        type: 'mmcr:machine_recipe',
        recipe_pool: 'sinkjourney:reactor_gas_liquid',
        tick_time: 100,
        requirements: [
            {
                type: 'mmcr:level', io: 'input',
                level_type: 'sinkjourney:tray',
                level: 'sinkjourney:tray_steel'
            },
            { type: 'minecraft:fluid', io: 'input', fluid: { fluid: HCL_GAS }, amount: 1000 },
            { type: 'minecraft:fluid', io: 'input', fluid: { fluid: WATER }, amount: 1000 },
            { type: 'minecraft:fluid', io: 'output', stack: { id: HCL_ACID, amount: 1000 } },
            { type: 'neoforge:energy', io: 'input', fe_per_tick: 96 }
        ]
    }).id('kubejs:reactors/hcl_absorption')

    // ============================================================
    // 塔器 · 反应精馏（reactor_reactive_distillation）
    // ============================================================

    // 歧化：4SiHCl3 -> SiH4 + 3SiCl4，离子交换树脂催化精馏，50~80℃
    event.custom({
        type: 'mmcr:machine_recipe',
        recipe_pool: 'sinkjourney:reactor_reactive_distillation',
        tick_time: 300,
        requirements: [
            {
                type: 'mmcr:level', io: 'input',
                level_type: 'sinkjourney:resin',
                level: 'sinkjourney:resin_gel'
            },
            { type: 'minecraft:fluid', io: 'input', fluid: { fluid: TCS }, amount: 4000 },
            { type: 'minecraft:fluid', io: 'output', stack: { id: SILANE, amount: 1000 } },
            { type: 'minecraft:fluid', io: 'output', stack: { id: STC, amount: 3000 } },
            { type: 'neoforge:energy', io: 'input', fe_per_tick: 256 }
        ]
    }).id('kubejs:reactors/disproportionation')


    // ============================================================
    // 通用反应器 · 气固固定床：石脑油加氢精制（原 sinkjourney:naphtha_hydrotreater）
    // ============================================================
    // 现实：Co-Mo/Al2O3 固定床，300~350℃、2~4 MPa，硫以 H2S 摘掉。这里放镍转化催化剂
    // （Al2O3 载镍本来就是温和加氢的常用催化剂），2 bar 气压当压缩段门槛
    // （气动上限 20 bar，不假装 4 MPa）。

    event.custom({
        type: 'mmcr:machine_recipe',
        recipe_pool: 'sinkjourney:reactor_gas_solid',
        tick_time: 300,
        requirements: [
            heat(350),
            {
                type: 'mmcr:level', io: 'input',
                level_type: 'sinkjourney:catalyst',
                level: 'sinkjourney:catalyst_nickel_alumina'
            },
            { type: 'minecraft:fluid', io: 'input', fluid: { fluid: NAPHTHA }, amount: 8000 },
            { type: 'minecraft:fluid', io: 'input', fluid: { fluid: HYDROGEN }, amount: 240 },
            { type: 'pneumaticcraft:air', io: 'input', air_per_tick: 20, min_pressure: 2.0 },
            { type: 'minecraft:fluid', io: 'output', stack: { id: TREATED, amount: 7850 } },
            { type: 'minecraft:fluid', io: 'output', stack: { id: HYDROGEN_SULFIDE, amount: 100 } },
            { type: 'neoforge:energy', io: 'input', fe_per_tick: 200 }
        ]
    }).id('kubejs:reactors/hydrotreater_sweet')

    event.custom({
        type: 'mmcr:machine_recipe',
        recipe_pool: 'sinkjourney:reactor_gas_solid',
        tick_time: 360,
        requirements: [
            heat(360),
            {
                type: 'mmcr:level', io: 'input',
                level_type: 'sinkjourney:catalyst',
                level: 'sinkjourney:catalyst_nickel_alumina'
            },
            { type: 'minecraft:fluid', io: 'input', fluid: { fluid: NAPHTHA }, amount: 8000 },
            { type: 'minecraft:fluid', io: 'input', fluid: { fluid: HYDROGEN }, amount: 480 },
            { type: 'pneumaticcraft:air', io: 'input', air_per_tick: 20, min_pressure: 2.0 },
            { type: 'minecraft:fluid', io: 'output', stack: { id: TREATED, amount: 7760 } },
            { type: 'minecraft:fluid', io: 'output', stack: { id: HYDROGEN_SULFIDE, amount: 220 } },
            { type: 'neoforge:energy', io: 'input', fe_per_tick: 200 }
        ]
    }).id('kubejs:reactors/hydrotreater_sour')

    // ============================================================
    // 通用反应器 · 管式裂解（reactor_cracking，原 sinkjourney:steam_cracker）
    // ============================================================
    // 现实：外热列管、850℃ 左右、停留时间零点几秒，炉管材质决定裂解深度与结焦。
    // 与蒸汽转化炉同一类设备（都是 fired tubular furnace），所以并进同一台机器，
    // 内件换成炉管等级：钢 → 钼钢 → 因科镍 → 钛。
    const CRACK = [
        ['steel', 1920, 1120, 720, 1600, 2400, 0.50],
        ['molybdenum', 2240, 1240, 720, 1520, 2280, 0.30],
        ['inconel', 2560, 1360, 720, 1440, 1920, 0.15],
        ['titanium', 2880, 1400, 680, 1320, 1720, 0.05]
    ]

    for (const [tube, c2, c3, c4, pyr, ch4, cokeChance] of CRACK) {
        event.custom({
            type: 'mmcr:machine_recipe',
            recipe_pool: 'sinkjourney:reactor_cracking',
            tick_time: 400,
            requirements: [
            heat(850),
                {
                    type: 'mmcr:level', io: 'input',
                    level_type: 'sinkjourney:furnace_tube',
                    level: 'sinkjourney:furnace_tube_' + tube
                },
                { type: 'minecraft:fluid', io: 'input', fluid: { fluid: TREATED }, amount: 8000 },
                { type: 'minecraft:fluid', io: 'input', fluid: { fluid: SUPERHEATED }, amount: 4000 },
                { type: 'pneumaticcraft:air', io: 'input', air_per_tick: 40, min_pressure: 2.0 },
                { type: 'minecraft:fluid', io: 'output', stack: { id: ETHYLENE, amount: c2 } },
                { type: 'minecraft:fluid', io: 'output', stack: { id: PROPYLENE, amount: c3 } },
                { type: 'minecraft:fluid', io: 'output', stack: { id: BUTENE, amount: c4 } },
                { type: 'minecraft:fluid', io: 'output', stack: { id: GASOLINE, amount: pyr } },
                { type: 'minecraft:fluid', io: 'output', stack: { id: METHANE, amount: ch4 } },
                { type: 'minecraft:item', io: 'output', stack: { id: PETCOKE, count: 1 }, chance: cokeChance },
                { type: 'neoforge:energy', io: 'input', fe_per_tick: 480 }
            ]
        }).id('kubejs:reactors/cracker_' + tube)
    }

    console.info('[化工] 通用反应器就绪：反应器 15 条（固定床 6 / 流化床 2 / 高压 3 / 管式裂解 4）、塔器 4 条（吸收 3 / 精馏 1）；两族各四档、标准与大型共 16 台')
})
