// ============================================================
// 反应器机壳配方（六档）
// ------------------------------------------------------------
// 方块本身由 Sink-Journey-Core 的 SJReactorCasings 注册
// （sinkjourneycore:reactor_casing_<档>，Athena 连通纹理），这里只给配方：
// 四张本档板压出四块壳，一台 5×5×10 的大反应器要一百多块壳，所以按板子算。
//
//   档位    板                                  用在哪
//   机动    create:brass_sheet                 化学反应釜（机动）
//   蒸汽    industrialupgrade:itemplates/steel_plate  化学反应釜（蒸汽）
//   基础    c:plates/steel                     反应器 / 塔器 / 釜（IU 基础）
//   改良    industrialupgrade:itemplates/nickel_plate IU 改良
//   高级    industrialupgrade:itemplates/titanium_plate IU 高级
//   完美    c:plates/niobiumtitanium            IU 完美
//
// 反应器与釜共用这六种壳；换成别档的壳结构组不起来（结构里 X 是方块 id）。
// ============================================================

ServerEvents.recipes(event => {
    const CASINGS = [
        ['kinetic', 'sinkjourneycore:reactor_casing_kinetic', { item: 'create:brass_sheet' }],
        ['steam', 'sinkjourneycore:reactor_casing_steam', { item: 'industrialupgrade:itemplates/steel_plate' }],
        ['basic', 'sinkjourneycore:reactor_casing_basic', { tag: 'c:plates/steel' }],
        ['improved', 'sinkjourneycore:reactor_casing_improved', { item: 'industrialupgrade:itemplates/nickel_plate' }],
        ['advanced', 'sinkjourneycore:reactor_casing_advanced', { item: 'industrialupgrade:itemplates/titanium_plate' }],
        ['perfect', 'sinkjourneycore:reactor_casing_perfect', { tag: 'c:plates/niobiumtitanium' }]
    ]

    for (const [tier, casing, plate] of CASINGS) {
        event.shaped('4x ' + casing, [
            'PP',
            'PP'
        ], {
            P: plate
        }).id('kubejs:casings/' + tier)
    }

    console.info('[化工] 反应器机壳六档配方就绪（机动 / 蒸汽 / IU 基础 / 改良 / 高级 / 完美）')
})
