import { cpSync } from 'node:fs'

// Serve the content-hashed Vite chunks under /assets via Next's public folder.
cpSync('dist/assets', '../public/assets', {recursive: true})
