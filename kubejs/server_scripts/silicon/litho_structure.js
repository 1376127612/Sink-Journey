// ============================================================
// 光刻机 / 晶圆切割机 —— 结构（IU 四档，各挂各的仓）
// ------------------------------------------------------------
// 和化学反应釜同一套写法：机壳与仓都按 IU 档位锁死，摆错档的仓组不起来。
//
//   机器     档位   体积     机壳方块                                  物品 / 流体仓   能量仓
//   Mk.I     基础   3×3×3   industrialupgrade:blockresource/machine      _basic         强化
//   Mk.II    改良   3×3×4   .../blockresource/advanced_machine           _improved      大型
//   Mk.III   高级   3×3×5   .../baseblockalloy/inconel                   _advanced      巨型
//   Mk.IV    完美   3×3×6   .../baseblockalloy1/superalloy_rene          _perfect       超级
//   切割机   基础   3×3×3   .../blockresource/steel_block               _basic         强化
//
// 档位越高多出的那几层是空机壳环（光路腔），体积就是机台的材料成本：
// 光刻机的腔体越大，才能塞下更短的波长与更大的数值孔径。
//
// 基础布局（三层）：
//   z0  XEX        E = 本档能量输入仓（北墙中层左格）
//       XIC        I = 本档物品输入总线，C = 控制器
//       XXX
//   z1  XFX        F = 本档流体输入仓（显影液 NaOH）
//       XRX        R = 空（光刻腔）
//       XXX
//   z2  XOX        O = 本档物品输出总线
//       XXX
//       XXX
// 高档在 z1 与 z2 之间多垫 1–3 层 `XXX / XRX / XXX` 机壳环。
//
// 每个结构单独 try：MMCR 0.1.7 同一次会话里不允许同一结构 id 注册第二次
// （热重载会抛 Dynamic structure already registered 并中断这一批后面的机器）。
// ============================================================

MMCREvents.server(event => {
    const api = event.getAPI()

    // id / 机壳 / 仓档位 / 能量仓 / 额外的空机壳层数
    const MACHINES = [
        ['wafer_dicer', 'industrialupgrade:blockresource/steel_block', 'basic', 'mmcr:energy_input_hatch_reinforced', 0],
        ['litho_mk1', 'industrialupgrade:blockresource/machine', 'basic', 'mmcr:energy_input_hatch_reinforced', 0],
        ['litho_mk2', 'industrialupgrade:blockresource/advanced_machine', 'improved', 'mmcr:energy_input_hatch_big', 1],
        ['litho_mk3', 'industrialupgrade:baseblockalloy/inconel', 'advanced', 'mmcr:energy_input_hatch_huge', 2],
        ['litho_mk4', 'industrialupgrade:baseblockalloy1/superalloy_rene', 'perfect', 'mmcr:energy_input_hatch_ludicrous', 3]
    ]

    const register = (id, casing, era, energy, padding) => {
        var built = event.createStructure('sinkjourney:' + id)
        built.pattern(['XEX', 'XIC', 'XXX'])
        built.pattern(['XFX', 'XRX', 'XXX'])
        for (var pad = 0; pad < padding; pad++) built.pattern(['XXX', 'XRX', 'XXX'])
        built.pattern(['XOX', 'XXX', 'XXX'])
        built
            .set('X', api.block(casing))
            .set('E', energy)
            .set('I', 'mmcr:item_input_bus_' + era)
            .set('F', 'mmcr:fluid_input_hatch_' + era)
            .set('O', 'mmcr:item_output_bus_' + era)
            .set('R', api.air())
            .controller('C')
            .build()
    }

    for (const [id, casing, era, energy, padding] of MACHINES) {
        try {
            register(id, casing, era, energy, padding)
        } catch (err) {
            console.warn('[光刻线] 结构 ' + id + ' 本次没有重新注册（同一会话里已注册过，重启生效）：' + err)
        }
    }
})
