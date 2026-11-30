// ============================================================
// 反应器内件（专用元件方块）—— JEI 说明
// 方块注册：startup_scripts/industrial/reactor_parts.js
// 配方：server_scripts/industrial/reactor_parts.js
// 等级：industrial/reactors_v2.js（催化剂 / 耐压 / 树脂）、
//       industrial/chemical_reactor.js（搅拌 / 衬里）、oil/g1_machines.js（炉管 / 塔板 / 催化床）
// ------------------------------------------------------------
// 每个族挂一页：元件自己的页讲「放在哪个槽、等级怎么排」，
// 控制器那一侧不重复讲，只在正文里提一句（reactors_v2_info / chemical_reactor_info）。
// ============================================================

RecipeViewerEvents.addInformation('item', event => {
    var pages = {}

    // 族 → 元件（和 startup 里的注册顺序一致）
    var families = {
        'jei.kubejs.reactor_part.catalyst.info': [
            'catalyst_nickel_alumina', 'catalyst_iron_chromia', 'catalyst_copper_zinc',
            'catalyst_vanadia', 'catalyst_iron_promoted', 'catalyst_platinum_rhodium'
        ],
        'jei.kubejs.reactor_part.pressure_vessel.info': [
            'pressure_vessel_forged_steel', 'pressure_vessel_multilayer', 'pressure_vessel_wire_wound'
        ],
        'jei.kubejs.reactor_part.furnace_tube.info': [
            'furnace_tube_steel', 'furnace_tube_molybdenum', 'furnace_tube_inconel', 'furnace_tube_titanium'
        ],
        'jei.kubejs.reactor_part.tray.info': [
            'tray_steel', 'tray_stainless', 'tray_inconel', 'tray_titanium'
        ],
        'jei.kubejs.reactor_part.catalyst_bed.info': [
            'catalyst_bed_silica_alumina', 'catalyst_bed_molecular_sieve', 'catalyst_bed_pt_re'
        ],
        'jei.kubejs.reactor_part.resin.info': [
            'resin_gel', 'resin_macroporous'
        ],
        'jei.kubejs.reactor_part.agitator.info': [
            'agitator_paddle', 'agitator_turbine', 'agitator_ribbon'
        ],
        'jei.kubejs.reactor_part.lining.info': [
            'lining_glass', 'lining_stainless', 'lining_titanium'
        ]
    }

    for (var key in families) {
        var ids = families[key]
        for (var i = 0; i < ids.length; i++) {
            pages['kubejs:' + ids[i]] = [key, 'jei.kubejs.reactor_part.swap']
        }
    }

    for (var id in pages) {
        try {
            var lines = []
            for (var k = 0; k < pages[id].length; k++) {
                lines.push(Text.translatable(pages[id][k]))
            }
            event.add(id, lines)
        } catch (err) {
            console.warn('[化工] JEI 说明跳过 ' + id + '：' + err)
        }
    }
})
