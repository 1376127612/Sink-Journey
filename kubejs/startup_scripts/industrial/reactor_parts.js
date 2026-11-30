// ============================================================
// 反应器内件 —— 专用元件方块
// ------------------------------------------------------------
// 内件不再拿 IU 的合金块凑：每一种内件都是一个自己的方块（有名字、有贴图、有配方），
// 槽里放的就是那个零件本身。这样 JEI 里「钛块」只表示一坨钛，
// 「钛炉管 / 钛衬里 / 钛塔板」才是三件不同的东西——同一种金属，三种零件，三种用途。
//
//   族          元件
//   催化剂      nickel_alumina（镍转化）/ iron_chromia（铁铬变换）/ copper_zinc（铜锌合成）/
//               vanadia（钒氧化）/ iron_promoted（熔铁合成）/ platinum_rhodium（铂铑网）
//   耐压容器    forged_steel（锻钢整体）/ multilayer（多层包扎）/ wire_wound（绕带式）
//   炉管        steel / molybdenum / inconel / titanium
//   塔板        steel / stainless / inconel / titanium
//   催化剂床    silica_alumina / molecular_sieve / pt_re
//   树脂        gel / macroporous
//   搅拌器      paddle（桨式）/ turbine（涡轮）/ ribbon（螺带）
//   衬里        glass（搪玻璃）/ stainless / titanium
//
// 贴图：kubejs/assets/kubejs/textures/block/reactor_part/<id>.png
//       生成脚本 kubejs/tools/gen_reactor_parts.py（底板 + 族符号，按材料上色）
// 配方：server_scripts/industrial/reactor_parts.js（与原来的合金块 1:1 互换，不掉成本）
// 注册的等级（state 指向这些方块）：industrial/reactors_v2.js、chemical_reactor.js、
//                                   oil/g1_machines.js
// ============================================================

StartupEvents.registry('block', event => {
    const PARTS = [
        // 催化剂
        'catalyst_nickel_alumina',
        'catalyst_iron_chromia',
        'catalyst_copper_zinc',
        'catalyst_vanadia',
        'catalyst_iron_promoted',
        'catalyst_platinum_rhodium',
        // 耐压容器
        'pressure_vessel_forged_steel',
        'pressure_vessel_multilayer',
        'pressure_vessel_wire_wound',
        // 裂解炉管
        'furnace_tube_steel',
        'furnace_tube_molybdenum',
        'furnace_tube_inconel',
        'furnace_tube_titanium',
        // 蒸馏塔板
        'tray_steel',
        'tray_stainless',
        'tray_inconel',
        'tray_titanium',
        // 催化剂床
        'catalyst_bed_silica_alumina',
        'catalyst_bed_molecular_sieve',
        'catalyst_bed_pt_re',
        // 离子交换树脂
        'resin_gel',
        'resin_macroporous',
        // 搅拌器
        'agitator_paddle',
        'agitator_turbine',
        'agitator_ribbon',
        // 衬里
        'lining_glass',
        'lining_stainless',
        'lining_titanium'
    ]

    for (const id of PARTS) {
        event.create(id)
            .soundType('metal')
            .hardness(3)
            .resistance(6)
            .requiresTool()
            .tag('minecraft:mineable/pickaxe')
            .texture('kubejs:block/reactor_part/' + id)
            // 必须显式给 item：KubeJS 的方块默认不注册 BlockItem，配方里的 kubejs:<id> 就解析不到，
            // /reload 时整条 ServerEvents.recipes 会报 "Failed to read ItemStack"。
            .item(item => item)
    }
})
