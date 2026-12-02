// Builds dist/index.html: one self-contained file with the vendored Pipeline shell,
// Intel workspace styles, the Outsource additions, assets and the prototype script.
import {readFile, writeFile, mkdir} from 'node:fs/promises'
const here = p => new URL(p, import.meta.url)
const read = p => readFile(here(p), 'utf8')
const dataUri = async p => 'data:image/png;base64,' + (await readFile(here(p))).toString('base64')
const mark = svg => svg.replace('<svg role="img"', '<svg class="assistant-mark" aria-hidden="true" fill="currentColor" width="18" height="18"')
const [shell, intel, account, ours, header, data, app, white, black, chatgpt, claude, personal, support] = await Promise.all([
  read('vendor/pipeline-shell.css'), read('vendor/intel-workspace.css'), read('vendor/account-settings.css'), read('src/outsourcing.css'), read('vendor/pipeline-header.html'),
  read('src/data.js'), read('src/app.js'), dataUri('assets/trialagents-mark-white.png'), dataUri('assets/trialagents-mark-black.png'),
  read('assets/chatgpt.svg'), read('assets/claude.svg'), read('vendor/account-personal.html'), read('vendor/account-support.html')])
const headerHtml = header.replace('/trialagents-mark-white.png', white).replace('TrialAgents Pipeline', 'TrialAgents Outsource').replace('Open Pipeline in an assistant', 'Open Outsource in an assistant')
const marks = 'window.OUTSOURCE_MARKS=' + JSON.stringify({ChatGPT: mark(chatgpt), Claude: mark(claude)}) + ';window.OUTSOURCE_ACCOUNT=' + JSON.stringify({Personal: personal, Support: support}) + ';'
const script = s => '<script>' + s.replace(/<\/script/gi, '<\\/script') + '</script>'
const html = '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="' + black + '" type="image/png"><title>TrialAgents Outsource</title>' +
  '<style>' + shell + '</style><style>' + intel + '</style><style>' + account + '</style><style>' + ours + '</style>' +
  headerHtml + '<div class="layout"><aside id="rail"></aside><main id="app"></main></div><dialog class="drawer" id="drawer"></dialog><div id="notice" role="status" aria-live="polite"></div>' +
  script(marks) + script(data) + script(app) + '</html>'
await mkdir(here('dist/'), {recursive: true})
await writeFile(here('dist/index.html'), html)
console.log('dist/index.html', Math.round(html.length / 1024) + ' KB')
