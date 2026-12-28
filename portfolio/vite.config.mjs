import { defineConfig } from 'vite'
import { readFileSync } from 'node:fs'

const projects = ['caloriecue', 'taqvo']
const projectRoutes = ['/play', ...projects.map(name => '/projects/' + name)]

// Vite's SPA fallback would otherwise serve the homepage for a directory
// requested without a trailing slash. Keep the original URL in the browser.
function routePages(server) {
  server.middlewares.use((req, _res, next) => {
    const path = req.url.split('?')[0]
    if (projectRoutes.includes(path)) req.url = req.url.replace(path, path + '/')
    next()
  })
}

const layout = {
  name: 'portfolio-pages',
  configureServer: routePages,
  configurePreviewServer: routePages,
  transformIndexHtml: {
    order: 'pre',
    handler(html, ctx) {
      const detail = ctx.path.startsWith('/projects/')
      return html.replace(/<!-- (header|footer|device|bedtime|strings|throw) -->/g, (_, part) => {
        const markup = readFileSync(new URL('./src/layout/' + part + '.html', import.meta.url), 'utf8')
        if (!detail || part !== 'header') return markup
        return markup.replace(' aria-current="location"', '')
          .replace('href="#projects"', 'href="#projects" aria-current="location"')
          .replace(/<a([^>]*?)href="#(top|about|contact|projects)"/g, '<a$1href="/#$2"')
      })
    },
  },
}

// Cache Three's engine separately from the custom models.
const build = {
  copyPublicDir: false,
  rolldownOptions: {
    input: ['index.html', 'play/index.html', ...projects.map(name => 'projects/' + name + '/index.html')],
    output: {
      codeSplitting: {
        groups: [
          { name: 'three-core', test: /three\.core\.js$/ },
          { name: 'three-renderer', test: /three\.module\.js$/ },
        ],
      },
    },
  },
}

export default defineConfig({
  css: {postcss: {plugins: []}},
  build, appType: 'mpa', plugins: [layout], publicDir: '../public',
  server: {proxy: {'^/api/(contact|throw)$': 'http://127.0.0.1:3000'}},
})
