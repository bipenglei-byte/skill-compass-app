import { board, deploy } from './weekly.mjs'
import { local, compass } from './delivery.mjs'
import { targetList, sharedAgents } from './targets.mjs'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { randomBytes } from 'node:crypto'
import { spawn } from 'node:child_process'
import { scan, search, prefs, record, roots, db } from './core.mjs'
import { toggle, status, root } from './install.mjs'
const port = Number(process.env.COMPASS_PORT || 48628)
const origin = 'http://127.0.0.1:' + port
const token = randomBytes(24).toString('hex')
let catalog = scan(),
  timer
const refresh = () => {
  clearTimeout(timer)
  timer = setTimeout(() => {
    try {
      catalog = scan()
    } catch (e) {
      console.warn(e.message)
    }
  }, 450)
}
const watching = new Map()
function watchRoots() {
  for (const dir of roots) {
    try {
      if (
        watching.has(dir) ||
        !fs.lstatSync(dir, { throwIfNoEntry: false })?.isDirectory()
      )
        continue
      const watcher = fs.watch(dir, { recursive: true }, refresh)
      watching.set(dir, watcher)
      watcher
        .on('error', () => watcher.close())
        .on('close', () => watching.delete(dir))
    } catch {
      /* Periodic scan also covers unavailable directory watchers. */
    }
  }
}
const server = http.createServer(async (req, res) => {
  const send = (value, code = 200) => {
    res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify(value))
  }
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  )
  try {
    if (
      req.headers.host !== '127.0.0.1:' + port ||
      (req.headers.origin && req.headers.origin !== origin) ||
      req.headers['sec-fetch-site'] === 'cross-site'
    )
      return send('拒绝跨站请求', 403)
    const url = new URL(req.url, origin),
      p = url.pathname
    if (req.method === 'GET') {
      if (p === '/api/weekly') return send(board.view())
      if (p === '/api/ping') return send('skill-compass')
      if (p === '/api/library')
        return send({
          ...catalog,
          autoSync: process.env.COMPASS_AUTO_SYNC !== '0',
          syncStamp: board.view().stamp,
          targets: targetList(catalog.items),
          sharedAgents,
          ...prefs(),
          ...status(),
          token,
          temporary: !db.location(),
        })
      if (p === '/api/search')
        return send(
          search(
            catalog.items,
            (url.searchParams.get('q') || '').slice(0, 256),
          ),
        )
      if (p !== '/' && !/^\/assets\/[\w.-]+\.(js|css|svg)$/.test(p))
        return send('missing', 404)
      let file = path.join(root, 'dist', p === '/' ? 'index.html' : p)
      const content = fs.readFileSync(file)
      res.writeHead(200, {
        'Content-Type':
          {
            '.html': 'text/html',
            '.css': 'text/css',
            '.js': 'text/javascript',
            '.svg': 'image/svg+xml',
          }[path.extname(file)] + '; charset=utf-8',
      })
      return res.end(content)
    }
    if (
      req.method !== 'POST' ||
      req.headers['x-compass'] !== token ||
      req.headers.origin !== origin
    )
      return send('请刷新页面重试', 403)
    let b = ''
    req.setEncoding('utf8')
    for await (const chunk of req) {
      b += chunk
      if (b.length > 2048) return send('过长', 413)
    }
    const { id, action, on, target } = JSON.parse(b)
    if (p === '/api/weekly/update') {
      void board.update(action === 'force')
      return send(board.view())
    }
    if (
      [
        '/api/weekly/install',
        '/api/local/install',
        '/api/compass/install',
      ].includes(p)
    ) {
      try {
        const installed = await (p === '/api/weekly/install'
          ? deploy(id, board, undefined, undefined, target)
          : p === '/api/local/install'
            ? local(id, target)
            : compass(target))
        if (installed.zip) {
          res.writeHead(200, {
            'Content-Type': 'application/zip',
            'Content-Disposition':
              'attachment; filename="' + installed.name + '.zip"',
          })
          return res.end(installed.zip)
        }
        catalog = scan()
        return send(installed)
      } catch (e) {
        return send(e.message, 409)
      }
    }
    if (p === '/api/refresh') catalog = scan(true)
    else if (p === '/api/toggle' && typeof on === 'boolean') toggle(on)
    else if (p === '/api/record' && catalog.items.some((x) => x.id === id))
      record(id, action)
    else if (p === '/api/clear') db.exec('DELETE FROM history')
    else if (p === '/api/exit') {
      send(true)
      setTimeout(() => process.exit(0), 120)
      return
    } else return send('请求无效', 400)
    send(true)
  } catch (e) {
    send(e.message, 500)
  }
})
function open() {
  if (process.argv.includes('--open'))
    spawn(
      process.platform === 'win32'
        ? 'explorer.exe'
        : process.platform === 'darwin'
          ? 'open'
          : 'xdg-open',
      [process.argv.includes('--weekly') ? origin + '/#weekly' : origin],
      {
        stdio: 'ignore',
        detached: true,
        windowsHide: true,
      },
    )
      .on('error', () => console.log('Open ' + origin))
      .unref()
}
server.on('error', async (e) => {
  if (e.code === 'EADDRINUSE') {
    try {
      if (
        (await (await fetch(origin + '/api/ping')).json()) === 'skill-compass'
      ) {
        open()
        process.exit(0)
      }
    } catch {}
  }
  console.error(e.message)
  process.exit(1)
})
server.listen(port, '127.0.0.1', () => {
  watchRoots()
  setInterval(() => {
    watchRoots()
    refresh()
  }, 60000).unref()
  if (process.env.COMPASS_AUTO_SYNC !== '0') {
    void board.update()
    setInterval(
      () => {
        void board.update()
      },
      30 * 60 * 1000,
    ).unref()
  }
  console.log(origin)
  open()
})
