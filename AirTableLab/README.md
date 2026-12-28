# 气垫台上的一撞

**04645　·　Visual Coding　·　物理与工程仿真　·　刚体碰撞　·　专家**

两块一样的圆盘，用同样的角度和速度相撞。只换接触面的摩擦系数，哪一对转得更快？在这里可以停在相撞的瞬间，量出相对滑移，再用同一时间轴复看两次实验。

![03 偏心碰撞接触瞬间](04_rubric/evidence/03-contact-1366.png)

**开始实验**　完整解压，双击 [03_reference/index.html](03_reference/index.html)。不需要联网、账号、服务器或安装依赖。若浏览器限制本地脚本，见[运行说明](03_reference/README.md)。

**一分钟复验**　打开「双组对比」，比较 μ 为 0.08 和 0.20 时的剩余滑移。点击播放，看定位白线的转角。再选 05，打开 60 Hz 离散对照，将时间轴拖到末端，看哪一边把动量传给了 B。

| 内容 | 入口 |
|---|---|
| 01 原始需求 | [科学馆委托原型、两轮变更、约束与编号](01_brief/brief.md) |
| 02 输入素材 | [单位及数据字典](02_inputs/README.md) · [正交比例图](02_inputs/table.svg) · [五组初值](02_inputs/cases.json) · [边界输入](02_inputs/boundaries.json) |
| 03 参考成品 | [运行和实现说明](03_reference/README.md) · [求解器](03_reference/solver.js) · [绘图](03_reference/plot.js) |
| 04 验收 | [逐项是非判定](04_rubric/rubric.md) · [实测记录](04_rubric/results.md) · [截图与事件](04_rubric/evidence/) |

在本目录执行下列命令。两条命令都只使用标准库。只有复核程序需要相应运行时。

```sh
node 04_rubric/verify.cjs
python 04_rubric/check.py
```

本件为独立编制的科学馆模拟委托，AI 辅助制作。向参试方发题时只提供 01 和 02，保留 03 与 04 供复验。详见[来源与许可](LICENSE.md)、[题目指纹](INDEX.md)和[完整性清单](SHA256SUMS.txt)。
