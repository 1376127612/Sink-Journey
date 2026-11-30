// ============================================================
// 装配线 —— 结构与配方（v3：十道工序 + 液体 + 按片多段装配）
// ------------------------------------------------------------
// 机器注册见 startup_scripts/industrial/assembly_line.js。
//
// 照 GTNH 装配线的切片摆法：3 宽 × 4 高 × 5–16 片（长度可自选，最少 5 片），
// 控制器在第一片，往后每片底层正中一个进料仓，最后一片底层是输出仓、屋顶是装配工位。
// GT 那边最长 16 片（11 片能盖住约八成配方），这里上限对齐。
//
// 每片四层（从上往下，取自 GT 的 MTEAssemblyLine：玻璃层 + 装配层 + 输入层 + 底墙）：
//
//   层 4  " X "   X = 固体机壳，也可以是能量仓（最后一片换成装配工位槽 U）
//   层 3  "?L G"  ? = 第一片控制器 / 其余栅格机壳；L = 装配线机壳；G = 栅格机壳
//   层 2  "g M g" g = 玻璃（任意玻璃都认）；M = 装配机壳
//   层 1  "B I B" B = 固体机壳，也可以是能量仓 / 流体输入仓；I = 物品总线
//                 末片写成 "E O E"：E 多认一个物品输出仓，O 也认输出仓
//
// 底墙按 GT 的摆法收窄：前两片的底墙（B）可以放流体输入仓——一片两个位置，一共 4 个，
// GT 那台也是最多 4 个输入仓（没有配方用超过 4 路流体）；中段底墙（b）只剩机壳 / 能量仓，
// 输出仓只在末片（E / O），对应 GT 的「底墙其余全是固体机壳、输出仓在末片」。
//
// GTNH 那台的规矩是「线的长度取决于这条配方有几个部件 + 几路液体」——v3 照这个来：
// 片数是工序段数，液体是工序辅料（焊料、工业油、惰性气），一个控制器要 4–6 片、
// 2–3 路液体。短线上不了大机器，这是结构门槛，不是配方里写的数字。
//
// ============================================================
// 配方怎么认产品
// ------------------------------------------------------------
// MMCR 的池内匹配只看「仓里有多少料」，同一种料能做两样东西时机器分不出你想要哪样：
// 它按 priority → 输入需求条数 → 配方 id 排序取第一条，其余永远轮不到。
// v3 用三层把每一类活做成唯一：
//
//   池     内件按族分成八个池——同一种合金块能出六种元件，选池 = 选工序
//   片序   控制器按片装配：片 1 壳 / 片 2 板 / 片 3 构件 / 片 4 族件 / 片 5 大型件 / 末片电路
//   液体   每道工序配 2–3 路工艺液：淬火要水、钎焊要熔融锡、装填要氮气
//
// 十个池，控制器界面上切（和化学反应釜七池一个做法，JEI 一池一页签）：
//
//   sinkjourney:assembly_line            整机装配   22 条控制器，片 1–6 + 2–3 路液体
//   sinkjourney:assembly_line_casing     机壳批量   6 条反应器壳，8 板 + 焊料 → 16 块
//   sinkjourney:assembly_line_parts_*    内件批量   八族八池，28 条，8 合金 + 2 路液 → 16 件
//
// 批量件比合成格便宜一半（1 块合金出 2 件元件、1 张板出 2 块壳），
// 因为这里一次成形、不逐件加工；液体是工序成本。控制器只有装配线能做，
// 合成格里那几张图已经删了（见 reactors_v2.js / chemical_reactor.js 的注释）。
// ============================================================

MMCREvents.server(event => {
    const api = event.getAPI()

    // 机壳分层（对应 GT 的 solid steel / grate / assembler / assembly line 四种 + 玻璃）
    const STEEL = 'sinkjourneycore:assembly_casing'
    const GRATE = 'sinkjourneycore:assembly_grate'
    const ASSEMBLER = 'sinkjourneycore:assembler_casing'
    const LINE = 'sinkjourneycore:assembly_casing'
    const GLASS = api.anyOf(
        api.block('minecraft:glass'),
        api.block('industrialupgrade:blockresource/tempered_glass')
    )
    // 底墙分三种，和 GT 的「底墙其余全是固体机壳、输出仓只在末片」一致：
    //   BOTTOM  前两片的底墙：可以放流体输入仓（每片两个位置，一共 4 个）
    //   WALL    中段底墙：只剩机壳 / 能量仓
    //   LAST    末片底墙：机壳 / 输出仓 / 能量仓
    // 流体仓必须在这几个位置，因为配方里有焊料、工业油、惰性气三路液体；
    // GT 的输入仓上限也是 4（没有配方用更多路），所以前两片就够，再多只会变成一排仓。
    const BOTTOM = api.anyOf(
        api.block(STEEL),
        api.anyOfEnergyInput(),
        api.anyOfFluidInput()
    )
    const WALL = api.anyOf(
        api.block(STEEL),
        api.anyOfEnergyInput()
    )
    const LAST = api.anyOf(
        api.block(STEEL),
        api.anyOfItemOutput(),
        api.anyOfEnergyInput()
    )
    // 屋顶中间：固体机壳或能量仓
    const TOP = api.anyOf(api.block(STEEL), api.anyOfEnergyInput())
    // 进料仓在每一片底层正中；末片那一个同时认输出仓（GT 的输出仓就在末片）
    const BUS = api.anyOfItemInput()
    const BUS_END = api.anyOfItemPorts()

    const MIN_SLICES = 5
    const MAX_SLICES = 16
    // 前两片底墙放得下流体仓（每片两个侧面位置，共 4 个），与 GT 的四路入口对齐
    const FLUID_SLICES = 2

    // 每片的四行（自下而上），index 从 0 开始，count 是这一段的片数
    function sliceRows(index, count) {
        var last = index === count - 1
        var top = last ? ' U ' : ' X '
        var side = index === 0 ? 'C' : 'G'
        var floor = last ? 'E' : (index < FLUID_SLICES ? 'B' : 'b')
        var bus = last ? 'O' : 'I'
        return [
            floor + bus + floor,
            'gMg',
            side + 'L' + 'G',
            top
        ]
    }

    // 每一个阶段（每一种长度）都要自己声明符号：MMCR 的 set/controller 是顶层 API，
    // 用了 mainStructure/expandStructure 之后只能写在阶段回调里，混着用会直接抛
    // "Callback and top-level structure APIs cannot be mixed"。
    function buildStage(stage, count) {
        for (var index = 0; index < count; index++) {
            stage.pattern(sliceRows(index, count))
        }
        stage.set('X', TOP)
        stage.set('B', BOTTOM)
        stage.set('b', WALL)
        stage.set('E', LAST)
        stage.set('I', BUS)
        stage.set('O', BUS_END)
        stage.set('G', GRATE)
        stage.set('L', LINE)
        stage.set('M', ASSEMBLER)
        stage.set('g', GLASS)
        stage.set('U', api.levelSlot('sinkjourney:assembly_cell'))
        stage.controller('C')
    }

    // 两台机器共用同一套切片摆法（先进线只是换控制器方块），所以注册函数复用。
    // MMCR 同一个结构 id 一次会话只能注册一次，所以每台各自 try/catch：
    // 撞到已注册只记一条警告，不连累另一台。
    function registerStructure(structureId) {
        try {
            var built = event.createStructure(structureId)

            // 每一段 = 一整台机器（N 片），段数就是可造的长度档；先注册最短的那段
            built.mainStructure(function (stage) {
                buildStage(stage, MIN_SLICES)
            })
            for (var count = MIN_SLICES + 1; count <= MAX_SLICES; count++) {
                built.expandStructure(function (stage) {
                    buildStage(stage, count)
                })
            }

            built.build()
        } catch (err) {
            console.warn('[装配] 结构 ' + structureId + ' 本次没有重新注册（同一会话里已注册过，重启生效）：' + err)
        }
    }

    registerStructure('sinkjourney:assembly_line')
    registerStructure('sinkjourney:advanced_assembly_line')
})

ServerEvents.recipes(event => {
    const POOL_MACHINE = 'sinkjourney:assembly_line'
    const POOL_CASING = 'sinkjourney:assembly_line_casing'
    // 内件按族分池：同一种合金块能做几种元件，池内匹配只看料，分不开就会互相顶掉
    const POOL_PARTS = 'sinkjourney:assembly_line_parts_'

    const MECHANISM = 'create:precision_mechanism'

    // 工艺液体（本包已统一过的 id）
    const SOLDER = 'tconstruct:molten_tin'                     // 钎焊：熔融锡代焊料（本包 c:molten_tin 就是它）
    const LUBE = 'industrialupgrade:iufluidindustrialoil'     // 成形/冷拔润滑（气动润滑油的统一结果）
    const INERT = 'industrialupgrade:iufluidnitrogen'         // 惰性保护气
    const STEAM = 'industrialupgrade:iufluidsteam'            // 汽蒸活化
    const WATER = 'minecraft:water'                            // 淬火
    const METHANOL = 'industrialupgrade:iufluidmethanol'       // 树脂单体（釜里产，树脂不是启动件）

    // ---- 小工具：一份配方就是「一串片需求 + 液体 + 出料 + 电」 ----
    function sliceItem(slice, stack, count) {
        return { type: 'sinkjourneycore:slice_item', slice: slice, item: stack, count: count }
    }

    function fluidIn(id, amount) {
        return { type: 'minecraft:fluid', io: 'input', fluid: { fluid: id }, amount: amount }
    }

    function itemOut(id, count) {
        return { type: 'minecraft:item', io: 'output', stack: { id: id, count: count } }
    }

    function energyIn(perTick) {
        return { type: 'neoforge:energy', io: 'input', fe_per_tick: perTick }
    }

    function machineRecipe(pool, ticks, reqs, id) {
        event.custom({
            type: 'mmcr:machine_recipe',
            recipe_pool: pool,
            tick_time: ticks,
            requirements: reqs
        }).id(id)
    }

    // ============================================================
    // 一、整机装配：片 1 壳 → 片 2 板 → 片 3 精密构件 → 片 4 族件
    //     → [片 5 大型件] → [末片电路]，焊料 + 工业油（高级起加惰性气）
    // ------------------------------------------------------------
    // 片数就是工序段数：基础 4 片，改良/高级/完美 5 片，大型两族再各多一片。
    // 所以 5 片的线只能做标准机，6 片才上得了大型机与完美档——线要多长，能做多高的机器。
    // ============================================================
    const GRADES = [
        // [档, 机壳, 板, 工艺内件, 电路(可空), 焊料 mB, 工业油 mB, 惰性气 mB, 片数, tick, FE/t]
        ['basic', 'sinkjourneycore:reactor_casing_basic', { tag: 'c:plates/steel' },
            'catalyst_iron_chromia', null, 1440, 1000, 0, 4, 500, 384],
        ['improved', 'sinkjourneycore:reactor_casing_improved', { item: 'industrialupgrade:itemplates/nickel_plate' },
            'catalyst_copper_zinc', 'industrialupgrade:circuit/circuit_part1', 2160, 1500, 0, 5, 700, 512],
        ['advanced', 'sinkjourneycore:reactor_casing_advanced', { item: 'industrialupgrade:itemplates/titanium_plate' },
            'catalyst_iron_promoted', 'industrialupgrade:circuit/advanced_part1', 2880, 2000, 2000, 5, 950, 768],
        ['perfect', 'sinkjourneycore:reactor_casing_perfect', { tag: 'c:plates/niobiumtitanium' },
            'catalyst_platinum_rhodium', 'industrialupgrade:circuit/nanocircuit', 4320, 3000, 4000, 5, 1200, 1024]
    ]

    // 每族的工艺内件，按档往上换材质（索引 = basic / improved / advanced / perfect）。
    // 大型两族多一件：第 4 片是床层或塔板，第 5 片是耐压容器或树脂。
    const FAMILY_PARTS = {
        universal_reactor: {
            main: ['catalyst_iron_chromia', 'catalyst_copper_zinc', 'catalyst_iron_promoted', 'catalyst_platinum_rhodium']
        },
        column_reactor: {
            main: ['tray_steel', 'tray_stainless', 'tray_inconel', 'tray_titanium']
        },
        large_reactor: {
            main: ['catalyst_bed_silica_alumina', 'catalyst_bed_molecular_sieve', 'catalyst_bed_pt_re', 'catalyst_bed_pt_re'],
            extra: ['pressure_vessel_forged_steel', 'pressure_vessel_multilayer', 'pressure_vessel_wire_wound', 'pressure_vessel_wire_wound']
        },
        large_column: {
            main: ['tray_steel', 'tray_stainless', 'tray_inconel', 'tray_titanium'],
            extra: ['resin_gel', 'resin_macroporous', 'resin_macroporous', 'resin_macroporous']
        }
    }

    const FAMILIES = ['universal_reactor', 'large_reactor', 'column_reactor', 'large_column']

    function assembleController(idSuffix, casing, plate, mainPart, extraPart, circuit, solder, lube, inert, ticks, ept) {
        var reqs = [
            sliceItem(1, { item: casing }, 8),
            sliceItem(2, plate, 4),
            sliceItem(3, { item: MECHANISM }, 1),
            sliceItem(4, { item: 'kubejs:' + mainPart }, 1)
        ]
        var next = 5
        if (extraPart) {
            reqs.push(sliceItem(next, { item: 'kubejs:' + extraPart }, 1))
            next = next + 1
        }
        if (circuit) reqs.push(sliceItem(next, { item: circuit }, 1))
        reqs.push(fluidIn(SOLDER, solder))
        reqs.push(fluidIn(LUBE, lube))
        if (inert > 0) reqs.push(fluidIn(INERT, inert))
        reqs.push(itemOut('mmcr:' + idSuffix + '_controller', 1))
        reqs.push(energyIn(ept))
        machineRecipe(POOL_MACHINE, ticks, reqs, 'kubejs:assembly/assemble_' + idSuffix)
    }

    for (var gi = 0; gi < GRADES.length; gi++) {
        for (var fi = 0; fi < FAMILIES.length; fi++) {
            var family = FAMILIES[fi]
            var partsOfFamily = FAMILY_PARTS[family]
            var extra = partsOfFamily.extra ? partsOfFamily.extra[gi] : null
            assembleController(
                family + '_' + GRADES[gi][0],
                GRADES[gi][1],
                GRADES[gi][2],
                partsOfFamily.main[gi],
                extra,
                GRADES[gi][4],
                GRADES[gi][5],
                GRADES[gi][6],
                GRADES[gi][7],
                GRADES[gi][9],
                GRADES[gi][10]
            )
        }
    }

    // 反应釜六档：片 1 壳 / 片 2 板 / 片 3 精密构件 / 片 4 衬里 / [片 5 电路]。
    // 前两档还没有电路，第三片就是最后一道工序；和反应器同一套液体。
    // 衬里用不锈钢而不是搪玻璃：搪玻璃是釜自己产的（回火玻璃），拿它当启动件就卡成死循环。
    const VESSEL_GRADES = [
        // [档, 机壳, 板, 衬里, 电路(可空), 焊料, 工业油, 惰性气, tick, FE/t]
        ['kinetic', 'sinkjourneycore:reactor_casing_kinetic', { item: 'create:brass_sheet' },
            'lining_stainless', null, 720, 640, 0, 400, 256],
        ['steam', 'sinkjourneycore:reactor_casing_steam', { item: 'industrialupgrade:itemplates/iron_plate' },
            'lining_stainless', null, 720, 640, 0, 400, 256],
        ['basic', 'sinkjourneycore:reactor_casing_basic', { tag: 'c:plates/steel' },
            'lining_stainless', null, 1440, 1000, 0, 500, 384],
        ['improved', 'sinkjourneycore:reactor_casing_improved', { item: 'industrialupgrade:itemplates/nickel_plate' },
            'lining_stainless', 'industrialupgrade:circuit/circuit_part1', 2160, 1500, 0, 700, 512],
        ['advanced', 'sinkjourneycore:reactor_casing_advanced', { item: 'industrialupgrade:itemplates/titanium_plate' },
            'lining_titanium', 'industrialupgrade:circuit/advanced_part1', 2880, 2000, 2000, 950, 768],
        ['perfect', 'sinkjourneycore:reactor_casing_perfect', { tag: 'c:plates/niobiumtitanium' },
            'lining_titanium', 'industrialupgrade:circuit/nanocircuit', 4320, 3000, 4000, 1200, 1024]
    ]

    for (var vi = 0; vi < VESSEL_GRADES.length; vi++) {
        assembleController(
            'chemical_reactor_' + VESSEL_GRADES[vi][0],
            VESSEL_GRADES[vi][1],
            VESSEL_GRADES[vi][2],
            VESSEL_GRADES[vi][3],
            null,
            VESSEL_GRADES[vi][4],
            VESSEL_GRADES[vi][5],
            VESSEL_GRADES[vi][6],
            VESSEL_GRADES[vi][7],
            VESSEL_GRADES[vi][8],
            VESSEL_GRADES[vi][9]
        )
    }

    // 先进装配线的控制器：只能在普通装配线上装出来（线造线的最后一环）。
    // 片 1 装配线机壳 / 片 2 铌钛板 / 片 3 精密构件 ×2 / 片 4 全自动装配单元；
    // 这四样在装配线池里两两不撞，所以直接进整机装配池，不另开池。
    machineRecipe(POOL_MACHINE, 1500, [
        sliceItem(1, { item: 'sinkjourneycore:assembly_casing' }, 8),
        sliceItem(2, { tag: 'c:plates/niobiumtitanium' }, 4),
        sliceItem(3, { item: MECHANISM }, 2),
        sliceItem(4, { item: 'kubejs:assembly_cell_auto' }, 1),
        fluidIn(SOLDER, 4320),
        fluidIn(LUBE, 3000),
        itemOut('mmcr:advanced_assembly_line_controller', 1),
        energyIn(1024)
    ], 'kubejs:assembly/assemble_advanced_line')

    // ============================================================
    // 二、内件批量：8 块合金 + 两路工艺液体 → 16 件元件
    // ------------------------------------------------------------
    // 每一族一条工序，配两路工艺液体：
    // 催化剂汽蒸活化、耐压容器淬火、炉管冷拔油、塔板熔融锡钎焊、
    // 床层惰性气装填、树脂甲醇单体、搅拌桨冲压润滑、衬里水淬汽蒸。
    //
    // 启动件（第一台釜要的搅拌桨与衬里、控制器要的机壳）只用蒸汽 / 水 / 工业油 / 熔融锡这几样，
    // 都在化学之前就有；氮气与甲醇只出现在中高档和非启动件上，免得要反应器才能造反应器。
    // ============================================================
    const PART_FAMILIES = [
        // [池后缀, 主液体, 主流量, 副液体, 副流量, [[元件, 合金块], ...]]
        ['catalyst', STEAM, 1000, WATER, 500, [
            ['catalyst_nickel_alumina', 'industrialupgrade:baseblockalloy/inconel'],
            ['catalyst_iron_chromia', 'industrialupgrade:blockresource/steel_block'],
            ['catalyst_copper_zinc', 'industrialupgrade:baseblockalloy/stainless_steel'],
            ['catalyst_vanadia', 'industrialupgrade:baseblockingot/vanadium'],
            ['catalyst_iron_promoted', 'industrialupgrade:baseblockalloy1/cobalt_chrome'],
            ['catalyst_platinum_rhodium', 'industrialupgrade:baseblockingot/electrum']
        ]],
        ['vessel', WATER, 1000, LUBE, 500, [
            ['pressure_vessel_forged_steel', 'industrialupgrade:blockresource/steel_block'],
            ['pressure_vessel_multilayer', 'industrialupgrade:baseblockalloy/stainless_steel'],
            ['pressure_vessel_wire_wound', 'industrialupgrade:baseblockingot/titanium']
        ]],
        ['tube', LUBE, 1000, WATER, 500, [
            ['furnace_tube_steel', 'industrialupgrade:blockresource/steel_block'],
            ['furnace_tube_molybdenum', 'industrialupgrade:baseblockalloy1/molybdenum_steel'],
            ['furnace_tube_inconel', 'industrialupgrade:baseblockalloy/inconel'],
            ['furnace_tube_titanium', 'industrialupgrade:baseblockingot/titanium']
        ]],
        ['tray', SOLDER, 144, LUBE, 500, [
            ['tray_steel', 'industrialupgrade:blockresource/steel_block'],
            ['tray_stainless', 'industrialupgrade:baseblockalloy/stainless_steel'],
            ['tray_inconel', 'industrialupgrade:baseblockalloy/inconel'],
            ['tray_titanium', 'industrialupgrade:baseblockingot/titanium']
        ]],
        ['bed', INERT, 1000, STEAM, 500, [
            ['catalyst_bed_silica_alumina', 'industrialupgrade:blockresource/steel_block'],
            ['catalyst_bed_molecular_sieve', 'industrialupgrade:baseblockalloy/stainless_steel'],
            ['catalyst_bed_pt_re', 'industrialupgrade:baseblockalloy1/cobalt_chrome']
        ]],
        ['resin', METHANOL, 1000, WATER, 500, [
            ['resin_gel', 'industrialupgrade:blockresource/tempered_glass'],
            ['resin_macroporous', 'industrialupgrade:baseblockalloy/stainless_steel']
        ]],
        ['agitator', LUBE, 1000, WATER, 500, [
            ['agitator_paddle', 'industrialupgrade:blockresource/steel_block'],
            ['agitator_turbine', 'industrialupgrade:baseblockalloy/stainless_steel'],
            ['agitator_ribbon', 'industrialupgrade:baseblockalloy/inconel']
        ]],
        ['lining', WATER, 1000, STEAM, 500, [
            ['lining_glass', 'industrialupgrade:blockresource/tempered_glass'],
            ['lining_stainless', 'industrialupgrade:baseblockalloy/stainless_steel'],
            ['lining_titanium', 'industrialupgrade:baseblockingot/titanium']
        ]]
    ]

    for (var pi = 0; pi < PART_FAMILIES.length; pi++) {
        var familyParts = PART_FAMILIES[pi][5]
        for (var ppi = 0; ppi < familyParts.length; ppi++) {
            machineRecipe(POOL_PARTS + PART_FAMILIES[pi][0], 300, [
                sliceItem(1, { item: familyParts[ppi][1] }, 8),
                fluidIn(PART_FAMILIES[pi][1], PART_FAMILIES[pi][2]),
                fluidIn(PART_FAMILIES[pi][3], PART_FAMILIES[pi][4]),
                itemOut('kubejs:' + familyParts[ppi][0], 16),
                energyIn(256)
            ], 'kubejs:assembly/' + familyParts[ppi][0])
        }
    }

    // ============================================================
    // 三、机壳批量：8 张板 + 焊料（装配线壳再多一件骨架件）→ 16 块壳
    // ------------------------------------------------------------
    // 一台上百块壳，合成格里 4 张板点一次太碎；这里一次成形、二倍出料，
    // 焊料就是它比手工多出来的那道工序成本。
    // 蒸汽档吃铁板而不是钢板：c:plates/steel 在 AlmostUnified 里和基础档是同一个物品。
    // ============================================================
    // 只有反应器六档走这条线：六档的板本身就是六种不同物品（黄铜片 / 铁板 / 钢板 /
    // 镍板 / 钛板 / 铌钛板），所以池里不会互相顶掉。
    // 装配线自己那三种壳留在合成格（见 §四）：它们共用钢板，混进这个池就会和基础机壳撞。
    const CASING_JOBS = [
        // [机壳, 板]
        ['sinkjourneycore:reactor_casing_kinetic', { item: 'create:brass_sheet' }],
        ['sinkjourneycore:reactor_casing_steam', { item: 'industrialupgrade:itemplates/iron_plate' }],
        ['sinkjourneycore:reactor_casing_basic', { tag: 'c:plates/steel' }],
        ['sinkjourneycore:reactor_casing_improved', { item: 'industrialupgrade:itemplates/nickel_plate' }],
        ['sinkjourneycore:reactor_casing_advanced', { item: 'industrialupgrade:itemplates/titanium_plate' }],
        ['sinkjourneycore:reactor_casing_perfect', { tag: 'c:plates/niobiumtitanium' }]
    ]

    for (var ci = 0; ci < CASING_JOBS.length; ci++) {
        var job = CASING_JOBS[ci]
        machineRecipe(POOL_CASING, 200, [
            sliceItem(1, job[1], 8),
            fluidIn(SOLDER, 1440),
            itemOut(job[0], 16),
            energyIn(192)
        ], 'kubejs:assembly/casing_' + job[0].replace(':', '_').replace('/', '_'))
    }

    // ============================================================
    // 四、合成格：只留能自己长出来的东西
    // ------------------------------------------------------------
    // 装配线要能造出来，就得有它自己的壳和工位；除此之外的控制器已经全部改成装配线专属。
    // ============================================================

    // 装配线机壳：8 张钢板裹一块钢块
    event.shaped('8x sinkjourneycore:assembly_casing', [
        'PPP',
        'PBP',
        'PPP'
    ], {
        P: '#c:plates/steel',
        B: 'industrialupgrade:blockresource/steel_block'
    }).id('kubejs:assembly/casing_line')

    // 装配机壳：中间换成精密构件，就是"这一片在干活"
    event.shaped('4x sinkjourneycore:assembler_casing', [
        'PPP',
        'PMP',
        'PPP'
    ], {
        P: '#c:plates/steel',
        M: MECHANISM
    }).id('kubejs:assembly/casing_assembler')

    // 栅格机壳：挖空的钢板，便宜
    event.shaped('8x sinkjourneycore:assembly_grate', [
        'P P',
        ' P ',
        'P P'
    ], {
        P: '#c:plates/steel'
    }).id('kubejs:assembly/casing_grate')

    // 装配线控制器：四块装配线机壳 + 四块装配机壳 + 一台精密构件
    event.shaped('mmcr:assembly_line_controller', [
        'GCG',
        'CMC',
        'GCG'
    ], {
        G: 'sinkjourneycore:assembly_casing',
        C: 'sinkjourneycore:assembler_casing',
        M: MECHANISM
    }).id('kubejs:assembly/controller')

    // 装配工位自己做：和反应器内件一样，与合金块 1:1 互换
    const CELLS = {
        assembly_cell_manual: 'industrialupgrade:blockresource/steel_block',
        assembly_cell_semi_auto: 'industrialupgrade:baseblockalloy/stainless_steel',
        assembly_cell_auto: 'industrialupgrade:baseblockalloy/inconel'
    }

    for (var cid in CELLS) {
        event.shapeless('kubejs:' + cid, [CELLS[cid]]).id('kubejs:assembly/' + cid)
        event.shapeless(CELLS[cid], ['kubejs:' + cid]).id('kubejs:assembly/' + cid + '_back')
    }

    console.info('[装配] 装配线 v3 就绪：整机装配 23 条（含先进线控制器）'
        + ' + 内件批量 28 条 / 八族八池（8 合金 + 2 路工序液 → 16 件）'
        + ' + 机壳批量 6 条（8 板 + 焊料 → 16 块）；'
        + '门禁：工艺 + 电压档（见 startup 脚本 alGate）')
})
