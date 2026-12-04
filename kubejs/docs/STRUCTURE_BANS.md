# 结构层面的封禁与调参（Sink Journey）

> 这里只记"世界生成里的结构"这一层：删掉的、调稀的、改权重的。
> 矿脉/矿表在 `ORE_GENERATION.md`，石油线在 `OIL_LINE_V2.md`。
> 全部走 `config/paxi/datapacks/` 下的数据包，改了要重启（不是 `/reload`）。

## 1. 主世界外星飞船：关闭（2026-12-04）

- 结构：`ae2lt:alien_starship`（AE2 闪电科技，jigsaw，`start_height` 固定 y=180，群系 `#ae2lt:has_alien_starship` = `#minecraft:is_overworld`）。
- 数据包：`config/paxi/datapacks/sj-no-alien-ship/`，把 `data/ae2lt/worldgen/structure_set/alien_starship.json`
  覆写成 `"structures": []`，保留原来的 `placement`（spacing 72 / separation 24 / salt 73140629），
  这样结构不再被任何结构集引用，`/locate structure ae2lt:alien_starship` 也找不到。
- **没动的**：`ae2lt:firmament_starship`（苍穹飞船）。它挂在末地群系（`#ae2lt:has_firmament_starship`
  = end_highlands / end_midlands / small_end_islands / end_barrens，spacing 128），跟主世界那条无关；
  要一起关就照抄一份 structure_set 覆盖到 `sj-no-alien-ship` 里。
- 模板池、方块、战利品表都没删：已经生成过的飞船还在原地，只是不再刷新新的。
- 任务书和脚本里没有任何地方引用 `ae2lt`（`grep` 过 quests 与 kubejs，0 命中），所以这刀不牵连进度。

## 2. 村庄：调稀 + 僵尸村略多（2026-12-04）

- 数据包：`config/paxi/datapacks/sj-villages/`。
- `data/minecraft/worldgen/structure_set/villages.json`：spacing 34 → 50、separation 8 → 12，
  每村庄覆盖面积 1156 → 2500 区块，密度约剩一半。
- 五个 `data/minecraft/worldgen/template_pool/village/<biome>/town_centers.json`（plains / desert /
  savanna / snowy / taiga）：池里僵尸村庄元素的权重 1 → 2，正常中心仍是 50。
  僵尸村占比 4/204 ≈ 2.0% → 8/208 ≈ 3.9%。
- 村民本身不再被封（见 `server_scripts/bans/villagers.js` 的头注释），只是交易界面打不开。

## 3. 回滚方式

每个数据包都是独立目录，删掉即回滚：

| 数据包 | 作用 |
| --- | --- |
| `sj-no-alien-ship` | 关掉主世界外星飞船 |
| `sj-villages` | 村庄调稀 + 僵尸村权重 |
| `sj-no-ore-veins` | 关 IU 矿物矿脉（只留油脉/气脉） |
| `sj-oregen` | 本包的原生矿表 |
