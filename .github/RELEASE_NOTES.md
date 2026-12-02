# Anas RDP v0.1.19

## 简体中文

- 将 Windows 和 macOS 输入工具的默认动作间隔 `interval_ms` 从 50 毫秒调整为 100 毫秒，为连续操作留出更充足的响应时间；显式指定的值（包括 `0`）仍优先使用。
- 按键／组合键按住时间仍为 50 毫秒，文本内部节奏、显式 `delay` 和自动截图等待不变。动作间隔不能代替界面切换等待和发送前核对。

需要 **Anas 5.2.12 或更新版本**（插件 API 2）。从「设置 → 插件」覆盖安装 `anas-rdp-0.1.19-universal.zip`，支持 Windows x64、macOS Apple Silicon 和 Intel；校验值见 `SHA256SUMS.txt`。插件仍为预览版，macOS 程序未公证。本轮未进行企业微信实机响应验证。

## English

- Increase the default input action interval (`interval_ms`) from 50 to 100 ms on Windows and macOS, allowing more response time between consecutive actions. Explicit values, including `0`, still take precedence.
- Key/chord holds remain 50 ms. Internal text pacing, explicit delays and automatic screenshot waits are unchanged. Action spacing does not replace UI transition waits or recipient checks before sending.

Requires **Anas 5.2.12 or later** (plugin API 2). Install `anas-rdp-0.1.19-universal.zip` over the existing plugin from Settings → Plugins. Supports Windows x64, Apple Silicon Macs and Intel Macs; see `SHA256SUMS.txt` for checksums. This remains a preview; macOS builds are not notarized. WeCom responsiveness was not tested live in this round.
