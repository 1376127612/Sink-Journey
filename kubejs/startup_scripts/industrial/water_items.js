// ============================================================
// 水处理厂 —— 物料与流体注册（startup）
// ------------------------------------------------------------
// 只注册东西，不做配方。配方在 server_scripts/industrial/water_treatment.js，
// 晶圆清洗在 server_scripts/silicon/wafer_clean.js，设计说明：kubejs/docs/WATER_TREATMENT.md
//
// 流体按真实水质分级，名字不是"净水 1/2/3"，而是工艺段的名字：
//   filtered_water      过滤水       多介质 + 活性炭后：浊度 < 1 NTU、余氯 0、SDI < 5
//   soft_water          软化水       钠离子交换后：总硬度 < 1 mg/L（以 CaCO₃ 计）
//   ro_permeate         反渗透产水    两级 RO 透过水：电导率 < 10 µS/cm，脱盐率 ≥ 98%
//   di_water            去离子水      混床 / EDI 出水：电阻率 10–18 MΩ·cm
//   upw                 超纯水        抛光后：18.2 MΩ·cm、TOC < 5 ppb、颗粒 < 1/mL
//   ro_concentrate      反渗透浓水    回收率 75% 的另一侧：TDS 1500–3000 mg/L
//   spent_regenerant    再生废液      软化器 / 混床再生下来的高盐、高酸碱废水
//   filter_backwash     反洗废水      多介质反冲洗水，含悬浮物
//   sc_waste            清洗废液      晶圆 SC-1 / SC-2 / DHF 三步下来的废液（含 NH₄⁺、Cl⁻、F⁻）
//   neutral_effluent    中性排放水    废水站中和、除氟后的达标水（pH 6–9）
//   sc1_concentrate     SC-1 浓缩液   NH₄OH : H₂O₂ = 1 : 1，现场兑 5 倍水成 1 : 1 : 5 碱洗槽
//   sc2_concentrate     SC-2 浓缩液   HCl : H₂O₂ = 1 : 1，现场兑 8 倍水成 1 : 1 : 8 酸洗槽
//   dhf_bath            稀释氢氟酸    HF : H₂O = 1 : 50，剥自然氧化层
//   cutting_fluid       水基切削液    5% 矿物油乳化液，用软化水配（硬水会把乳化液打散）
//
// 耗材全是真实净化工艺里的那一件：
//   quartz_dust（石英砂滤料）、activated_carbon（颗粒活性炭）、ion_exchange_resin（树脂）、
//   ro_membrane（卷式膜元件）、filter_cartridge（5 µm 保安滤芯）、uf_module（0.1 µm 中空纤维）、
//   uv_lamp（185 nm 低压汞灯）、antiscalant（六偏磷酸钠阻垢剂）、chemical_sludge（化学污泥）
//
// 贴图复用 IU 现有材质（kubejs/assets/kubejs/models/item/<id>.json），缺图只会发白。
// 改完本文件要**完全重启**。
// ============================================================

StartupEvents.registry('item', event => {
    // 名字只在语言文件里（item.kubejs.<id>），注册代码只写 id：
    // displayName 写死的话 en_us 永远是中文，任务书与 JEI 按 key 找名字也会落空。
    const addItem = (id, tip) => {
        const it = event.create(id)
        if (tip) it.tooltip(tip)
    }

    // ---- 净水耗材 ----
    addItem('activated_carbon',
        '§7煤质或椰壳炭经 800–900℃ 水蒸气活化：比表面 900–1200 m²/g，专吸余氯与有机物')
    addItem('ion_exchange_resin',
        '§7磺化苯乙烯-二乙烯苯共聚物：钠型做软化，H⁺/OH⁻ 型做混床，失效后酸碱再生')
    addItem('ro_membrane',
        '§7卷式复合膜：聚酰胺脱盐层 + 聚砜支撑 + 无纺聚酯底层，单支脱盐率 99.5%')
    addItem('filter_cartridge',
        '§7熔喷聚丙烯 5 µm，装在高压泵前，拦住会划伤膜面的颗粒')
    addItem('uf_module',
        '§7中空纤维 0.1 µm：抛光段拦细菌与微粒，出水颗粒 < 1 个/mL')
    addItem('uv_lamp',
        '§7185 nm 低压汞灯：光解有机物把 TOC 打到 5 ppb 以下，套管必须用合成石英')
    addItem('antiscalant',
        '§7六偏磷酸钠：按 3–5 mg/L 投加，把钙镁锁在溶液里，不让它们在膜面上结垢')
    addItem('chemical_sludge',
        '§7中和与除氟的沉淀物：CaF₂、CaCO₃ 与氢氧化物混在一起；干基可当萤石粉回用，湿态是危废')

    // ---- 晶圆清洗的三段状态（每种纯度一套，纯度不能被洗掉）----
    // 干进湿出：sc1 碱洗 → sc2 酸洗 → clean（DHF + 终洗）才进光刻机。
    const GRADES = [
        ['6n', '区熔 + 直拉'],
        ['9n', '改良西门子'],
        ['11n', '硅烷裂解'],
        ['12n', '磁控直拉']
    ]
    for (const [id, source] of GRADES) {
        addItem('wafer_sc1_' + id,
            '§7SC-1（NH₄OH + H₂O₂ + H₂O，70℃）洗完：颗粒与有机膜被剥离，表面亲水')
        addItem('wafer_sc2_' + id,
            '§7SC-2（HCl + H₂O₂ + H₂O）洗完：金属离子（Fe/Cu/Na）络合带走，来自' + source)
        addItem('wafer_clean_' + id,
            '§7DHF 剥掉自然氧化层、超纯水终洗甩干：进光刻机前唯一合格的状态')
    }

    console.info('[水处理] 耗材 8 种、晶圆清洗状态 12 种已注册')
})

StartupEvents.registry('fluid', event => {
    // 流体显示名要同时设在最外层与 type 上，否则游戏里会退回英文 id
    const addFluid = (id, name, tint, density, viscosity, temperature) => {
        event.create(id, 'thin')
            .displayName(name)
            .renderType('translucent')
            .tint(tint)
            .type(type => {
                type.displayName(name)
                type.renderType('translucent')
                    .density(density)
                    .viscosity(viscosity)
                    .temperature(temperature)
            })
    }

    // ---- 五级产品水 ----
    addFluid('filtered_water', '过滤水', 0x9CC7D8, 1010, 400, 300)
    addFluid('soft_water', '软化水', 0xAED9E6, 1005, 360, 300)
    addFluid('ro_permeate', '反渗透产水', 0xC7E6F0, 1000, 320, 300)
    addFluid('di_water', '去离子水', 0xD8EEF5, 1000, 300, 300)
    addFluid('upw', '超纯水', 0xEAF7FB, 1000, 290, 300)

    // ---- 废水与副产 ----
    addFluid('ro_concentrate', '反渗透浓水', 0x8C8A5E, 1060, 460, 300)
    addFluid('spent_regenerant', '再生废液', 0x7E6E4A, 1120, 520, 320)
    addFluid('filter_backwash', '反洗废水', 0x8B7A66, 1050, 600, 300)
    addFluid('sc_waste', '清洗废液', 0xA8A87C, 1030, 420, 330)
    addFluid('neutral_effluent', '中性排放水', 0x9FB4A8, 1010, 350, 300)

    // ---- 槽液 ----
    // ---- 清洗药液（在清洗站里现场稀释，不是循环槽液）----
    addFluid('sc1_concentrate', 'SC-1 浓缩液', 0xC9D8B8, 1000, 380, 330)
    addFluid('sc2_concentrate', 'SC-2 浓缩液', 0xC9D2DE, 1040, 380, 320)
    addFluid('dhf_bath', '稀释氢氟酸', 0xBFC9CE, 1000, 310, 300)

    // ---- 加工液 ----
    addFluid('cutting_fluid', '水基切削液', 0xB8AC90, 960, 700, 310)

    console.info('[水处理] 流体 14 种已注册：五级产品水 + 五种废水 + 两种清洗增浓液与稀释氢氟酸 + 切削液')
})
