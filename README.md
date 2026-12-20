# AI Rainbow Skill

把 Agent 的工作状态显示在 RGB 键盘上。多个任务同时运行时，最后一个任务结束后才恢复空闲灯效。

https://github.com/user-attachments/assets/1354e4f8-0c25-452b-a2de-b49e6248737b

[下载原画质 MP4](https://github.com/Ai-Rainbow/AI-Rainbow/releases/download/v0.1.0/ai-rainbow-demo.mp4)

[查键盘](#键盘能接吗) · [安装和试灯](#安装和试灯) · [交给 Agent 检查](#备选方案) · [反馈兼容性](#反馈兼容性)

```mermaid
---
config:
  theme: base
  themeVariables:
    git0: '#263B51'
    gitBranchLabel0: '#FFFFFF'
    cScale1: '#C4E1D9'
    cScale2: '#DED2EE'
    cScale3: '#456787'
    cScaleInv1: '#8CB9AC'
    cScaleInv2: '#B4A1CE'
    cScaleInv3: '#365470'
    cScaleLabel1: '#25463F'
    cScaleLabel2: '#403357'
    cScaleLabel3: '#FFFFFF'
---
mindmap
  root((键盘灯光联动))
    任务灯
      开始任务亮灯
      结束任务恢复空闲
    键盘接入
      OpenRGB Direct
      VGN V98 Pro
    找不到型号
      复制提示词给 Agent
```

## 键盘能接吗

| 你的情况 | 接入方式 |
| --- | --- |
| OpenRGB 识别到了键盘，并显示 `Direct` 模式 | 走 [OpenRGB 安装步骤](#安装和试灯)。已经用模拟设备验证，具体型号需实机试灯。 |
| VGN V98 Pro，已有本地灯光控制程序 | 复用原来的控制程序和监听器。工作与空闲灯效切换已实机验证。[VGN 接入说明](references/setup.md#vgn-v98-pro) |
| 找不到型号，或键盘没有 `Direct` 模式 | 走 [备选方案](#备选方案)，让 Agent 查这个型号是否有公开的灯光控制接口。 |

用**完整型号和连接方式**查询 [OpenRGB 兼容列表](https://openrgb.org/devices_pipeline.html)。

<details>
<summary><strong>展开 6 款 Agent 的适配状态</strong></summary>

| Agent | 接入 | 0.1.0 验证情况 |
| --- | --- | --- |
| Codex 桌面与 CLI | 任务钩子 | 本机已接入，已观察到开始和结束事件 |
| OpenCode 2.x | 服务端插件 | 已用真实任务验证开始和结束事件 |
| Claude Code | 命令钩子 | 已测试模拟事件，待客户端实测 |
| Hermes Agent | Shell Hooks | 已测试模拟事件，待客户端实测 |
| 腾讯 WorkBuddy Windows | 本机任务日志 | 已测试模拟日志 |
| 豆包 Windows 任务模式 | 本机任务日志 | 已测试模拟日志 |

[查看各 Agent 的配置方法](references/setup.md#agent)

</details>

**打字和声浪。** 逐键反馈和音乐律动可用兼容的固件或灯效软件单独配置。0.1.0 暂未接入播放音乐时自动切换灯效。[打字与音乐灯效说明](references/setup.md#openrgb)

## 安装和试灯

以下以 **Windows + OpenRGB** 为例。安装 Node.js 和 [OpenRGB](https://openrgb.org/releases)，连接键盘，然后在 OpenRGB 里启动本机 **SDK Server**。下面的命令都在项目目录运行。

1. **找到键盘。** 安装依赖，列出 OpenRGB 识别到的设备。

   ```powershell
   npm install --prefix scripts
   node scripts/light.cjs devices
   ```

2. **选择设备。** 复制配置模板，把列表里的完整键盘名称填到 `local.json` 的 `openrgb.name`。有同名设备时，再填 `openrgb.serial` 或 `openrgb.location`。

   ```powershell
   Copy-Item local.example.json local.json
   ```

3. **试灯并接入 Agent。** 先确认手动亮灯、熄灯正常，再运行 `watch`。保持监听窗口开启，按 [Agent 接入步骤](references/setup.md#agent) 配置钩子或插件，然后发一条短任务测试。按 Ctrl+C 可停止监听。

   ```powershell
   node scripts/light.cjs on
   node scripts/light.cjs off
   node scripts/light.cjs watch
   ```

<details>
<summary>在 Codex 或 Hermes 对话里调用 Skill</summary>

将克隆或解压得到的仓库目录复制到对应路径。安装时目录名用 `rgb-keyboard`，保留 `SKILL.md`、`scripts`、`references`、`agents` 和 `assets`。

| 客户端 | Skill 目录 |
| --- | --- |
| Codex | `~/.codex/skills/rgb-keyboard` |
| Hermes | `~/.hermes/skills/rgb-keyboard` |

自动亮灯仍需接入任务事件并运行灯光监听器。Windows 上的 WorkBuddy 和豆包任务模式由监听器读取本机任务状态。

</details>

## 备选方案

**不知道型号或不会装？** 在连接键盘的电脑上打开项目目录，然后把下面的提示词发给 Agent。也可以把仓库链接放在提示词前面。

<details>
<summary><strong>展开并复制提示词</strong></summary>

```text
请在连接键盘的电脑上安装和配置 rgb-keyboard。
目标是 Agent 开始任务时亮灯，结束或中断时恢复空闲灯效。

1. 读取 README.md 和 references/setup.md。检查系统、Agent 版本、
   键盘完整型号和连接方式。识别不到时，再问我缺失的信息。
2. 有 OpenRGB Direct 模式或已有兼容的 VGN 控制程序时，按仓库说明
   安装和接入任务事件，启动监听器。
3. 都用不了时，查该型号的厂商文档和公开灯光接口。有接口就补本地
   适配器并复用现有任务事件。只有整板或分区控制时，先做任务亮灯。
   找不到可用接口时，把查过的资料和型号整理成兼容反馈。
4. 先试亮灯和恢复空闲，再跑一条短任务。需要我看实体灯光时，
   告诉我何时观察。最后给我配置位置和实测结果，逐键和声浪单独报告。
```

</details>

## 反馈兼容性

在仓库的 **Issues** 填写下面的信息。附日志时摘录与问题有关的片段。

- **设备**　键盘完整型号、连接方式和固件版本（如可查）。
- **环境**　操作系统、Agent 名称与版本、灯光控制软件与版本。
- **现象**　能否识别键盘、是否有 `Direct`，以及哪个灯效和预期不同。
