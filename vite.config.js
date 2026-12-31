import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const localFontStyles = {
  name: 'local-font-styles',
  apply: 'serve',
  configureServer(server) {
    // OSS only allows the production origins. Development uses the same font files locally.
    const stylesheet = readFileSync(new URL('./public/fonts/fonts.css', import.meta.url), 'utf8')
      .replaceAll('https://pmtools27.oss-cn-beijing.aliyuncs.com/fonts/', '/fonts/')

    server.middlewares.use((request, response, next) => {
      if (request.url?.split('?')[0] !== '/fonts/fonts.css') return next()

      response.setHeader('Content-Type', 'text/css; charset=utf-8')
      response.setHeader('Cache-Control', 'no-cache')
      response.end(stylesheet)
    })
  },
}

const yessirStaticSite = {
  name: 'yessir-static-site',
  // public 目录由 Vite 原样复制。只在构建时内联这个独立页面的样式，
  // 让占位图和布局随 HTML 到达，高清图仍通过 preload 并行下载、独立缓存。
  writeBundle({ dir }) {
    const pageDir = join(dir, 'project/yessir')
    const indexPath = join(pageDir, 'index.html')
    const html = readFileSync(indexPath, 'utf8')
    const css = readFileSync(join(pageDir, 'styles.css'), 'utf8')
    const stylesheet = /<link\b[^>]*\bhref="\/project\/yessir\/styles\.css(?:\?[^"]*)?"[^>]*>/
    const inlined = html.replace(stylesheet, () => `<style>${css}</style>`)
    writeFileSync(indexPath, inlined)
  },
  configureServer(server) {
    const indexPath = new URL('./public/project/yessir/index.html', import.meta.url)

    server.middlewares.use((request, response, next) => {
      const rawUrl = request.url || ''
      const queryIndex = rawUrl.indexOf('?')
      const pathname = queryIndex === -1 ? rawUrl : rawUrl.slice(0, queryIndex)
      const search = queryIndex === -1 ? '' : rawUrl.slice(queryIndex)

      if (pathname === '/project/yessir') {
        response.statusCode = 302
        response.setHeader('Location', `/project/yessir/${search}`)
        response.end()
        return
      }

      if (pathname === '/project/yessir/' || pathname === '/project/yessir/index.html') {
        const html = readFileSync(indexPath, 'utf8')
        response.statusCode = 200
        response.setHeader('Content-Type', 'text/html; charset=utf-8')
        response.setHeader('Cache-Control', 'no-cache')
        if (request.method === 'HEAD') {
          response.end()
          return
        }
        response.end(html)
        return
      }

      next()
    })
  },
  configurePreviewServer(server) {
    server.middlewares.use((request, response, next) => {
      const rawUrl = request.url || ''
      const queryIndex = rawUrl.indexOf('?')
      const pathname = queryIndex === -1 ? rawUrl : rawUrl.slice(0, queryIndex)
      const search = queryIndex === -1 ? '' : rawUrl.slice(queryIndex)

      if (pathname === '/project/yessir') {
        response.statusCode = 302
        response.setHeader('Location', `/project/yessir/${search}`)
        response.end()
        return
      }

      next()
    })
  },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), localFontStyles, yessirStaticSite],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      // QDII 订阅通知 API：本地开发转发到 qdii-notify 服务（生产由 nginx 反代）
      '/api': {
        target: 'http://127.0.0.1:3100',
        changeOrigin: true,
      },
      // 后台管理 API：本地开发转发到 admin-server 服务（生产由 nginx 反代）
      '/background-api': {
        target: 'http://127.0.0.1:3200',
        changeOrigin: true,
      },
    },
  },
  resolve: {
    /* motion/framer-motion 必须与宿主共用同一 React，否则会出现 useContext on null → 白屏（见 debug H4） */
    dedupe: ['react', 'react-dom'],
  },
})
