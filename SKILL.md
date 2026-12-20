---
name: rgb-keyboard
description: 查看或控制兼容 RGB 键盘的灯效，检查 Agent 工作灯联动，接入 Codex、Claude Code、OpenCode、Hermes、WorkBuddy 或豆包任务模式。用户要求任务亮灯、结束熄灯、打字反应或音乐律动时使用。
---

<img src="assets/ai-rainbow.png" width="72" height="72" alt="AI Rainbow" />

# AI Rainbow

先运行 `node scripts/light.cjs status` 读配置、活动会话数和设备状态。使用相对于本 Skill 目录的脚本路径。使用 VGN 后端时，可用 `local.json` 的 `vgnDirectory` 中已有的 `node.exe`。

- 手动切换时运行 `node scripts/light.cjs on` 或 `off`。VGN 的 `off` 返回已配置的空闲灯效。OpenRGB 的 `off` 把已选键盘的颜色设为黑色。若用户要预览，记录原状态并在预览结束后恢复。
- 检查 Agent 联动或更换键盘时，读取 [配置与适配表](references/setup.md)。按准确机型、连接方式、Agent 版本报告结果。
- VGN 本机复用现有监听器和键盘驱动。OpenRGB 要求明确选定一台可写的 Direct 键盘，并运行本 Skill 的本地监听程序。执行前确认设备由选定的后端控制。
- 打字效果优先用键盘固件自带反应灯效。音频效果交给支持该设备的本机灯效软件。灯效软件驱动同一台设备时，参照配置说明切换控制权。
- 判断交付状态时区分实机回读、模拟事件测试和配置模板。只根据支持列表或设备检测成功时，表述为待实机验证。

