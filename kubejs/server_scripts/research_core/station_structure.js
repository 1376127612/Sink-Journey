// ============================================================
// 溯洄研究系统 —— 研究站结构（server，P7）
// 位置：kubejs/server_scripts/research_core/station_structure.js
// ------------------------------------------------------------
// 5x3x5 实验室：X=基础机壳  G=框格玻璃  C=控制器
//   I=基础物品输入总线  E=基础档能量输入仓  O=基础物品输出总线
//
// 朝向按本整合包的既有约定（docs 里写"作者视角为控制器朝南"）：
//   z0 = 北墙（背对玩家），三个端口都在北墙中层；
//   z4 = 南墙，控制器在正中、左右开玻璃窗。
// 控制器放在最后一层而不是第一层——MMCR 的 z 从"控制器背后的远处"往控制器方向推进，
// 放在 z0 会逼玩家把控制器摆到机器背面，看起来就是"放反了"。
//
// 材质按 docs/PORT_TIERS.md 的时代阶梯：研究站是电力（IU 基础）设备，
// 所以壳用 mmcr:basic_casing（和地磁发电机同一档），窗用 Create 框格玻璃，
// 端口锁到 _basic 档位 / energy_input_hatch_reinforced。
// 不用黄铜壳——黄铜是机动时代的外观，放在电力机器上不对味。
//
// 结构支持 /reload；改完旧研究站要重新搭（端口也要换成基础档）。
// ============================================================

MMCREvents.server(event => {
    var api = event.getAPI()

    // MMCR 0.1.7：同一会话里同一个结构 id 不能注册第二次，热重载会抛
    // "Dynamic structure already registered"，所以单台包一层（docs/PORT_TIERS.md）。
    try {
        event.createStructure('sinkjourney:research_station')
        .pattern(['XXXXX', 'XIEOX', 'XXXXX'])
        .pattern(['XXXXX', 'X   X', 'XXXXX'])
        .pattern(['XXXXX', 'X   X', 'XXXXX'])
        .pattern(['XXXXX', 'X   X', 'XXXXX'])
        .pattern(['XXXXX', 'XGCGX', 'XXXXX'])
        .set('X', api.block('mmcr:basic_casing'))
        .set('G', api.block('create:framed_glass'))
        .set('I', 'mmcr:item_input_bus_basic')
        .set('E', 'mmcr:energy_input_hatch_reinforced')
        .set('O', 'mmcr:item_output_bus_basic')
        .controller('C')
        .build()
    } catch (err) {
        console.warn('[SR] 研究站结构本次没重注册（改形状要重启）：' + err)
    }
})
