// Рисует build/icon.png (1024×1024) из иконки «зимние горы» в win12.html
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'win12.html'), 'utf8');
const start = html.indexOf('const ICONS=(()=>{');
const end = html.indexOf('})();', start) + 5;
const ICONS = new Function(html.slice(start, end) + '\nreturn ICONS;')();
const svg = ICONS.win12.replace('<svg ', '<svg width="1024" height="1024" ');
const { Resvg } = require('@resvg/resvg-js');
const png = new Resvg(svg, { fitTo: { mode: 'width', value: 896 }, background: 'rgba(0,0,0,0)' }).render().asPng();
// отступ 64px со всех сторон, как у иконок macOS
const padded = new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><image href="data:image/png;base64,${png.toString('base64')}" x="64" y="64" width="896" height="896"/></svg>`).render().asPng();
fs.mkdirSync(path.join(root, 'build'), { recursive: true });
fs.writeFileSync(path.join(root, 'build', 'icon.png'), padded);
console.log('build/icon.png готов');
