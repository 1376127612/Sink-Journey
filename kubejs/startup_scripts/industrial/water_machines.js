// ============================================================
// 水处理厂 —— 机器注册（startup）
// ------------------------------------------------------------
// 九台单腔机器，一条工艺链，每台一个配方池，互不干扰：
//
//   多介质过滤机组   water_pretreat    原水 → 过滤水 + 反洗废水
//   钠离子软化器     water_softener    过滤水 → 软化水 + 再生废液
//   混床离子交换器   mixed_bed         过滤水 + 盐酸 + 烧碱 → 去离子水（化学再生，不要电也能跑）
//   反渗透机组       ro_skid           软化水 → 反渗透产水 + 浓水（75% 回收）
//   EDI 电去离子     edi_stage         反渗透产水 → 去离子水 + 浓水（不耗酸碱）
//   超纯水抛光机组   upw_polish        去离子水 → 超纯水（UV 185 nm + 0.1 µm 超滤）
//   晶圆清洗站       wafer_clean       晶圆 + 槽液 + 冲洗水 → 下一段晶圆 + 清洗废液
//   多效蒸馏塔       water_distiller    反渗透产水 + 蒸汽 → 蒸馏水 + 排污
//   废水回收站       wwt_reclaim       废液 + 熟石灰 → 中性排放水 / 回用过滤水 + 污泥
//
// 去离子水有两条并列路线，这是现实里的老厂与新厂之分：
//   混床（50 年代就有，靠盐酸 + 烧碱再生，机器本身不吃电）
//   RO + EDI（电力时代起，只吃电，没有酸碱废水）
// 超纯水只有一条：EDI/混床 → UV + 超滤抛光，18.2 MΩ·cm 不是混床单独能做到的。
// 蒸馏水是另一条支线：离子路线把盐拿走，热法把挥发物拿走，液体合成器的冷却剂要的是后者。
//
// 结构与配方：server_scripts/industrial/water_treatment.js
// 晶圆清洗：server_scripts/silicon/wafer_clean.js
// 设计文档：kubejs/docs/WATER_TREATMENT.md
// ============================================================

MMCREvents.startup(event => {
    // id / 中文名键 / 外观方块
    const MACHINES = [
        ['water_pretreat', 'industrialupgrade:blockresource/bronze_block'],
        ['water_softener', 'industrialupgrade:blockresource/steel_block'],
        ['mixed_bed', 'industrialupgrade:blockresource/steel_block'],
        ['ro_skid', 'industrialupgrade:baseblockalloy/stainless_steel'],
        ['edi_stage', 'industrialupgrade:baseblockalloy/inconel'],
        ['upw_polish', 'industrialupgrade:baseblockingot/titanium'],
        ['wafer_clean', 'industrialupgrade:baseblockalloy/stainless_steel'],
        ['water_distiller', 'industrialupgrade:baseblockalloy/stainless_steel'],
        ['wwt_reclaim', 'industrialupgrade:blockresource/steel_block']
    ]

    // Rhino 会把循环体里的 const 提到函数作用域，循环里只留调用
    const add = (id, skin) => {
        event.createMachine('sinkjourney:' + id)
            .displayNameKey('machine.sinkjourney.' + id)
            .recipePool('sinkjourney:' + id)
            .appearance(skin)
            .register()
    }

    for (const [id, skin] of MACHINES) add(id, skin)

    console.info('[水处理] 九台机器已注册：预处理 / 软化 / 混床 / RO / EDI / 抛光 / 蒸馏 / 晶圆清洗 / 废水回收')
})
