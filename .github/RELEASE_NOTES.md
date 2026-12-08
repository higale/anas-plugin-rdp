# Anas RDP v0.1.21

## 简体中文

- 将输入工具中 `press`、`hotkey` 的动作类型声明统一为 `const`，与其他动作保持一致。允许的参数、调用格式和执行行为不变。

需要 **Anas 5.2.12 或更新版本**（插件 API 2），推荐配合 Anas 6.0.3 使用。从「设置 → 插件」覆盖安装 `anas-rdp-0.1.21-universal.zip`，支持 Windows x64、macOS Apple Silicon 和 Intel；校验值见 `SHA256SUMS.txt`。插件仍为预览版，macOS 程序未公证。本轮未进行真实远程 RDP 会话验证。

## English

- Use `const` consistently for the `press` and `hotkey` input action types, matching the other actions. Accepted parameters, call formats and execution behavior are unchanged.

Requires **Anas 5.2.12 or later** (plugin API 2); Anas 6.0.3 is recommended. Install `anas-rdp-0.1.21-universal.zip` over the existing plugin from Settings → Plugins. Supports Windows x64, Apple Silicon Macs and Intel Macs; see `SHA256SUMS.txt` for checksums. This remains a preview; macOS builds are not notarized. Real remote RDP sessions were not tested in this round.
