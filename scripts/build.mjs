// Builds the production web app into dist/:
//   dist/outsource.html  the page served at https://outsource.trialagents.com/ and /r/<token>
//   dist/outsource.js    the script it loads from /outsource-assets/outsource.js
// The page has no inline script, so the app route can serve it with script-src 'self'.
// Styles and the header are the prototype's vendored Pipeline shell and Intel workspace styles.
import {readFile, writeFile, mkdir} from 'node:fs/promises'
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
const js = '// TrialAgents Outsource web app. Built by scripts/build.mjs from app/shared/emails.js, app/shared/views.js, app/web/client.js and app/web/app.js.\n' +
  'window.OUTSOURCE_MARKS=' + JSON.stringify({ChatGPT: mark(chatgpt), Claude: mark(claude)}) + ';\n' + [emails, views, client, app].join('\n;\n') + '\n'
await mkdir(here('../dist/'), {recursive: true})
await writeFile(here('../dist/outsource.html'), html)
await writeFile(here('../dist/outsource.js'), js)
console.log('dist/outsource.html', Math.round(html.length / 1024) + ' KB · dist/outsource.js', Math.round(js.length / 1024) + ' KB')
