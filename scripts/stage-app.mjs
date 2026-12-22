// Installs this revision of Outsource into a checkout of the Intel web app (tarous89/intel_agent_app),
// as Pipeline and CTIS are: the server code under app/lib/outsource, the routes, the worker and the
// built pages under public/outsource-assets, and the MCP server for Claude and ChatGPT under app/lib/outsource/mcp. The
// edits to Intel's own files (proxy.ts, the sign-in page, OAuth, the account connection routes and the Stripe webhook)
// are in integration/intel-app/host.patch and are applied only if not already present. A checkout that has an
// earlier committed version of the patch is upgraded: that version is reversed first.
//   npm run build && node scripts/stage-app.mjs /path/to/intel_agent_app
import {cp, mkdir, readFile, rm, writeFile} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import path from 'node:path'
import os from 'node:os'
const target = process.argv[2]
if (!target) throw Error('Usage: node scripts/stage-app.mjs /path/to/intel_agent_app')
const host = path.resolve(target), src = path.resolve('integration/intel-app'), git = (...a) => execFileSync('git', a).toString().trim()
const apply = (...a) => execFileSync('git', ['-C', host, 'apply', ...a], {stdio: 'ignore'})
const ok = (...a) => { try { apply(...a); return true } catch { return false } }
if (ok('--check', src + '/host.patch')) { apply(src + '/host.patch'); console.log('host.patch applied') }
else if (ok('--reverse', '--check', src + '/host.patch')) console.log('host.patch already applied')
else {
  // The checkout has an earlier version: find it in the patch's history, reverse it, then apply this one.
  const previous = path.join(os.tmpdir(), 'outsource-host-previous.patch')
  let found = false
  for (const commit of git('log', '-n', '30', '--format=%H', '--', 'integration/intel-app/host.patch').split('\n').filter(Boolean)) {
    await writeFile(previous, execFileSync('git', ['show', commit + ':integration/intel-app/host.patch']))
    if (ok('--reverse', '--check', previous)) { found = true; break }
  }
  if (!found) throw Error('host.patch does not apply, and the checkout has none of its earlier versions either. Bring Intel\'s files to one of them first.')
  apply('--reverse', previous)
  if (!ok('--check', src + '/host.patch')) { apply(previous); throw Error('host.patch does not apply after reversing the previous version; the checkout is unchanged.') }
  apply(src + '/host.patch'); console.log('host.patch upgraded from the previous version')
}
const lib = host + '/app/lib/outsource'
// The public repository carries an empty index. Preserve a private host export on restaging.
const providers = await readFile(lib + '/server/provider-index.json').catch(e => {
  if (e.code !== 'ENOENT') throw e
})
await rm(lib, {recursive: true, force: true})
await cp('app/server', lib + '/server', {recursive: true})
if (providers) await writeFile(lib + '/server/provider-index.json', providers)
await cp('app/shared', lib + '/shared', {recursive: true})
for (const f of ['types.d.mts', 'store.d.mts', 'respond.d.mts', 'billing.d.mts', 'directory.d.mts', 'live.d.mts', 'params.d.mts']) await cp(src + '/types/' + f, lib + '/server/' + f)
await cp(src + '/adapter.ts', lib + '/adapter.ts')
// The MCP server sits beside server/ and shared/ there, so its import of the shared code moves up one level less.
await mkdir(lib + '/mcp', {recursive: true})
for (const f of ['tools.mjs', 'http.mjs', 'chatgpt-operations.mjs']) await writeFile(lib + '/mcp/' + f, (await readFile('mcp/' + f, 'utf8')).replaceAll("'../app/shared/", "'../shared/"))
await cp(src + '/types/mcp-http.d.mts', lib + '/mcp/http.d.mts')
await writeFile(lib + '/SOURCE.md', 'Vendored from https://github.com/tarous89/trialagents_outsource at ' + git('rev-parse', 'HEAD') + ' by scripts/stage-app.mjs. Edit it there, not here.\n')
await cp(src + '/app', host + '/app', {recursive: true})
await cp(src + '/worker.mjs', host + '/scripts/outsource-worker.mjs')
await mkdir(host + '/public/outsource-assets', {recursive: true})
for (const f of ['outsource.html', 'outsource.js', 'outsource-claude.html', 'outsource-chatgpt.html']) await cp('dist/' + f, host + '/public/outsource-assets/' + f)
console.log('Staged into', host)
