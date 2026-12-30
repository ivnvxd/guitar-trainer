'use strict';
const assert = require('assert');
const fs = require('fs');
const vm = require('vm');
const app = fs.readFileSync(require('path').join(__dirname, '../js/app.js'), 'utf8');
const core = fs.readFileSync(require('path').join(__dirname, '../js/core.js'), 'utf8');
const sourceCode = core.match(/  const labSources = [\s\S]*?  GT\.labSource = labSource;/)[0];
function start(search) {
  const nodes = [], handlers = {};
  const header = { append: node => nodes.push(node) };
  const document = { querySelector: s => s === '.topbar' ? header : null, createElement: tag => ({ tag, attrs: {}, children: [], setAttribute(k,v) { this.attrs[k] = v; }, append(...v) { this.children.push(...v); }, addEventListener(k,v) { this[k] = v; } }) };
  let closed = 0;
  const window = { GT: { audio: { setVoice() {}, setVolume() {} }, voice() {}, settings: {}, applySound() {}, applyTheme() {}, render() {} }, location: { search, protocol: 'https:' }, addEventListener(k,v) { handlers[k] = v; }, close() { closed++; } };
  const context = { location: { search, hash: '#/tools' }, URLSearchParams, GT: window.GT, otherSite: { href: 'https://other.example/' } };
  vm.runInNewContext(sourceCode + '\nGT.testHref = otherHref();', context);
  assert.strictEqual(context.GT.testHref, 'https://other.example/' + (window.GT.labSource ? '?from=' + window.GT.labSource : '') + '#/tools');
  vm.runInNewContext(app, { window, document, navigator: {}, URLSearchParams });
  return { nodes, closed: () => closed };
}
for (const search of ['', '?from=other', '?from=Lab', '?x=lab', '?from=lab&from=preview']) assert.strictEqual(start(search).nodes.length, 0, search);
for (const search of ['?from=lab', '?from=preview', '?x=1&from=lab']) {
  const x = start(search); assert.strictEqual(x.nodes.length, 1, search);
  const [button, message] = x.nodes[0].children;
  assert.strictEqual(button.textContent, '← Back to Lab');
  assert.strictEqual(message.attrs.role, 'status');
  button.click(); assert.strictEqual(x.closed(), 1);
  assert.match(message.textContent, /close this tab/i);
}
console.log('Lab return tests passed');
