const fs = require('node:fs')
const path = require('node:path')

// Ensure the public directory exists
const publicDir = path.join(__dirname, '../src/renderer/public')
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true })
}

// Copy QRLLIB file
const sourceFile = path.join(
  __dirname,
  '../node_modules/@theqrl/qrllib-browserify/dist/qrllib.js'
)
const destFile = path.join(publicDir, 'qrllib.js')

fs.copyFileSync(sourceFile, destFile)
console.log('QRLLIB file copied to public directory')
