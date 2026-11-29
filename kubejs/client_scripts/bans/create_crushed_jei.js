// ============================================================
// 在 JEI/EMI 中隐藏 Create 那套碎矿（已由 OneEnoughItem 统到 industrialupgrade:crushed/*）
// 替换规则：kubejs/data/oei/replacements/create_crushed_<金属>.json
//
// quicksilver 不在此列：IU 没有汞，Create 那条仍在用。
// platinum 也不在：粗制原矿本身已被删（bans/pgm_re_ore_bans.js），物品留着也无害。
// ============================================================

(function () {
    const LEGACY_CRUSHED = [
        'create:crushed_raw_aluminum',
        'create:crushed_raw_copper',
        'create:crushed_raw_gold',
        'create:crushed_raw_iron',
        'create:crushed_raw_lead',
        'create:crushed_raw_nickel',
        'create:crushed_raw_osmium',
        'create:crushed_raw_silver',
        'create:crushed_raw_tin',
        'create:crushed_raw_uranium',
        'create:crushed_raw_zinc'
    ]

    RecipeViewerEvents.removeEntriesCompletely('item', event => {
        LEGACY_CRUSHED.forEach(id => {
            if (!Item.exists(id)) return
            event.remove(id)
        })
    })
})()
