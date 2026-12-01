# Anas RDP v0.1.18

## 简体中文

- 输入工具默认在输入完成 500 毫秒后返回截图，模型可在同一次调用中确认操作结果。`screenshot_delay_ms` 可调整等待时间，设为 `0` 时不截图。
- 输入序列新增 `{ "type": "delay", "ms": 2000 }` 等待事件，可为不同步骤安排不同的等待时间；显式等待两侧不再叠加默认步骤间隔。
- 自动截图失败或取消时保留已接受的输入回执，避免因观察失败而重复操作。

需要 **Anas 5.2.12 或更新版本**（插件 API 2）。从「设置 → 插件」覆盖安装 `anas-rdp-0.1.18-universal.zip`，支持 Windows x64、macOS Apple Silicon 和 Intel；校验值见 `SHA256SUMS.txt`。插件仍为预览版，macOS 程序未公证。

## English

- Input tools now return a screenshot 500 ms after input completes by default, allowing the model to check the result in the same call. Use `screenshot_delay_ms` to adjust the wait, or set it to `0` to disable screenshots.
- Input sequences support explicit delay actions such as `{ "type": "delay", "ms": 2000 }`, so individual steps can use different wait times. Default step intervals are not added on either side of an explicit delay.
- If automatic capture fails or is cancelled, the accepted input receipt is preserved to help prevent repeated actions after an observation failure.

Requires **Anas 5.2.12 or later** (plugin API 2). Install `anas-rdp-0.1.18-universal.zip` over the existing plugin from Settings → Plugins. Supports Windows x64, Apple Silicon Macs and Intel Macs; see `SHA256SUMS.txt` for checksums. This remains a preview; macOS builds are not notarized.
