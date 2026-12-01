// ============================================================
// 原矿进炉 —— 四台熔炼机的「矿石直接变熔融金属」全部封掉
// ------------------------------------------------------------
// 口径（用户定的）：熔炼机只吃 锭 / 粒 / 块 / 板 / 齿轮 / 粉。
// 矿石方块（c:ores/*）、粗制原矿（c:raw_materials/*）、粗矿块
// （c:storage_blocks/raw_*）、碎矿、纯净碎矿，一律不能直接熔成熔体。
// 矿石只能走通用选矿线（ORE_UNIVERSAL_LINE.md）：碎 → 净碎 → 粉 → 电炉 → 锭；
// 想让金属变成熔体，先出锭再熔，一步都不许省。
//
// 四台机器（都是读 jar 确认的配方类型 / 池子，不是猜的）：
//
//   匠魂 冶炼炉 / 焦黑炉    tconstruct:ore_melting                155 条
//       整型删除。这一类型装的全是这三种输入——c:ores/* 矿石方块、
//       c:raw_materials/* 粗矿、c:storage_blocks/raw_* 粗矿块，
//       外加紫水晶/黏液晶体花簇（那几簇在 tconstruct:melting 里另有
//       晶体/宝石条目，删了不影响任何产线）。
//   + tconstruct:smeltery/melting/{ironwood,knightmetal}/raw 等        5 条
//       这几条走的是 tconstruct:melting 类型，输入同样是 c:raw_materials/*
//       与 c:raw_nuggets/*（粗矿、粗矿粒），单独按 id 删。knightmetal、ironwood
//       的上游模组没装（craftable: false 的兼容材料），留着只是给将来装回去埋雷。
//
//   余烬 熔炼炉            embers:melting                          42 条
//       只删 ores/ · raw_materials/ · storage_blocks/raw_* 三组；
//       锭 / 粒 / 块 / 板 / 齿轮的熔化（回炉重铸、压板、齿轮压印）全部保留。
//
//   核科技 熔炼炉          nuclearcraftneohaul:melter_recipe       102 条
//       *_from_ore / *_from_raw / *_from_raw_block 三组（34 种材料 × 3）；
//       *_from_ingot / _from_block / _from_dust / _from_nugget 保留。
//
//   IU 熔炼炉（冶炼厂 'smeltery' 池）      c:raw_materials/* 条目
//       IU 的机器配方是 Java 静态注册的（BlockEntitySmelteryFurnace），
//       jar 里没有 JSON，KubeJS 的 event.remove 碰不到，只能在
//       ServerEvents.loaded 里从 RecipesCore.map_recipes 摘条目。
//       它只注册了 ingots/plates/casings/raw_materials/storage_blocks/gears
//       六组前缀，其中唯一违规的就是 raw_materials——矿石方块它本来不吃。
//       IU 的配方 bootstrap 每 JVM 只跑一次（IU_MODDING_METHODS.md §4.5），
//       所以这里不需要先删后加，删掉就是删掉。
//
// 不动的：粉（c:dusts/*、IU 的 metal powder）→ 熔体。那是选矿线的出口形态，
// 熔它只是在"锭还是粉"之间换形态，不能省工序。
// ============================================================

ServerEvents.recipes(event => {
    // ---- 匠魂：ore_melting 整型删 ----
    event.remove({ type: 'tconstruct:ore_melting' })

    const TICON_RAW_MELTING = [
        'tconstruct:smeltery/melting/ironwood/raw',
        'tconstruct:smeltery/melting/metal/knightmetal/raw',
        'tconstruct:smeltery/melting/metal/knightmetal/raw_nugget',
        'tconstruct:smeltery/melting/metal/cobalt/raw_nugget',
        'tconstruct:smeltery/melting/metal/steel/raw_nugget'
    ]
    TICON_RAW_MELTING.forEach(id => event.remove({ id: id }))

    // ---- 余烬熔炼炉：矿石 / 粗矿 / 粗矿块 ----
    // 文件名是"主金属_副产金属"，14 对 × 3 组 = 42 条
    const EMBERS_PAIRS = [
        'aluminum_iron', 'copper_gold', 'gold_silver', 'iron_aluminum', 'iron_copper',
        'iron_nickel', 'lead_silver', 'nickel_iron', 'platinum_gold', 'silver_lead',
        'tin_lead', 'uranium_lead', 'zinc_iron', 'zinc_tin'
    ]
    const EMBERS_KINDS = ['melting/ores/', 'melting/raw_materials/', 'melting/storage_blocks/raw_']
    EMBERS_KINDS.forEach(kind => {
        EMBERS_PAIRS.forEach(pair => event.remove({ id: 'embers:' + kind + pair }))
    })

    // ---- 核科技熔炼炉：矿石 / 粗矿 / 粗矿块 ----
    const NC_MELT_METALS = [
        'aluminum', 'beryllium', 'boron', 'caesium_137', 'copper', 'dysprosium',
        'europium_155', 'ferroboron', 'gadolinium', 'gold', 'hard_carbon', 'hastelloy',
        'holmium', 'iron', 'lead', 'lead_platinum', 'lithium', 'magnesium', 'manganese',
        'manganese_dioxide', 'molybdenum', 'nickel_oxide', 'palladium', 'promethium_147',
        'ruthenium_106', 'silicon_carbide', 'silver', 'steel', 'strontium_90', 'thorium',
        'tin', 'tough', 'uranium', 'zirconium'
    ]
    const NC_MELT_KINDS = ['_from_ore', '_from_raw', '_from_raw_block']
    NC_MELT_METALS.forEach(metal => {
        NC_MELT_KINDS.forEach(kind => event.remove({ id: 'nuclearcraftneohaul:melter/molten_' + metal + kind }))
    })

    console.info('[熔炼封口] 匠魂 ore_melting 整型 + 5 条 raw 熔化、余烬 42 条矿石/粗矿/粗矿块、NC 102 条 *_from_ore|raw|raw_block 已删')
})

// IU 冶炼厂：摘掉 c:raw_materials/* 条目（Java 静态注册，只能在 loaded 里动）
ServerEvents.loaded(event => {
    const Recipes = Java.loadClass('com.denfop.api.Recipes')
    const core = Recipes.recipes

    var list = null
    try {
        list = core === null ? null : core.map_recipes.get('smeltery')
    } catch (err) {
        console.warn('[熔炼封口] IU 配方实现不是 RecipesCore，抓不到 smeltery 池：' + err)
        return
    }
    if (list === null || list.isEmpty()) {
        console.warn('[熔炼封口] IU smeltery 池取不到，粗矿仍可直熔，检查 IU 是否加载')
        return
    }

    const BANNED_TAG_PREFIX = [
        'c:raw_materials/',
        'c:storage_blocks/raw_',
        'c:crushed',
        'c:purifiedcrushed',
        'c:ores/'
    ]
    const isBannedTag = function (tagId) {
        for (var k = 0; k < BANNED_TAG_PREFIX.length; k++) {
            if (tagId.indexOf(BANNED_TAG_PREFIX[k]) === 0) return true
        }
        return false
    }

    var removed = 0
    for (var i = list.size() - 1; i >= 0; i--) {
        var recipe = list.get(i)
        if (!recipe || !recipe.input) continue
        var inputs = recipe.input.getInputs()
        if (!inputs || inputs.isEmpty()) continue
        var head = inputs.get(0)
        if (!head.hasTag()) continue
        if (isBannedTag(head.getTag().location().toString())) {
            list.remove(recipe)
            removed++
        }
    }

    console.info('[熔炼封口] IU 冶炼厂已摘掉 ' + removed + ' 条粗矿/矿石熔化，锭与粉照旧')
})
