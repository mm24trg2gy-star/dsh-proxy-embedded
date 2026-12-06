// 验证 1.0.0 的 dns.listen 移除（解析 YAML 断言字段归属）
import { sanitizeClashConfig } from '../lib/convert.js'
import YAML from 'yaml'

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

const doc = YAML.parse(out)
const dns = doc.dns || {}
const checks = {
  'dns 对象存在': doc.dns !== null && typeof doc.dns === 'object',
  '不再有 dns.listen': !('listen' in dns),
  'dns.enable 为 true': dns.enable === true,
  'enhanced-mode 保留': dns['enhanced-mode'] === 'fake-ip',
  'fake-ip-range 保留': dns['fake-ip-range'] === '198.18.0.1/16',
  'default-nameserver 保留': Array.isArray(dns['default-nameserver']) && dns['default-nameserver'].includes('223.5.5.5'),
  'nameserver 保留': Array.isArray(dns.nameserver) && dns.nameserver[0] === 'https://dns.alidns.com/dns-query',
  'fallback 保留': Array.isArray(dns.fallback) && dns.fallback[0] === 'https://1.1.1.1/dns-query',
  'tun 已剥离': !('tun' in doc),
  'mixed-port 改写为 7999': doc['mixed-port'] === 7999,
  'allow-lan 为 false': doc['allow-lan'] === false,
  'mode 为 rule': doc.mode === 'rule',
}
let ok = true
for (const [k, v] of Object.entries(checks)) { console.log((v ? '✅' : '❌'), k); if (!v) ok = false }
console.log('--- dns 键 ---')
console.log(Object.keys(dns).sort().join(', '))
process.exit(ok ? 0 : 3)
