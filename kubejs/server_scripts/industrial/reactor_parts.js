// ============================================================
// 反应器内件 —— 回收配方（元件 ↔ 合金块只留「拆回块」这一边）
// ------------------------------------------------------------
// v3 起元件（催化剂 / 耐压容器 / 炉管 / 塔板 / 催化剂床 / 树脂 / 搅拌桨 / 衬里）
// 只在装配线上做：8 块合金 + 两路工艺液体 → 16 件，见 industrial/assembly_line.js §二。
//
// 合成格里原来那套「一块合金 ↔ 一件元件」的双向配方已经拆掉：
// 机器件不该在九宫格里点出来。留下的是**拆回块**这一边——
// 换档、拆机器、做错的零件，都能一顿拆回合金块重新上机，不掉材料。
//
// 拆回只回一块：元件是加工件，回炉只认它的金属，不认上面的工序。
// ============================================================

ServerEvents.recipes(event => {
    // 元件 id → 拆回去的合金块（与 assembly_line.js 的 PART_FAMILIES 同一张表）
    const PARTS = {
        catalyst_nickel_alumina: 'industrialupgrade:baseblockalloy/inconel',
        catalyst_iron_chromia: 'industrialupgrade:blockresource/steel_block',
        catalyst_copper_zinc: 'industrialupgrade:baseblockalloy/stainless_steel',
        catalyst_vanadia: 'industrialupgrade:baseblockingot/vanadium',
        catalyst_iron_promoted: 'industrialupgrade:baseblockalloy1/cobalt_chrome',
        catalyst_platinum_rhodium: 'industrialupgrade:baseblockingot/electrum',

        pressure_vessel_forged_steel: 'industrialupgrade:blockresource/steel_block',
        pressure_vessel_multilayer: 'industrialupgrade:baseblockalloy/stainless_steel',
        pressure_vessel_wire_wound: 'industrialupgrade:baseblockingot/titanium',

        furnace_tube_steel: 'industrialupgrade:blockresource/steel_block',
        furnace_tube_molybdenum: 'industrialupgrade:baseblockalloy1/molybdenum_steel',
        furnace_tube_inconel: 'industrialupgrade:baseblockalloy/inconel',
        furnace_tube_titanium: 'industrialupgrade:baseblockingot/titanium',

        tray_steel: 'industrialupgrade:blockresource/steel_block',
        tray_stainless: 'industrialupgrade:baseblockalloy/stainless_steel',
        tray_inconel: 'industrialupgrade:baseblockalloy/inconel',
        tray_titanium: 'industrialupgrade:baseblockingot/titanium',

        catalyst_bed_silica_alumina: 'industrialupgrade:blockresource/steel_block',
        catalyst_bed_molecular_sieve: 'industrialupgrade:baseblockalloy/stainless_steel',
        catalyst_bed_pt_re: 'industrialupgrade:baseblockalloy1/cobalt_chrome',

        resin_gel: 'industrialupgrade:blockresource/tempered_glass',
        resin_macroporous: 'industrialupgrade:baseblockalloy/stainless_steel',

        agitator_paddle: 'industrialupgrade:blockresource/steel_block',
        agitator_turbine: 'industrialupgrade:baseblockalloy/stainless_steel',
        agitator_ribbon: 'industrialupgrade:baseblockalloy/inconel',

        lining_glass: 'industrialupgrade:blockresource/tempered_glass',
        lining_stainless: 'industrialupgrade:baseblockalloy/stainless_steel',
        lining_titanium: 'industrialupgrade:baseblockingot/titanium'
    }

    for (const id in PARTS) {
        event.shapeless(PARTS[id], ['kubejs:' + id]).id('kubejs:reactor_parts/' + id + '_back')
    }

    console.info('[化工] 反应器内件回收 28 条（元件 → 合金块）；制造已全部迁到装配线')
})
