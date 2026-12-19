# 初版配置与适配表

## Agent

| Agent | 接入 | 初版范围 |
| --- | --- | --- |
| Codex 桌面 / CLI | Codex 事件钩子 | 按下文生成配置。已有 VGN 钩子时可复用同一个任务状态目录 |
| OpenCode 2.x 桌面 / CLI | 服务端插件 | 开始、完成、出错和中断按会话记录。加载 `scripts/opencode` |
| Claude Code 本机 | 命令钩子 | 提示词提交、工具心跳、正常结束、API 出错、中断、退出。下文可生成配置 |
| Hermes 本机 | Shell Hooks | 回合开始、工具心跳和回合正常结束或异常退出。下文可生成配置 |
| 腾讯 WorkBuddy Windows | 本机任务状态 | 适配已知的 Windows 本机任务日志格式 |
| 豆包 Windows | 本机任务状态 | 限 Windows Agent／任务模式 |

网页聊天、纯云端和移动端要有可用的任务状态来源后才能接入。

### 配置已有 Hook 的 Agent

在 Skill 根目录运行与你的 Agent 对应的命令。将输出的事件条目合并到对应配置。Codex 用 `~/.codex/hooks.json`，Claude Code 用 `~/.claude/settings.json`，Hermes 用 `~/.hermes/config.yaml`。在 Agent 中审核启用后，再发一条短任务验证。

```powershell
node scripts/hooks-config.cjs codex
node scripts/hooks-config.cjs claude
node scripts/hooks-config.cjs hermes
```

OpenCode 2.x 用插件目录的绝对路径，将它加入 OpenCode 配置的 `plugins` 数组。插件优先从所在 Skill 目录读取运行程序。单独复制插件时，默认从 `$CODEX_HOME/skills/rgb-keyboard` 找 Skill，未设置 CODEX_HOME 时使用 `~/.codex`。也可在启动 OpenCode 前设置 `RGB_KEYBOARD_SKILL_DIR`。已有 VGN 插件时，用这一项替换旧条目以便与其他 Agent 共用会话状态。打开新窗口或重载 OpenCode 后生效。

OpenRGB 监听器在 Windows 也会读取 WorkBuddy 与豆包的本机任务状态，可用 `windowsActivity: false` 关闭。

会话标记仅保存状态，文件名由来源和会话 ID 计算。30 分钟没有刷新时忽略陈旧标记。

## 键盘

### VGN V98 Pro

如果已安装兼容的 VGN 本地控制程序和监听器，在 `local.json` 中将 `backend` 设为 `vgn`。将 `vgnDirectory` 设为包含 `vgn-light.js` 和 VGN 配置的目录。启动已有的 VGN 监听器，它会从该目录的 `codex-busy` 读取任务状态。本仓库提供 VGN 接口，VGN 本地控制程序需自行安装。

VGN 控制程序的 `config.json` 保存工作与空闲灯效。空闲值 `20` 对应关闭背光。若需要按键反应，可在 V HUB 选择「踏雪无痕」这类固件灯效，运行 `node scripts/light.cjs status` 读出模式号，再将该模式号配置为 `idle`。下一轮任务结束后，按键验证空闲灯效。

支持音乐律动的 VGN 固件和 V HUB 可单独测试音乐模式。当前 Skill 的 VGN 适配只切换工作和空闲灯效，音乐输入由硬件或厂商应用处理。

### OpenRGB

1. 安装 Node.js 和 OpenRGB。在 OpenRGB 启动本地 SDK Server。使用 OpenRGB 官方兼容列表核对型号和连接方式。
2. 在 Skill 根目录运行 `npm install --prefix scripts`，再运行 `node scripts/light.cjs devices`，确认键盘有 Direct 模式。
3. 把 `local.example.json` 另存为 `local.json`，设置 `backend` 为 `openrgb`，填写 `openrgb.name`。同名时填选定设备的 `serial` 或 `location`。可选 `workColor` 为六位十六进制。
4. 用 `node scripts/light.cjs on` 和 `off` 查看实物，然后启动 `node scripts/light.cjs watch`。监听器在一个控制台里运行，按 Ctrl+C 停止。已有 Codex 钩子或其他接入会写到既有标记目录时，把 `markerDirectory` 设置为该目录的绝对路径，确保事件写入端和控制端使用同一目录。
5. 可在 [Project Aurora](https://project-aurora.com/Docs/devices/openrgb/) 单独配置 [Interactive](https://project-aurora.com/Docs/reference-layers/interactive/) 和 [Audio Visualizer](https://project-aurora.com/Docs/reference-layers/audio-visualizer/) 图层。逐键效果需要正确的键位映射，音乐效果需要可用的播放音频源。试用 Aurora 效果时先暂停 Skill 监听器，恢复任务灯时退出 Aurora 对该设备的控制。

局部 RGB、固件仅内置灯效或没有外部可写协议的键盘，能力取决于具体型号。兼容性反馈可提供 Agent 名称和版本、系统、键盘型号、连接方式及四种效果中受影响的项目。


