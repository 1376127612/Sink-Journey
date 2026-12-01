// ============================================================
// 核燃料线 —— 物料（startup）
// ------------------------------------------------------------
// 设计说明：kubejs/docs/NUCLEAR_LINE.md §6.1（P6）
//
// 现实链：铀矿 → 硫酸浸出 → 黄饼(U3O8) → 氢氟酸氟化 → UF6 →
//        离心级联 → 低浓 UF6 → 氢还原 → 低浓铀金属
//
//   yellowcake              黄饼          U3O8，浸出沉淀出来的黄色粉
//   uf6  (fluid)            六氟化铀      唯一能气化的铀化合物，离心浓缩只认它
//   uf6_le / uf6_du (fluid) 低浓 / 贫化 UF6
//   uranium_low_enriched    低浓铀        3.5% U-235，做成芯块之前的金属态
//
// 氟化氢也是本文件注册的：萤石 + 硫酸 → HF，这条反应 NC 没有，主线也没有。
// 改完要**完全重启**。
// ============================================================

StartupEvents.registry('item', event => {
    event.create('yellowcake')
        .displayName('黄饼')
        .tooltip('§7U3O8 粗制品：硫酸浸出、萃取、过氧化氢沉淀出来的黄色粉')

    event.create('uranium_low_enriched')
        .displayName('低浓铀')
        .tooltip('§7U-235 约 3.5% 的金属铀，压成芯块才能进堆')

    event.create('uranium_high_enriched')
        .displayName('高浓铀')
        .tooltip('§7U-235 20% 以上：第二代燃料的入口，也是临界安全的红线')

    event.create('pellet_ox')
        .displayName('氧化铀芯块')
        .tooltip('§7UO2 陶瓷芯块：压制后 1500 ℃ 烧结，密度到 95% 才装管')

    event.create('pellet_ni')
        .displayName('氮化铀芯块')
        .tooltip('§7UN 芯块：铀密度比氧化物高，导热好，代价是制粉要惰性气氛')

    event.create('pellet_za')
        .displayName('铀锆合金芯块')
        .tooltip('§7U-Zr 金属芯块：钠冷快堆的老配方，铸态不用烧结')

    event.create('cladding_tube')
        .displayName('锆合金包壳管')
        .tooltip('§7Zr-4 薄壁管：车镗出来的，壁厚决定能烧多久')

    event.create('fuel_rod_ox')
        .displayName('燃料棒（氧化物）')
        .tooltip('§7八块芯块装进一根包壳、两端焊死——这一根才是一个燃料件')

    event.create('fuel_rod_ni')
        .displayName('燃料棒（氮化物）')
        .tooltip('§7八块氮化物芯块 + 锆包壳；同样的堆型，出力更高')

    event.create('fuel_rod_za')
        .displayName('燃料棒（合金）')
        .tooltip('§7八块 U-Zr 芯块 + 锆包壳；金属燃料的导热最好')

    // ---- 钍基：ThO2 芯块与 U-233 芯块（稀土渣 → 硝酸钍 → 芯块 → 棒） ----
    event.create('pellet_th')
        .displayName('氧化钍芯块')
        .tooltip('§7ThO2 芯块：增殖层的料，烧完出 U-233')

    event.create('fuel_rod_th')
        .displayName('燃料棒（钍基）')
        .tooltip('§7八块氧化钍芯块 + 锆包壳；tbu 增殖棒由它装出来')

    event.create('pellet_u233')
        .displayName('铀-233 芯块')
        .tooltip('§7钍棒后处理回收的 U-233 再压成芯块：这是钍链自己长出来的燃料')

    event.create('fuel_rod_u233')
        .displayName('燃料棒（铀-233）')
        .tooltip('§7八块 U-233 芯块 + 锆包壳；leu_233 一族由它装出来')

    // ---- 第二代：高浓釉、钚与 MOX 的芯块与棒 ----
    event.create('pellet_heu')
        .displayName('高浓铀芯块')
        .tooltip('§7U-235 20% 以上的 UO2 芯块：第二代的功率来源，也是临界安全的红线')

    event.create('pellet_pu')
        .displayName('钚芯块')
        .tooltip('§7PuO2 芯块：从乏燃料里萃出来的钚，压片烧结后就是 MOX 的一半')

    event.create('pellet_mox')
        .displayName('MOX 芯块')
        .tooltip('§7钚与铀混合氧化物：不新开矿也能出第二代燃料')

    event.create('fuel_rod_heu')
        .displayName('燃料棒（高浓铀）')
        .tooltip('§7八块高浓铀芯块 + 锆包壳')

    event.create('fuel_rod_pu')
        .displayName('燃料棒（钚）')
        .tooltip('§7八块钚芯块 + 锆包壳；比铀燃料更"毒"，屏蔽要跟上')

    event.create('fuel_rod_mox')
        .displayName('燃料棒（MOX）')
        .tooltip('§7八块 MOX 芯块 + 锆包壳；闭式循环的成品')

    console.info('[核电] 燃料线物料已注册：黄饼 / 高低浓铀 / 六种芯块 / 包壳管 / 六种燃料棒')
})

StartupEvents.registry('fluid', event => {
    const addFluid = (id, name, tint, density, viscosity) => {
        event.create(id, 'thin')
            .displayName(name)
            .renderType('translucent')
            .tint(tint)
            .type(type => {
                type.displayName(name)
                type.renderType('translucent')
                    .density(density)
                    .viscosity(viscosity)
                    .temperature(300)
            })
    }

    // HF：萤石 + 硫酸出来的无色发烟液体，玻璃会被它咬，所以只走钢/塑料衬里
    addFluid('hydrofluoric_acid', '氢氟酸', 0xE6F0F2, 1200, 400)

    // UF6：常温是白色结晶，工艺温度下是气体；离心机只吃这种形态
    addFluid('uf6', '六氟化铀', 0xD9E2B4, 5000, 200)
    addFluid('uf6_le', '低浓六氟化铀', 0xC9DE9E, 5000, 200)
    addFluid('uf6_du', '贫化六氟化铀', 0x9FAE7C, 5000, 200)
    addFluid('uf6_he', '高浓六氟化铀', 0xBEDC86, 5000, 200)
    addFluid('thorium_nitrate', '硝酸钍溶液', 0xCBB48A, 1300, 500)

    console.info('[核电] 燃料线流体已注册：氢氟酸 / UF6 三档 / 硝酸钍')
})
