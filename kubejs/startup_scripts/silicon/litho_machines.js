// ============================================================
// 光刻线（MMCR）—— 机器注册（startup）
// ------------------------------------------------------------
// 四台光刻机按 IU 自己的四档机器走，和化学反应釜 / 塔器同一套口径：
//
//   机器                IU 档   时代            光源              机台外观
//   sinkjourney:litho_mk1  基础   L1 基础电力     g 线 436 nm      基础机身
//   sinkjourney:litho_mk2  改良   L2 改良电力     i 线 365 nm      改良机身
//   sinkjourney:litho_mk3  高级   L3 高级电力     KrF 248 nm       因科镍外壳
//   sinkjourney:litho_mk4  完美   L4 完美 / 光子  ArF 浸没 193 nm  雷内外壳
//
// 另有一台晶圆切割机 wafer_dicer：吃曝光晶圆 + 规格单，切出 IU 的 QFP / SOIC 芯片件。
//
// 能印多细由 λ/NA 算，配方表见 server_scripts/silicon/litho_recipes.js；
// 结构（机壳 / 分级仓 / 能量仓）见 server_scripts/silicon/litho_structure.js；
// 数值口径：tools/gen_chip_overhaul.py。
// ============================================================

MMCREvents.startup(event => {
    const MACHINES = [
        ['wafer_dicer', 'industrialupgrade:blockresource/steel_block'],
        ['litho_mk1', 'industrialupgrade:blockresource/machine'],
        ['litho_mk2', 'industrialupgrade:blockresource/advanced_machine'],
        ['litho_mk3', 'industrialupgrade:baseblockalloy/inconel'],
        ['litho_mk4', 'industrialupgrade:baseblockalloy1/superalloy_rene']
    ]

    for (const [id, skin] of MACHINES) {
        event.createMachine(`sinkjourney:${id}`)
            .displayNameKey(`machine.sinkjourney.${id}`)
            .recipePool(`sinkjourney:${id}`)
            .appearance(skin)
            .register()
    }
})
