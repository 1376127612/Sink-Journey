// ============================================================
// 反应器机壳 —— 制造已迁到装配线（本文件不再注册配方）
// ------------------------------------------------------------
// 六档机壳 sinkjourneycore:reactor_casing_<档> 由 Sink-Journey-Core 的
// SJReactorCasings 注册（Athena 连通纹理），本文件原来给它们写「4 张板压 4 块壳」。
//
// v3 起这一批只在装配线上做（industrial/assembly_line.js §三）：
//
//   片 1  8 张本档板  →  焊料 1440 mB  →  16 块本档机壳
//
//   档位    板                                          用在哪
//   机动    create:brass_sheet                          化学反应釜（机动）
//   蒸汽    industrialupgrade:itemplates/iron_plate     化学反应釜（蒸汽）
//   基础    c:plates/steel                              反应器 / 塔器 / 釜（IU 基础）
//   改良    industrialupgrade:itemplates/nickel_plate   IU 改良
//   高级    industrialupgrade:itemplates/titanium_plate IU 高级
//   完美    c:plates/niobiumtitanium                    IU 完美
//
// 蒸汽档吃铁板而不是钢板：c:plates/steel 在 AlmostUnified 里归一成 IU 钢板，
// 和蒸汽档原本的 IU 钢板是同一个物品，手工时代那两条「4 板 → 4 壳」会在合成格里撞成一条。
// 铁板也和本包蒸汽时代（铁板 + 青铜板）的用料一致。
//
// 为什么挪走：一台 5×5×10 的大反应器要一百多块壳，合成格里 4 张板点一次太碎；
// 装配线一次成形出 16 块，焊料就是它多出来的那道工序成本。
// 装配线自己的三种壳（assembly_casing / assembler_casing / assembly_grate）仍留在合成格里，
// 否则第一条线自己都造不出来——配方见 industrial/assembly_line.js §四。
// ============================================================

console.info('[化工] 反应器机壳改由装配线生产（六档，8 板 + 焊料 → 16 壳）')
