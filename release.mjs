import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { zipSync } from 'fflate'

// Build from a clean checkout after npm ci and npm run build.
const files = {}
function include(file, to = file) {
  const st = fs.lstatSync(file)
  if (st.isDirectory()) {
    for (const child of fs.readdirSync(file))
      include(file + '/' + child, to + '/' + child)
  } else if (st.isFile()) {
    files['SkillCompass/' + to] = fs.readFileSync(file)
  } else throw Error('Unexpected link or device: ' + file)
}
for (const file of [
  'README.md',
  'docs/preview.png',
  'package.json',
  'package-lock.json',
  'entry-template.md',
  'catalog.txt',
  'cli.mjs',
  'core.mjs',
  'server.mjs',
  'weekly-picks.mjs',
  'weekly.mjs',
  'install.mjs',
  'targets.mjs',
  'delivery.mjs',
  'skill-compass.cmd',
  '启动技能指南针.cmd',
  '安装对话入口.cmd',
  '卸载对话入口.cmd',
  'dist',
  'node_modules/fflate',
  'node_modules/yaml',
])
  include(file)
for (const name of ['react', 'react-dom', 'lucide-react', 'scheduler']) {
  include('node_modules/' + name + '/LICENSE', 'licenses/' + name + '.txt')
}
const packed = zipSync(files, { level: 8 })
const output = path.join('work', 'SkillCompass.zip')
fs.mkdirSync(path.dirname(output), { recursive: true })
fs.writeFileSync(output, packed)
const checksum = createHash('sha256').update(packed).digest('hex')
fs.writeFileSync(output + '.sha256', checksum + '  SkillCompass.zip\n')
console.log(output, Object.keys(files).length, packed.length, checksum)
