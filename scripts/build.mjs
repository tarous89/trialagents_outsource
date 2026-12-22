// Builds the production web app into dist/:
//   dist/outsource.html         the page served at https://outsource.trialagents.com/ and /r/<token>
//   dist/outsource.js           the script it loads from /outsource-assets/outsource.js
//   dist/outsource-claude.html  the same app as one self-contained MCP App view for Claude (app/web/claude.js)
//   dist/outsource-chatgpt.html the same app as one self-contained MCP App view for ChatGPT (app/web/chatgpt.js)
// The website offers both assistants; each panel knows only its own host (its name, mark and nothing of the other),
// and its script is minified, so no comment or web-only text names another assistant (tests/naming.test.mjs).
// The page has no inline script, so the app route can serve it with script-src 'self'.
// Styles and the header are the prototype's vendored Pipeline shell and Intel workspace styles.
import {readFile, writeFile, mkdir} from 'node:fs/promises'
import {build, transform} from 'esbuild'
const here = p => new URL(p, import.meta.url)
const read = p => readFile(here(p), 'utf8')
const dataUri = async p => 'data:image/png;base64,' + (await readFile(here(p))).toString('base64')
const mark = svg => svg.replace('<svg role="img"', '<svg class="assistant-mark" aria-hidden="true" fill="currentColor" width="18" height="18"')
const [shell, intel, account, ours, extra, header, emails, views, client, app, white, black, chatgpt, claude] = await Promise.all([
  read('../prototype/vendor/pipeline-shell.css'), read('../prototype/vendor/intel-workspace.css'), read('../prototype/vendor/account-settings.css'), read('../prototype/src/outsourcing.css'), read('../app/web/app.css'),
  read('../prototype/vendor/pipeline-header.html'), read('../app/shared/emails.js'), read('../app/shared/views.js'), read('../app/web/client.js'), read('../app/web/app.js'),
  dataUri('../prototype/assets/trialagents-mark-white.png'), dataUri('../prototype/assets/trialagents-mark-black.png'), read('../prototype/assets/chatgpt.svg'), read('../prototype/assets/claude.svg')])
const headerHtml = header.replace('/trialagents-mark-white.png', white).replace('TrialAgents Pipeline', 'TrialAgents Outsource').replace('Open Pipeline in an assistant', 'Open Outsource in an assistant')
const html = '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><link rel="icon" href="' + black + '" type="image/png"><title>TrialAgents Outsource</title>' +
  '<style>' + shell + '</style><style>' + intel + '</style><style>' + account + '</style><style>' + ours + '</style><style>' + extra + '</style>' +
  headerHtml + '<div class="layout"><aside id="rail"></aside><main id="app"></main></div><dialog class="drawer" id="drawer"></dialog><div id="notice" role="status" aria-live="polite"></div>' +
  '<script src="/outsource-assets/outsource.js" defer></script></html>'
if (/<script(?![^>]*\ssrc=)/i.test(html)) throw new Error('The page must not contain inline scripts')
const MARKS = {ChatGPT: mark(chatgpt), Claude: mark(claude)}
// Each assistant's published listing, once it is live (app/web/listings.json): the website's Open in / Draft in buttons open it.
const LISTING_HOSTS = {ChatGPT: ['chatgpt.com'], Claude: ['claude.ai', 'claude.com']}
const listings = Object.fromEntries(Object.entries(JSON.parse(await read('../app/web/listings.json'))).filter(([n, url]) => {
  if (!url) return false
  const u = new URL(url)
  if (u.protocol !== 'https:' || !LISTING_HOSTS[n]?.includes(u.hostname)) throw new Error('app/web/listings.json: ' + n + ' must be an https ' + (LISTING_HOSTS[n] || []).join(' or ') + ' address')
  return true
}))
const settings = (assistants, extra = {}) => 'window.OUTSOURCE_ASSISTANTS=' + JSON.stringify(assistants) + ';window.OUTSOURCE_MARKS=' + JSON.stringify(Object.fromEntries(assistants.map(n => [n, MARKS[n]]))) + ';' +
  Object.entries(extra).map(([k, v]) => 'window.' + k + '=' + JSON.stringify(v) + ';').join('') + '\n'
const catalogue = JSON.parse(await read('../providers/taxonomy/services.json'))
const stages = catalogue.stages.map(({label, categories}) => ({label, categories: categories.map(({id, label, services}) =>
  ({id, label, services: services.map(({id, label}) => ({id, label}))}))}))
const code = ['window.OUTSOURCE_SERVICES=' + JSON.stringify(stages), emails, views, client, app].join('\n;\n') + '\n'
const js = '// TrialAgents Outsource web app. Built by scripts/build.mjs from app/shared/emails.js, app/shared/views.js, app/web/client.js and app/web/app.js.\n' +
  settings(['ChatGPT', 'Claude'], {OUTSOURCE_LISTINGS: listings}) + code
// A panel: the page with its scripts inline (an MCP App view is one HTML document and loads nothing), the host bridge first.
const inline = code => '<script>' + code.replace(/<\/script/gi, '<\\/script') + '</script>'
const minify = async code => (await transform(code, {minify: true, target: 'es2022', legalComments: 'none'})).code
async function panel(assistant, entry) {
  const bridge = (await build({entryPoints: [here(entry).pathname], bundle: true, write: false, format: 'iife', target: 'es2022', minify: true, legalComments: 'none'})).outputFiles[0].text
  const script = await minify(settings([assistant]) + code)
  return html.replace('<script src="/outsource-assets/outsource.js" defer></script>', () => inline(bridge) + inline(script))
}
const claudeHtml = await panel('Claude', '../app/web/claude.js'), chatgptHtml = await panel('ChatGPT', '../app/web/chatgpt.js')
await mkdir(here('../dist/'), {recursive: true})
await writeFile(here('../dist/outsource-claude.html'), claudeHtml)
await writeFile(here('../dist/outsource-chatgpt.html'), chatgptHtml)
await writeFile(here('../dist/outsource.html'), html)
await writeFile(here('../dist/outsource.js'), js)
console.log('dist/outsource.html', Math.round(html.length / 1024) + ' KB · dist/outsource.js', Math.round(js.length / 1024) + ' KB · dist/outsource-claude.html', Math.round(claudeHtml.length / 1024) + ' KB · dist/outsource-chatgpt.html', Math.round(chatgptHtml.length / 1024) + ' KB')
