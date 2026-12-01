// ============================================================
// 水处理厂 —— JEI 说明（client）
// 机器注册：startup_scripts/industrial/water_machines.js
// 结构与配方：server_scripts/industrial/water_treatment.js
// 晶圆清洗：server_scripts/silicon/wafer_clean.js
// 设计文档：kubejs/docs/WATER_TREATMENT.md
// ============================================================

RecipeViewerEvents.addInformation('item', event => {
    const MACHINES = [
        'water_pretreat',
        'water_softener',
        'mixed_bed',
        'ro_skid',
        'edi_stage',
        'upw_polish',
        'water_distiller',
        'wafer_clean',
        'wwt_reclaim'
    ]

    // 每台一条自己的口径，后面统一挂一条水的分级与衡算
    for (const id of MACHINES) {
        event.add('mmcr:' + id + '_controller', [
            Text.translatable('jei.kubejs.' + id + '.info'),
            Text.translatable('jei.kubejs.water_common.info')
        ])
    }

    // 耗材：说清"什么时候换"，否则玩家会一直塞同一批料
    event.add('kubejs:ion_exchange_resin', [
        Text.translatable('jei.kubejs.water_common.info')
    ])
    event.add('kubejs:ro_membrane', [
        Text.translatable('jei.kubejs.ro_skid.info')
    ])
})
