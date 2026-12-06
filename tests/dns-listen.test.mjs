// 验证 0.1.16 的 dns.listen 移除：用真实订阅片段走 sanitizeClashConfig
import { sanitizeClashConfig } from '../lib/convert.js'

const sample = `
mode: global
mixed-port: 7890
dns:
  enable: true
  listen: 0.0.0.0:1053
  ipv6: false
  enhanced-mode: fake-ip
  fake-ip-range: 198.18.0.1/16
  default-nameserver:
    - 223.5.5.5
  nameserver:
    - https://dns.alidns.com/dns-query
  fallback:
    - https://1.1.1.1/dns-query
tun:
  enable: true
proxies:
  - name: test
    type: ss
    server: 1.2.3.4
    port: 443
    cipher: aes-128-gcm
    password: x
rules:
  - MATCH,test
`

const out = sanitizeClashConfig(sample, 7999)
if (!out) { console.error('❌ 转换失败'); process.exit(2) }

const checks = {
  '不再有 dns.listen': !/^\s*listen:/m.test(out),
  'dns.enable 保留': /enable:\s*true/.test(out),
  'nameserver 保留': /dns\.alidns\.com/.test(out),
  'fallback 保留': /1\.1\.1\.1/.test(out),
  'tun 已剥离': !/^tun:/m.test(out),
  'mixed-port 已改写': /mixed-port:\s*7999/.test(out),
  'allow-lan false': /allow-lan:\s*false/.test(out),
}
for (const [k, v] of Object.entries(checks)) console.log((v ? '✅' : '❌'), k)
console.log('--- dns 段 ---')
console.log(out.split('\n').filter((l) => /dns:|enable:|listen:|enhanced-mode|nameserver|fallback|fake-ip-range/.test(l)).join('\n'))
process.exit(Object.values(checks).every(Boolean) ? 0 : 3)
