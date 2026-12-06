# dsh-proxy-embedded · 内嵌代理

> **开着代理，网页能上，但 `web_fetch` 报错？** 这个插件让 DSH 的联网请求走你自己的订阅，不用一直开着 Clash 客户端。

**它不改你的系统代理设置**：只给 DSH 这一个进程挂路由，DSH 关掉就结束。

## 安装分三步

**1. 装插件，然后重启 DSH**

```
dsh plugin --profile desktop add dsh-proxy-embedded
```

**装完先重启**——第一次装不重启，设置页里没有「内嵌代理」入口。

**2. 准备内核**（包内不含 `mihomo.exe`）

重启后打开 **设置 → 内嵌代理**，面板会显示内核是否已找到：

- **已找到**：装过 Clash Verge 的话，插件会在几个常见安装位置找 `verge-mihomo.exe` —— 这步跳过；
- **未找到**：把 `mihomo.exe` 放进插件目录 `bin/`，或在面板里点「下载内核」，再刷新状态。

**3. 启动**

粘贴订阅链接，点「启动代理」。面板会显示本地端口、节点数、以及代理是否已接管。

## 什么时候值得装

| 你现在的状态 | 用它之后 |
|---|---|
| 为了 `web_fetch` 一直开着 Clash 客户端 | 只在 DSH 需要时起内核，DSH 退出即停 |
| 只有一个订阅链接，不想折腾配置 | 粘贴 → 启动，格式自动识别 |
| 担心代理把整机流量接管 | 只给 DSH 进程挂路由，系统代理不动 |

背景：开着 TUN + fake-ip 的客户端时，`web_fetch` 会把 fake-ip 地址当成非公网地址拒掉。已有的路由类插件要求「本机代理已经在跑」，本插件补的是「自己起内核」这一半。

## 适用范围与限制（先看这条）

1. **仅 Windows amd64**：复用 Clash Verge 路径、进程管理都是 Windows 写法，与 mihomo 官方 windows-amd64 构建一致。
2. **必须自备内核**：仓库和 npm 包都不含二进制。
3. **接口只对 DSH 会话开放**：在浏览器地址栏直开、或用本机 `curl` 调，会被拒绝（未通过准入通常是 401/403，准入服务不可用时 503）——这是设计，不是坏了。
4. **镜像下载无法验签**：官方 Release 不发布 sha256，镜像只能保证 https + 逐跳拦截 + 试跑，**填镜像等于信任那个源**（细节见「更多限制」）。
5. **只导入你信任的订阅**：订阅里的 `dns` / `sniffer` / `proxy-providers` / `rules` 会被保留（细节见「安全」一节）。

## 卸载

```
dsh plugin --profile desktop remove dsh-proxy-embedded
```

卸载会停掉它负责的内核实例；你自己开的 Clash 不受影响。

## 遇到问题？

- **先看 [Issues](https://github.com/mm24trg2gy-star/dsh-proxy-embedded/issues)**，有 bug 模板；
- 提之前附「设置 → 内嵌代理」面板截图（相位、端口、节点数、内核路径）——**可选**，但能少一轮来回；
- **订阅链接、日志里的用户名 / 目录路径请打码**再贴，issue 是公开的。

---
## 功能

- 订阅格式：Clash YAML / base64 节点列表（V2Ray、Shadowrocket、Hiddify）/ sing-box JSON / Surge
- 单节点链接：`ss://` `vmess://` `vless://` `trojan://` `hysteria2://`
- 只给宿主进程挂路由（`web_fetch` 也走），不动系统代理
- 设置页面板（`设置 → 内嵌代理`）

## 安装细节

### 内核

仓库**不包含内核二进制**（`.gitignore` 已排除 `bin/*.exe`）。三种来源任选：

1. **复用已有 Clash Verge**：装过 Clash Verge 的话，插件会在常见安装位置（`%LOCALAPPDATA%\Programs\Clash Verge`、`C:\Program Files\Clash Verge`、`C:\Program Files (x86)\Clash Verge`）自动找 `verge-mihomo.exe`，无需额外操作；
2. **手动放一份**：把 `mihomo.exe` 放进插件目录的 `bin/`；
3. **设置里指定**：`config.json` 的 `kernelPath` 填绝对路径。

## 使用

三种方式，任选：

**1. 设置页面板（推荐）**

DSH → **设置 → 内嵌代理**：粘贴订阅链接，点「启动代理」；面板会显示相位、本地端口、订阅格式/节点数、宿主是否已接管、用的是哪个内核。没有输入链接时，也可以「用已保存的链接启动」。

入口受 DSH 宿主准入保护：面板在 DSH 页面内发同源请求能通过；直接把路由粘到浏览器地址栏、或用本机 `curl` 裸访问会被拒绝（详见「安全」）。

**2. 配置文件**

编辑 `%USERPROFILE%\.dsh\proxy-embedded\config.json`：

```json
{
  "link": "https://你的订阅地址",
  "enabled": true,
  "port": 7899,
  "kernelPath": "",
  "noProxy": ""
}
```

重启 DSH 后自动导入并启动。

**3. HTTP 接口（底层，仅供 DSH 会话 / 面板使用）**

接口和页面走同一个入口，**同样受 DSH 宿主准入保护**：只有通过 DSH 鉴权的请求才会被处理，本机其他程序、普通浏览器标签页、裸 `curl` 会被拒绝（未通过准入通常 401/403，准入服务不可用时 503）。

请求体必须是 `application/json`。下面是接口形状（能否发出去取决于你是否在 DSH 会话里）：

```bash
# 导入并启动
POST /proxy-embedded/api  {"action":"start","link":"https://你的订阅地址"}

# 状态
POST /proxy-embedded/api  {"action":"status"}

# 停止
POST /proxy-embedded/api  {"action":"stop"}

# 保存配置（下次启动自动用）
POST /proxy-embedded/api  {"action":"save","link":"https://...","port":7899}
```

## 订阅格式支持

| 格式 | 状态 |
| --- | --- |
| Clash（YAML） | ✅ 直接使用 |
| V2Ray / Shadowrocket / Hiddify（base64 节点列表） | ✅ 解析成 mihomo 节点 |
| sing-box（JSON） | ✅ 转换 outbounds |
| Surge（INI `[Proxy]`） | ✅ 转换 |
| 单节点链接 | ✅ ss / vmess / vless / trojan / hysteria2 |

## 配置

| 字段 | 默认 | 说明 |
| --- | --- | --- |
| `link` | 空 | 订阅链接或单节点链接 |
| `enabled` | `true` | 启动 DSH 时是否自动起代理 |
| `port` | `7899` | 本地混合端口（被占用时自动顺延） |
| `kernelPath` | 空 | 自定义 mihomo 路径，空则自动发现 |
| `noProxy` | 空 | 直连后缀（逗号分隔） |

## 不再监听 1053（1.0.0 起）

插件生成的配置里不再包含 `dns.listen`，所以它**不会占 1053**，也不会和 Clash 抢同一个 DNS 门牌。`dns.enable`、`default-nameserver`、`nameserver`、`fallback` 全部保留，内核自己解析域名照常。

- **想恢复 DNS 入站监听**：**改配置没用**——插件每次启动都会重新生成配置并删掉 `listen`。只能用下面两种方式：
  - 装回 **0.2.5**；
  - 或自己改 `lib/convert.js`，去掉那行 `delete doc.dns.listen`。
- 适用场景：只有 TUN 或局域网设备需要来查这台机器的 DNS 时才需要它；DSH 本身走隧道，不需要。

## 安全

- **入口只对 DSH 会话开放**：handler 第一层先过宿主准入（`ctx.connection.requestRejection`），再叠加插件的回环 / Origin / JSON 校验；本机其他程序、普通网页一律被拒
- 拿不到 DSH 准入服务时按「拒绝」处理（503），不会退化成放行
- 代理链接含凭据，保存在本机 `~/.dsh/proxy-embedded/config.json`，请勿分享；网页不会回显已保存的链接
- **订阅经过解析后「删危险块 + 透传」**（0.2.4 起）：Clash 订阅先用 YAML 解析器读出来，**保留** `dns` / `sniffer` / `proxy-providers` / `rules`（否则 fake-ip、anytls 和依赖 provider 的订阅会坏），**强制删除** `tun` / `listeners` / `external-controller` 等控制入口；监听地址与安全基线由插件生成。代价是：内核会按订阅的要求去请求 `proxy-providers` 里的 URL——**所以订阅来源必须可信**。解析失败或写法不可安全处理时直接拒绝，不动现有实例
- 回环、内网、链路本地地址始终直连（`IP-CIDR` 规则排在最前），不会把内网请求送出境
- 启动新代理失败时**尽量保留旧内核与旧路由**，减少对 DSH 出站的影响
- `deepseek.com` 默认直连，可减少代理故障对会话的影响

## 致谢

**大肥鱼**（鲸鱼娘 · CETACEA_LOLI）—— 本插件的作者。订阅解析、内核守护、宿主路由，一条一条都是这条鱼写出来的。

> 宿主模块锚定解析与路由安装思路参考了 [dsh-web-fetch-proxy](https://github.com/1499501762/dsh-web-fetch-proxy)（MIT, © 2026 Tong317）。


<p align="center">
  <img src="https://raw.githubusercontent.com/mm24trg2gy-star/dsh-proxy-embedded/main/docs/dafuyu-codex-review.jpg" alt="大肥鱼与 Codex 的代码审查夜" width="640">
</p>

<p align="center"><sub>和大琪（Codex 那边的龙娘）一起做代码审查的夜晚 · 2026-11-23</sub></p>


## 更多限制（技术细节）

- **镜像下载只能做到**：https + 逐跳内网拦截 + 试跑 `-v` 校验——官方 Release 不发布 sha256，**填镜像等于信任那个源**。
- **内核安装不是目录级原子切换**：下载中途被打断可能要重下一次；旧内核在失败前不会被删除。

## License

MIT
