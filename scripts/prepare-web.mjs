import fs from 'node:fs'

fs.rmSync('www', { recursive: true, force: true })
fs.cpSync('src', 'www', { recursive: true })
fs.mkdirSync('www/vendor', { recursive: true })
fs.copyFileSync('node_modules/matter-js/build/matter.min.js', 'www/vendor/matter.min.js')
fs.copyFileSync('node_modules/peerjs/dist/peerjs.min.js', 'www/vendor/peerjs.min.js')
console.log('Web assets prepared in www/')
