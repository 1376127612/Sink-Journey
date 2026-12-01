// ============================================================
// 晶圆清洗站（RCA 三步）—— 配方（server）
// ------------------------------------------------------------
// 机器：sinkjourney:wafer_clean（注册 startup_scripts/industrial/water_machines.js，
// 结构 server_scripts/industrial/water_treatment.js 的 wafer_clean 一节）。
// 设计说明：kubejs/docs/WATER_TREATMENT.md §5、kubejs/docs/IU_CHIP_OVERHAUL.md
//
// 现实里每一片晶圆进光刻机之前都要过 RCA 清洗，三步三槽：
//   1. SC-1：NH₄OH : H₂O₂ : H₂O = 1 : 1 : 5，70 ℃，碱性 + 氧化，剥离颗粒与有机膜
//   2. SC-2：HCl : H₂O₂ : H₂O = 1 : 1 : 8，酸性 + 氧化，把 Fe/Cu/Na 等金属离子络合走
//   3. DHF：HF : H₂O = 1 : 50，剥掉自然氧化层，随后纯水终洗 + 甩干
//
// 配比落在"现场稀释"上：药液（SC-1 / SC-2 浓缩液）在化学反应釜里按两液配好，
// 稀释水与冲洗水在清洗站里加——现实里这叫 point-of-use 稀释，槽液配一次用完，
// 不是循环使用的。这样清洗站只需要两路进液（药液 + 水），一台机器一条配方。
//
// 纯度门槛：6N / 9N（M1–M3 掩模）用去离子水就够，11N / 12N（M4–M6）必须超纯水——
// TOC 与颗粒指标卡在这里，不是玩家可选。6N 另有一条备选水路：IU 太阳能蒸馏器出的蒸馏水
// （除离子不除 TOC，只够 1.5 µm / 800 nm 这一代），见文件末尾。
//
// 洗完的晶圆才是光刻机的合法输入：litho_recipes.js 的 WAFER 表已经指向 wafer_clean_*。
// ============================================================

ServerEvents.recipes(event => {
    const DI = 'kubejs:di_water'
    const UPW = 'kubejs:upw'
    const SC1 = 'kubejs:sc1_concentrate'
    const SC2 = 'kubejs:sc2_concentrate'
    const DHF = 'kubejs:dhf_bath'
    const WASTE = 'kubejs:sc_waste'

    const AMMONIA = 'nuclearcraftneohaul:ammonia'
    const PEROXIDE = 'nuclearcraftneohaul:hydrogen_peroxide'
    const HCL = 'qmd:hydrochloric_acid'
    const HF = 'mekanism:hydrofluoric_acid'

    const itemIn = (item, count) => ({ type: 'minecraft:item', io: 'input', item: { item: item }, count: count })
    const itemOut = (item, count) => ({ type: 'minecraft:item', io: 'output', stack: { id: item, count: count } })
    const fluidIn = (fluid, amount) => ({ type: 'minecraft:fluid', io: 'input', fluid: { fluid: fluid }, amount: amount })
    const fluidOut = (fluid, amount) => ({ type: 'minecraft:fluid', io: 'output', stack: { id: fluid, amount: amount } })
    const fe = (perTick) => ({ type: 'neoforge:energy', io: 'input', fe_per_tick: perTick })

    // ---- 一、浓缩液（化学反应釜 · 液相池，两液一路）----
    // SC-1 = 氨 : 双氧水 = 1 : 1；稀释 5 倍就是 1 : 1 : 5 的碱洗槽。
    event.custom({
        type: 'mmcr:machine_recipe',
        recipe_pool: 'sinkjourney:chemical_reactor_liquid',
        tick_time: 100,
        requirements: [
            fluidIn(AMMONIA, 80),
            fluidIn(PEROXIDE, 80),
            fluidOut(SC1, 160),
            fe(32)
        ]
    }).id('kubejs:wafer_clean/sc1_concentrate')

    // SC-2 = 盐酸 : 双氧水 = 1 : 1；稀释 8 倍是酸洗槽。
    event.custom({
        type: 'mmcr:machine_recipe',
        recipe_pool: 'sinkjourney:chemical_reactor_liquid',
        tick_time: 100,
        requirements: [
            fluidIn(HCL, 60),
            fluidIn(PEROXIDE, 60),
            fluidOut(SC2, 120),
            fe(32)
        ]
    }).id('kubejs:wafer_clean/sc2_concentrate')

    // DHF：HF : H₂O = 1 : 50，只剥自然氧化层，浓度再高就开始啃图形。
    event.custom({
        type: 'mmcr:machine_recipe',
        recipe_pool: 'sinkjourney:chemical_reactor_liquid',
        tick_time: 100,
        requirements: [
            fluidIn(DI, 980),
            fluidIn(HF, 20),
            fluidOut(DHF, 1000),
            fe(32)
        ]
    }).id('kubejs:wafer_clean/dhf_bath')

    // ---- 二、清洗三步（清洗站，药液 + 水两路进液）----
    const GRADES = [
        ['6n', 'industrialupgrade:crafting_elements/crafting_494_element', DI],
        ['9n', 'kubejs:wafer_9n', DI],
        ['11n', 'kubejs:wafer_11n', UPW],
        ['12n', 'kubejs:wafer_12n', UPW]
    ]

    const add = (id, tick, requirements) => {
        event.custom({
            type: 'mmcr:machine_recipe',
            recipe_pool: 'sinkjourney:wafer_clean',
            tick_time: tick,
            requirements: requirements
        }).id('kubejs:wafer_clean/' + id)
    }

    // 一步：一片进、一片出，废液 = 药液 + 水（体积守恒，全进废水站）。
    // waterAmount 是「稀释水 + 冲洗水」：SC-1 稀释 400 + 冲洗 300，SC-2 稀释 500 + 冲洗 300，DHF 只冲洗 400。
    // 两路流体都是纯水，但纯度要求不同（6N/9N 去离子水，11N/12N 超纯水）。
    const step = (id, waterFluid, waterAmount, tick, fePerTick, input, bathFluid, bathAmount, output) => {
        add(id, tick, [
            itemIn(input, 1),
            fluidIn(bathFluid, bathAmount),
            fluidIn(waterFluid, waterAmount),
            itemOut(output, 1),
            fluidOut(WASTE, bathAmount + waterAmount),
            fe(fePerTick)
        ])
    }

    for (const [grade, wafer, water] of GRADES) {
        step('sc1_' + grade, water, 700, 300, 128, wafer, SC1, 160, 'kubejs:wafer_sc1_' + grade)
        step('sc2_' + grade, water, 800, 300, 128, 'kubejs:wafer_sc1_' + grade, SC2, 120, 'kubejs:wafer_sc2_' + grade)
        step('dhf_' + grade, water, 400, 240, 64, 'kubejs:wafer_sc2_' + grade, DHF, 150, 'kubejs:wafer_clean_' + grade)
    }

    // ---- 备选水路：IU 的蒸馏水 ----
    // 太阳能蒸馏器把水烧成蒸汽再冷凝（水 → 蒸馏水是机器里硬编码的），离子基本除净，
    // 但挥发性有机物会跟着蒸汽一起过来：电导率能到 1–5 µS/cm，TOC 却远达不到 5 ppb。
    // 所以它只顶得了 6N 这一档（M1 1.5 µm、M2 800 nm）——1970 年代的厂确实是蒸馏水洗片的，
    // 到 9N 就该上混床那条线了。三条配方与去离子水版并列，产物完全相同。
    const STILL = 'industrialupgrade:iufluiddistilled_water'
    step('sc1_6n_still', STILL, 700, 300, 128, 'industrialupgrade:crafting_elements/crafting_494_element', SC1, 160, 'kubejs:wafer_sc1_6n')
    step('sc2_6n_still', STILL, 800, 300, 128, 'kubejs:wafer_sc1_6n', SC2, 120, 'kubejs:wafer_sc2_6n')
    step('dhf_6n_still', STILL, 400, 240, 64, 'kubejs:wafer_sc2_6n', DHF, 150, 'kubejs:wafer_clean_6n')

    console.info('[晶圆清洗] 浓缩液 3 条、清洗配方 15 条（12 条纯水 + 3 条蒸馏水备选）：SC-1 → SC-2 → DHF + 终洗，洗完才进光刻机')
})
