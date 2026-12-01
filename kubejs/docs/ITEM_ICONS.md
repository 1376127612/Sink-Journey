# 16×16 物品图标

> **首选**：`tools/recolor_item.py` —— 拿 IU / 原版的现成贴图当形状，按物料重算颜色。
> **补充**：`tools/gen_item_icons.py` —— 没有模板可借时，用几何 + 光照画（形状/上色在
> `tools/itemart.py`）。
> 产物：`tools/build/` 下的图与预览表；`--install` 才写进
> `assets/kubejs/textures/item/`。
>
> **一句话**：16×16 好不好看不在分辨率，在"色阶几档、光从哪来、暗部是不是冷色"。

---

## 改色路线（保持画风）

`recolor_item.py` 和 `gen_metal_rods.py` 的区别就是"为什么以前发灰"：

| | 旧：亮度一一对应 | 新：按亮度重排到新色阶 |
| --- | --- | --- |
| 档数 | 硬塞进锭贴图的 7 档，模板档数不匹配就压缩 | 模板有几个色阶出几档（5–8），多的自动并 |
| 色相 | 只换 RGB，暗部亮部同色相 | 暗部 `hue −0.022`、亮部 `+0.020`，暗冷亮暖 |
| 对比 | 原样搬运，银灰模板搬过去还是灰 | 亮度先拉伸 1.06 倍（`contrast`），再排色阶 |
| 饱和度 | 跟随锭贴图 | 基色饱和度 ×1.06（`sat`），中间调整体 ×1.15 提亮（`bright=1.50`） |

同一张 `silver_gear` 模板，改色后的亮度标准差从 ~49 提到 ~57，峰值亮度也抬了一截。

最后还有一道 `add_sheen()`（金属质感，默认 strong 档）：

- 受光侧（上/左）轮廓里最亮的 60%，往基色提亮 94% 的方向混 85%——窄高光，不是整片加白；
- 背光侧（下/右）轮廓乘 0.62，接触阴影更深；
- 表面最亮的几个像素（94 分位）再混 80% 高光色，当反光点；
- 中途饱和度 +15%。

想更"抛光"：`add_sheen(..., spec=0.95, glint=0.80, edge_dark=0.52, sat=1.20, outline=0.45)`，
多一道整圈深色描边。

模板来源：

| 形状 | 模板 |
| --- | --- |
| ingot / plate / rod / gear / dust / chunks | IU 的 `silver_ingot / silver_plate / silver_stick / silver_gear / silver_dust / silver_crushed` |
| powder（盐、氧化物、氟化物） | 原版 `sugar` |
| crystal（冰晶石、独居石） | 原版 `amethyst_shard` |
| sponge（铂、钯海绵） | 原版 `netherite_scrap` |

```bash
python kubejs/tools/recolor_item.py                    # 出图 + 预览表
python kubejs/tools/recolor_item.py --install          # 全部写进 assets
python kubejs/tools/recolor_item.py --install --missing-only   # 只补没有贴图的
python kubejs/tools/recolor_item.py --only gear        # 只处理 id 含 gear 的
```

`tools/build/recolored_sheet.png` 是 8 倍总览，`recolored_compare.png` 是"目录里现在那张 vs 新"，`sheen_compare.png` 是金属质感四档对比。

## 程序生成路线（没有模板时）

形状只有几何，颜色只有色阶与光照，适合"这套物料没有对应贴图可借"的场合
（海绵、结块残渣这类 IU 没有一一对应的）。它比改色更可控，但画风是几何体的，
不如手绘模板"生动"——所以默认不用它。

规则同样五条：5 阶色阶、光源固定左上、轮廓即明暗交界、色相暗冷亮暖、硬边（alpha 只有 0/255）。

```bash
python kubejs/tools/gen_item_icons.py
python kubejs/tools/gen_item_icons.py --install
```

## 加一件物料

两个工具共用同一张表：`gen_item_icons.py` 里的 `CATALOG`，一行 `id: (形状, 基色)`。
基色取"这个料看一眼能认出来的颜色"；形状决定用哪个模板。

## 调参

- 想要更冲：`recolor_item.py` 里 `recolor(..., contrast=1.06, sat=1.06, bright=1.50)`。
- 某个物料偏色：改 `CATALOG` 里的基色三元组。
- 换形状模板：改 `SHAPE_TEMPLATE`，值写 `iu:<名字>` / `mc:<名字>`。
