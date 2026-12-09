# Anas RDP v0.1.22

## 简体中文

- 修复延迟到达的启动请求清空临时密码和“记住密码”选择的问题，窗口与侧栏交接期间也会保留草稿；成功连接后清空密码输入框。
- 更新宿主配置与排序集成测试，补充密码草稿跨页面交接的回归验证。

需要 **Anas 5.2.12 或更新版本**（插件 API 2），推荐配合 Anas 6.0.3 使用。从「设置 → 插件」覆盖安装 `anas-rdp-0.1.22-universal.zip`，支持 Windows x64、macOS Apple Silicon 和 Intel；校验值见 `SHA256SUMS.txt`。插件仍为预览版，macOS 程序未公证。本轮未进行真实远程 RDP 会话及 macOS 实机验证。

## English

- Fix delayed launch requests clearing a temporary password and the Remember password selection. Drafts also survive transfers between a window and the sidebar; the password field is cleared after a successful connection.
- Update host configuration and ordering integration tests, and add regression coverage for credential drafts during page transfers.

Requires **Anas 5.2.12 or later** (plugin API 2); Anas 6.0.3 is recommended. Install `anas-rdp-0.1.22-universal.zip` over the existing plugin from Settings → Plugins. Supports Windows x64, Apple Silicon Macs and Intel Macs; see `SHA256SUMS.txt` for checksums. This remains a preview; macOS builds are not notarized. Real remote RDP sessions and physical Macs were not tested in this round.
