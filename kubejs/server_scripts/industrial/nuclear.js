// ============================================================
// 核电 —— 反应堆本体的配方重写（server）
// ------------------------------------------------------------
// 只动**本包要用的那几十个方块**，NC 自己的散热片/冷却器/慢化剂矩阵不动。
// 口径见 kubejs/docs/NUCLEAR_LINE.md §3：
//   壳用本包的结构材料（304 / 石墨 / 铅），控制器用加工中心的精密加工件，
//   涡轮与热交换器的耐热件用因科镍与钛，绝热与反射用硼与铍。
//
// 这里**不做阶段锁**：`era.nuclear` 要等研究节点一起上，否则锁了没人能开（软锁）。
// 燃料表在 kubejs/data/nuclearcraftneohaul/recipe/solid_fission/（P1 已实装）。
// ============================================================

ServerEvents.recipes(event => {
    const STEEL_PLATE = 'industrialupgrade:itemplates/steel_plate'
    const TITANIUM_PLATE = 'industrialupgrade:itemplates/titanium_plate'
    const NICKEL_PLATE = 'industrialupgrade:itemplates/nickel_plate'
    const LEAD_PLATE = 'industrialupgrade:itemplates/lead_plate'
    const GRAPHITE = 'industrialupgrade:crafting_elements/crafting_320_element'
    const BORON_PLATE = 'industrialupgrade:crafting_elements/crafting_451_element'
    const BERYLLIUM_PLATE = 'industrialupgrade:crafting_elements/crafting_452_element'
    const CARBIDE_INGOT = 'industrialupgrade:crafting_elements/crafting_480_element'
    const STAINLESS = 'industrialupgrade:baseblockalloy/stainless_steel'
    const INCONEL = 'industrialupgrade:baseblockalloy/inconel'
    const TITANIUM = 'industrialupgrade:baseblockingot/titanium'
    const MOLY_STEEL = 'industrialupgrade:baseblockalloy1/molybdenum_steel'
    const GLASS = 'industrialupgrade:blockresource/tempered_glass'
    const PRECISION = 'kubejs:machined_precision_part'
    const COMPONENT = 'kubejs:precision_component_group'

    // 先清掉 NC 的原配方，再按本包材料重写；一条一个 id，方便以后查。
    const REWRITE = [
        // ---- 反应堆本体 ----
        ['nuclearcraftneohaul:fission_reactor_casing', [
            'SSS',
            'GGG',
            'SSS'
        ], { S: STEEL_PLATE, G: GRAPHITE }, 8],
        ['nuclearcraftneohaul:fission_glass', [
            'TBT',
            'BLB',
            'TBT'
        ], { T: GLASS, B: BORON_PLATE, L: LEAD_PLATE }, 8],
        ['nuclearcraftneohaul:fission_fuel_cell', [
            'PPP',
            'PGP',
            'PPP'
        ], { P: STAINLESS, G: GRAPHITE }, 4],
        ['nuclearcraftneohaul:fission_fuel_chamber', [
            'PPP',
            'P P',
            'PPP'
        ], { P: STEEL_PLATE }, 4],
        ['nuclearcraftneohaul:fission_fuel_vessel', [
            'PPP',
            'P P',
            'PPP'
        ], { P: STAINLESS }, 4],

        // ---- 三台控制器：加工中心的精密加工件是共同门槛 ----
        ['nuclearcraftneohaul:solid_fuel_fission_controller', [
            'PLP',
            'MSM',
            'PLP'
        ], { P: STEEL_PLATE, L: LEAD_PLATE, M: PRECISION, S: STAINLESS }, 1],
        ['nuclearcraftneohaul:turbine_controller', [
            'PMP',
            'MSM',
            'PMP'
        ], { P: TITANIUM_PLATE, M: PRECISION, S: INCONEL }, 1],
        ['nuclearcraftneohaul:heat_exchanger_controller', [
            'PMP',
            'MSM',
            'PMP'
        ], { P: NICKEL_PLATE, M: PRECISION, S: MOLY_STEEL }, 1],

        // ---- 涡轮：壳体耐热、叶片吃钛与因科镍 ----
        ['nuclearcraftneohaul:turbine_casing', [
            'III',
            'SSS',
            'III'
        ], { I: INCONEL, S: STAINLESS }, 8],
        ['nuclearcraftneohaul:turbine_glass', [
            'TBT',
            'BLB',
            'TBT'
        ], { T: GLASS, B: BORON_PLATE, L: LEAD_PLATE }, 8],
        ['nuclearcraftneohaul:steel_turbine_rotor_blade', [
            'PP',
            'PP'
        ], { P: STEEL_PLATE }, 4],
        ['nuclearcraftneohaul:extreme_alloy_turbine_rotor_blade', [
            'PP',
            'PP'
        ], { P: TITANIUM_PLATE }, 4],
        ['nuclearcraftneohaul:standard_turbine_rotor_stator', [
            'PP',
            'PP'
        ], { P: NICKEL_PLATE }, 4],

        // ---- 热交换器：管束按温度分三档 ----
        ['nuclearcraftneohaul:heat_exchanger_casing', [
            'PPP',
            'PPP',
            'PPP'
        ], { P: MOLY_STEEL }, 8],
        ['nuclearcraftneohaul:heat_exchanger_glass', [
            'TBT',
            'BLB',
            'TBT'
        ], { T: GLASS, B: BORON_PLATE, L: LEAD_PLATE }, 8],
        ['nuclearcraftneohaul:copper_heat_exchanger_tube', [
            'PP',
            'PP'
        ], { P: NICKEL_PLATE }, 4],
        ['nuclearcraftneohaul:hard_carbon_heat_exchanger_tube', [
            'PP',
            'PP'
        ], { P: GRAPHITE }, 4],
        ['nuclearcraftneohaul:thermoconducting_alloy_heat_exchanger_tube', [
            'PP',
            'PP'
        ], { P: MOLY_STEEL }, 4],

        // ---- 燃料循环与辐照 ----
        ['nuclearcraftneohaul:fuel_reprocessor', [
            'PLP',
            'LSL',
            'PCP'
        ], { P: STAINLESS, L: LEAD_PLATE, S: COMPONENT, C: NICKEL_PLATE }, 1],
        ['nuclearcraftneohaul:fission_irradiator', [
            'PGP',
            'GLG',
            'PGP'
        ], { P: STEEL_PLATE, G: GRAPHITE, L: LEAD_PLATE }, 4],

        // ---- 屏蔽与反射：硼、铍、铅、钢 ----
        ['nuclearcraftneohaul:boron_silver_shield', [
            'BLB',
            'LSL',
            'BLB'
        ], { B: BORON_PLATE, L: LEAD_PLATE, S: STEEL_PLATE }, 4],
        ['nuclearcraftneohaul:beryllium_carbon_reflector', [
            'BGB',
            'GBG',
            'BGB'
        ], { B: BERYLLIUM_PLATE, G: GRAPHITE }, 4],
        ['nuclearcraftneohaul:lead_steel_reflector', [
            'LSL',
            'SLS',
            'LSL'
        ], { L: LEAD_PLATE, S: STEEL_PLATE }, 4],

        // ---- 硬质合金件：车床做不动的，只能磨出来或压出来（这里先用碳化钨锭） ----
        ['nuclearcraftneohaul:sic_turbine_rotor_blade', [
            'CC',
            'CC'
        ], { C: CARBIDE_INGOT }, 2]
    ]

    for (const [id, pattern, keys, count] of REWRITE) {
        event.remove({ output: id })
        event.shaped(Item.of(id, count), pattern, keys).id('kubejs:nuclear/' + id.split(':')[1])
    }

    console.info('[核电] 反应堆本体配方已重写：' + REWRITE.length + ' 类（壳/玻璃/燃料件/三台控制器/涡轮/热交换器/后处理/屏蔽反射）')
})
