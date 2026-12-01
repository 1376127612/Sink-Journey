// ============================================================
// 核燃料线 —— 物料（startup）
// ------------------------------------------------------------
// 设计说明：kubejs/docs/NUCLEAR_LINE.md §6.1 / §6.1b
//
// 现实链：铀矿 → 浸出 → 黄饼(U3O8) → 氟化 → UF6 → 离心 → 铀-235 / 铀-238
//         → 芯块 → 包壳 → 燃料棒 → NC 燃料件
//
// 这份文件只留"本包独有的东西"：
//
//   pellet_*      六种芯块（氧化 / 氮化 / 锆合金 / 钍 / U-233 / 高浓 / 钚 / MOX）
//   cladding_tube 锆合金包壳管
//   fuel_rod_*    六类燃料棒
//   thorium_nitrate (fluid) 硝酸钍溶液，Mek 没有硝酸盐溶液，只能自己开
//
// 黄饼、氢氟酸、UF6、铀-235 / 铀-238 全用现成的：
//   mekanism:yellow_cake_uranium / mekanism:hydrofluoric_acid /
//   mekanism:uranium_hexafluoride / nuclearcraftneohaul:uranium_235 / uranium_238
// Mek 的化学品本来就有流体形态（蒸发器 / 冷凝器两头转），所以不必再注册一份。
//
// 改完要**完全重启**。
// ============================================================

StartupEvents.registry('item', event => {
    event.create('pellet_ox')
        .tooltip('§7UO2 陶瓷芯块：压制后 1500 ℃ 烧结，密度到 95% 才装管')

    event.create('pellet_ni')
        .tooltip('§7UN 芯块：铀密度比氧化物高，导热好，代价是制粉要惰性气氛')

    event.create('pellet_za')
        .tooltip('§7U-Zr 金属芯块：钠冷快堆的老配方，铸态不用烧结')

    event.create('cladding_tube')
        .tooltip('§7Zr-4 薄壁管：车镗出来的，壁厚决定能烧多久')

    event.create('fuel_rod_ox')
        .tooltip('§7八块芯块装进一根包壳、两端焊死——这一根才是一个燃料件')

    event.create('fuel_rod_ni')
        .tooltip('§7八块氮化物芯块 + 锆包壳；同样的堆型，出力更高')

    event.create('fuel_rod_za')
        .tooltip('§7八块 U-Zr 芯块 + 锆包壳；金属燃料的导热最好')

    // ---- 钍基：ThO2 芯块与 U-233 芯块（稀土渣 → 硝酸钍 → 芯块 → 棒） ----
    event.create('pellet_th')
        .tooltip('§7ThO2 芯块：增殖层的料，烧完出 U-233')

    event.create('fuel_rod_th')
        .tooltip('§7八块氧化钍芯块 + 锆包壳；tbu 增殖棒由它装出来')

    event.create('pellet_u233')
        .tooltip('§7钍棒后处理回收的 U-233 再压成芯块：这是钍链自己长出来的燃料')

    event.create('fuel_rod_u233')
        .tooltip('§7八块 U-233 芯块 + 锆包壳；leu_233 一族由它装出来')

    // ---- 第二代：高浓釉、钚与 MOX 的芯块与棒 ----
    event.create('pellet_heu')
        .tooltip('§7U-235 20% 以上的 UO2 芯块：第二代的功率来源，也是临界安全的红线')

    event.create('pellet_pu')
        .tooltip('§7PuO2 芯块：从乏燃料里萃出来的钚，压片烧结后就是 MOX 的一半')

    event.create('pellet_mox')
        .tooltip('§7钚与铀混合氧化物：不新开矿也能出第二代燃料')

    event.create('fuel_rod_heu')
        .tooltip('§7八块高浓铀芯块 + 锆包壳')

    event.create('fuel_rod_pu')
        .tooltip('§7八块钚芯块 + 锆包壳；比铀燃料更"毒"，屏蔽要跟上')

    event.create('fuel_rod_mox')
        .tooltip('§7八块 MOX 芯块 + 锆包壳；闭式循环的成品')

    console.info('[核电] 燃料线物料已注册：六种芯块 / 包壳管 / 六种燃料棒（铀同位素用 NC 的）')
})

StartupEvents.registry('fluid', event => {
    const addFluid = (id, name, tint, density, viscosity) => {
        event.create(id, 'thin')
            .renderType('translucent')
            .tint(tint)
            .type(type => {
                type.renderType('translucent')
                    .density(density)
                    .viscosity(viscosity)
                    .temperature(300)
            })
    }

    // 氢氟酸与 UF6 都用 Mek 的（mekanism:hydrofluoric_acid / mekanism:uranium_hexafluoride），
    // Mek 的化学品本来就有流体形态，蒸发器/冷凝器两头都能转，不必再注册一份。
    addFluid('thorium_nitrate', '硝酸钍溶液', 0xCBB48A, 1300, 500)

    console.info('[核电] 燃料线流体已注册：硝酸钍（氢氟酸与 UF6 走 Mek 的流体形态）')
})
