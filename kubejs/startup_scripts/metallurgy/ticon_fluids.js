// ============================================================
// 匠魂命名空间补齐：TiCon 没有材料的金属，熔体自己注册
// ============================================================
//
// 口径见 kubejs/docs/TICON_INTEGRATION.md §5：熔融金属只留一个 id——
// tconstruct:molten_<metal>。TiCon 3.12.1 自带 54 种熔体，包内还用到的金属里
// 钛、镁、锰、镓、砷、稀土、铪钽铌、米哈洛夫，以及 IU 自己的几种中间合金它没有，
// 这里按同一命名补上：只注册流体（不带方块、不带桶），颜色走底色，
// 标签挂 c:molten_<metal>，让冶炼炉与后续配方都能按标签找。
//
// 升级 TiCon 前先核对：新版本若自带同名熔体，注册会撞 id，那一条会被 catch 住
// 并打一行警告，把对应行删掉即可。
//
// 目标 id 由 iu_short_* / iu_internal_molten* 的 oef 规则指过来，见
// kubejs/data/oef/replacements/。
// ============================================================

StartupEvents.registry('fluid', event => {
    // [金属 id, 中文名, 底色]
    var FLUIDS = [
        ['titanium', '熔融钛', 0xC0C5CA],
        ['magnesium', '熔融镁', 0xD5D5D2],
        ['manganese', '熔融锰', 0xC07A78],
        ['gallium', '熔融镓', 0xC3C9CF],
        ['arsenic', '熔融砷', 0x9AA5AC],
        ['gadolinium', '熔融钆', 0xC9CDD1],
        ['neodymium', '熔融钕', 0xC6B2BE],
        ['yttrium', '熔融钇', 0xC2C6CA],
        ['molybdenum', '熔融钼', 0x8E99A1],
        ['niobium', '熔融铌', 0xA6ADB3],
        ['tantalum', '熔融钽', 0xA8AFB6],
        ['zirconium', '熔融锆', 0xBCC2C7],
        ['hafnium', '熔融铪', 0xB6BBBF],
        ['vanadium', '熔融钒', 0xA7ADB5],
        ['barium', '熔融钡', 0xC6C2A0],
        ['bismuth', '熔融铋', 0xC0C8CC],
        ['strontium', '熔融锶', 0xCDCDC2],
        ['thallium', '熔融铊', 0xB8B2A8],
        ['germanium', '熔融锗', 0xC7C2B0],
        ['iridium', '熔融铱', 0xD2D7DA],
        ['palladium', '熔融钯', 0xCCD1D5],
        ['polonium', '熔融钋', 0xD4C29F],
        ['mikhail', '熔融米哈洛夫', 0x8FA2B6],
        ['aluminium_bronze', '熔融铝青铜', 0xC49A5F],
        ['ferromanganese', '熔融锰铁', 0x7D8185],
        ['iron_titanium', '熔融钛铁', 0xB3A79E],
        ['nichrome', '熔融镍铬', 0xA7A19F]
    ]

    var ok = 0
    var failed = []

    FLUIDS.forEach(function (row) {
        try {
            event.create('tconstruct:molten_' + row[0], 'thin')
                .displayName(row[1])
                .tint(row[2])
                .noBlock()
                .noBucket()
                .tag(['c:molten_' + row[0]])
            ok += 1
        } catch (err) {
            failed.push(row[0] + '(' + err + ')')
        }
    })

    console.info('[匠魂熔体] 补注册 ' + ok + ' / ' + FLUIDS.length + ' 种熔融金属')
    if (failed.length > 0) {
        console.warn('[匠魂熔体] 跳过 ' + failed.length + ' 种：' + failed.join(' | '))
    }
})
