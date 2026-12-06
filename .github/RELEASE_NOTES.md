# Anas RDP v0.1.20

## 简体中文

- 移除远程桌面技能的工具依赖声明。技能和工具独立配置，关闭部分工具不会连带停用技能；使用者自行判断所需工具。
- 技能正文直接使用实际工具调用名称，配套更新使用说明和宿主界面回归验证。
- 插件 API 保持 2，现有插件数据继续保留。

需要 **Anas 5.2.12 或更新版本**（插件 API 2），推荐配合 Anas 6.0.3 使用。从「设置 → 插件」覆盖安装 `anas-rdp-0.1.20-universal.zip`，支持 Windows x64、macOS Apple Silicon 和 Intel；校验值见 `SHA256SUMS.txt`。插件仍为预览版，macOS 程序未公证。本轮未进行真实远程 RDP 会话验证。

## English

- Remove tool dependency declarations from the remote desktop skill. Skills and tools are configured independently, so disabling individual tools no longer disables the skill; users decide which tools they need.
- Use actual callable tool names directly in the skill instructions, with updated documentation and host UI regression checks.
- Plugin API remains at version 2, and existing plugin data is preserved.

Requires **Anas 5.2.12 or later** (plugin API 2); Anas 6.0.3 is recommended. Install `anas-rdp-0.1.20-universal.zip` over the existing plugin from Settings → Plugins. Supports Windows x64, Apple Silicon Macs and Intel Macs; see `SHA256SUMS.txt` for checksums. This remains a preview; macOS builds are not notarized. Real remote RDP sessions were not tested in this round.
