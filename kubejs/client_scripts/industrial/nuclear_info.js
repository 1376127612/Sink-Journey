// ============================================================
// 核燃料 —— JEI 说明（client）
// ------------------------------------------------------------
// 数值表由 kubejs/tools/gen_nuclear_fuels.py 生成：
//   kubejs/data/nuclearcraftneohaul/recipe/solid_fission/*.json
// 口径：单锭能量按代抬（12 / 36 / 100 MH），形态只决定功率与换料周期。
// 循环效率见 QMD 指南 “Turbine Cycles”：1.0 → 2.75 RF/H，核合成腔 5.5 RF/H。
// ============================================================

RecipeViewerEvents.addInformation('item', event => {
    var FUEL_GENS = [
        { key: 'jei.kubejs.nc_fuel.gen1', ids: [
        'nuclearcraftneohaul:leu_233_ni',
        'nuclearcraftneohaul:leu_233_ox',
        'nuclearcraftneohaul:leu_233_za',
        'nuclearcraftneohaul:leu_235_ni',
        'nuclearcraftneohaul:leu_235_ox',
        'nuclearcraftneohaul:leu_235_za',
        'nuclearcraftneohaul:tbu_ni',
        'nuclearcraftneohaul:tbu_ox',
        'nuclearcraftneohaul:tbu_za'
        ] },
        { key: 'jei.kubejs.nc_fuel.gen2', ids: [
        'nuclearcraftneohaul:hep_239_ni',
        'nuclearcraftneohaul:hep_239_ox',
        'nuclearcraftneohaul:hep_239_za',
        'nuclearcraftneohaul:hep_241_ni',
        'nuclearcraftneohaul:hep_241_ox',
        'nuclearcraftneohaul:hep_241_za',
        'nuclearcraftneohaul:heu_233_ni',
        'nuclearcraftneohaul:heu_233_ox',
        'nuclearcraftneohaul:heu_233_za',
        'nuclearcraftneohaul:heu_235_ni',
        'nuclearcraftneohaul:heu_235_ox',
        'nuclearcraftneohaul:heu_235_za',
        'nuclearcraftneohaul:lep_239_ni',
        'nuclearcraftneohaul:lep_239_ox',
        'nuclearcraftneohaul:lep_239_za',
        'nuclearcraftneohaul:lep_241_ni',
        'nuclearcraftneohaul:lep_241_ox',
        'nuclearcraftneohaul:lep_241_za',
        'nuclearcraftneohaul:mix_239_ni',
        'nuclearcraftneohaul:mix_239_ox',
        'nuclearcraftneohaul:mix_239_za',
        'nuclearcraftneohaul:mix_241_ni',
        'nuclearcraftneohaul:mix_241_ox',
        'nuclearcraftneohaul:mix_241_za'
        ] },
        { key: 'jei.kubejs.nc_fuel.gen3', ids: [
        'nuclearcraftneohaul:hea_242_ni',
        'nuclearcraftneohaul:hea_242_ox',
        'nuclearcraftneohaul:hea_242_za',
        'nuclearcraftneohaul:heb_248_ni',
        'nuclearcraftneohaul:heb_248_ox',
        'nuclearcraftneohaul:heb_248_za',
        'nuclearcraftneohaul:hecf_249_ni',
        'nuclearcraftneohaul:hecf_249_ox',
        'nuclearcraftneohaul:hecf_249_za',
        'nuclearcraftneohaul:hecf_251_ni',
        'nuclearcraftneohaul:hecf_251_ox',
        'nuclearcraftneohaul:hecf_251_za',
        'nuclearcraftneohaul:hecm_243_ni',
        'nuclearcraftneohaul:hecm_243_ox',
        'nuclearcraftneohaul:hecm_243_za',
        'nuclearcraftneohaul:hecm_245_ni',
        'nuclearcraftneohaul:hecm_245_ox',
        'nuclearcraftneohaul:hecm_245_za',
        'nuclearcraftneohaul:hecm_247_ni',
        'nuclearcraftneohaul:hecm_247_ox',
        'nuclearcraftneohaul:hecm_247_za',
        'nuclearcraftneohaul:hen_236_ni',
        'nuclearcraftneohaul:hen_236_ox',
        'nuclearcraftneohaul:hen_236_za',
        'nuclearcraftneohaul:lea_242_ni',
        'nuclearcraftneohaul:lea_242_ox',
        'nuclearcraftneohaul:lea_242_za',
        'nuclearcraftneohaul:leb_248_ni',
        'nuclearcraftneohaul:leb_248_ox',
        'nuclearcraftneohaul:leb_248_za',
        'nuclearcraftneohaul:lecf_249_ni',
        'nuclearcraftneohaul:lecf_249_ox',
        'nuclearcraftneohaul:lecf_249_za',
        'nuclearcraftneohaul:lecf_251_ni',
        'nuclearcraftneohaul:lecf_251_ox',
        'nuclearcraftneohaul:lecf_251_za',
        'nuclearcraftneohaul:lecm_243_ni',
        'nuclearcraftneohaul:lecm_243_ox',
        'nuclearcraftneohaul:lecm_243_za',
        'nuclearcraftneohaul:lecm_245_ni',
        'nuclearcraftneohaul:lecm_245_ox',
        'nuclearcraftneohaul:lecm_245_za',
        'nuclearcraftneohaul:lecm_247_ni',
        'nuclearcraftneohaul:lecm_247_ox',
        'nuclearcraftneohaul:lecm_247_za',
        'nuclearcraftneohaul:len_236_ni',
        'nuclearcraftneohaul:len_236_ox',
        'nuclearcraftneohaul:len_236_za'
        ] }
    ]

    FUEL_GENS.forEach(function (gen, i) {
        var text = Text.translatable(gen.key)
        for (var j = 0; j < gen.ids.length; j++) {
            if (!Item.exists(gen.ids[j])) {
                console.warn('[核电] 燃料 id 不存在，已跳过：' + gen.ids[j])
                continue
            }
            event.add(gen.ids[j], [text])
        }
    })

    var CONTROLLERS = [
        'nuclearcraftneohaul:solid_fuel_fission_controller',
        'nuclearcraftneohaul:pebble_bed_fission_controller',
        'nuclearcraftneohaul:molten_salt_fission_controller',
        'nuclearcraftneohaul:turbine_controller',
        'nuclearcraftneohaul:heat_exchanger_controller'
    ]

    for (var k = 0; k < CONTROLLERS.length; k++) {
        if (!Item.exists(CONTROLLERS[k])) {
            console.warn('[核电] 机器 id 不存在，已跳过：' + CONTROLLERS[k])
            continue
        }
        event.add(CONTROLLERS[k], [
            Text.translatable('jei.kubejs.nc_reactor.info1'),
            Text.translatable('jei.kubejs.nc_reactor.info2')
        ])
    }
})
