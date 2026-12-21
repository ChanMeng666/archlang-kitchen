# ArchLang Kitchen 厨房摆位示例

[下载项目](https://github.com/ChanMeng666/archlang-kitchen/archive/refs/heads/main.zip) 后解压，双击 `index.html`。右上角可切换中英文。页面包含离线计算结果，无需安装程序。选中方案后可以下载标准的 `.arch` 图稿或 JSON 数据。

[原图](../galley.arch) 要求水槽前留出 1,000 mm，洗碗机把可用深度压缩到 750 mm。工具沿对墙每隔 100 mm 取一个位置，41 个位置中有 28 个通过示例检查。选择「少移动」会向左移 600 mm，「靠近接点」向右移 1,300 mm。「兼顾两者」让移动距离与接点偏移两个数中较大的那个尽量小。[折中方案](../balanced.arch) 只向右移了 800 mm。

## 自己写一个策略

安装 Node.js 22 或更高版本。在项目目录运行以下命令。

```sh
npm ci --ignore-scripts
npm test
node kitchen.mjs galley.arch 3100 mine.html
node service.mjs balanced.arch 3100
```

在 [strategies.mjs](../strategies.mjs) 的数组末尾追加一行，然后换一个新的报告文件名再次运行。

```js
{ key: 'target', title: 'Near my target', zh: '靠近指定点', score: row => Math.abs(3200 - row.x) },
```

新策略会选中左边缘为 3,200 mm 的位置。把目标改为受阻的 1,500 mm，程序会选出最接近目标且通过检查的 900 mm。缺少所需数据时让评分函数返回 `null`。把命令中的 3100 换成 `-` 可以体验缺少接点的情况。

此例只支持所附单间直墙厨房的有限变化。1,000 mm 是本图的设计要求。接点偏移只量设备中心到指定点的沿墙投影差。实际布管、设备门扇、检修空间和施工合规性需要另外核查。离线报告包含所有候选源文件和图纸，分享时请确认内容可以公开。

[英文说明](../README.md) · [参与贡献](../CONTRIBUTING.md) · [MIT 许可](../LICENSE)
