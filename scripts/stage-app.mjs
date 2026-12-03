// Installs this revision of Outsource into a checkout of the Intel web app (tarous89/intel_agent_app),
// as Pipeline and CTIS are: the server code under app/lib/outsource, the routes, the worker and the
// built page under public/outsource-assets. The edits to Intel's own files (proxy.ts, the sign-in
// page, the Stripe webhook and scripts/start-render.mjs) are in integration/intel-app/host.patch and
// are applied only if not already present.
//   npm run build && node scripts/stage-app.mjs /path/to/intel_agent_app
import {cp, mkdir, rm, writeFile} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import path from 'node:path'
const target = process.argv[2]
if (!target) throw Error('Usage: node scripts/stage-app.mjs /path/to/intel_agent_app')
const host = path.resolve(target), src = path.resolve('integration/intel-app'), git = (...a) => execFileSync('git', a).toString().trim()
try { execFileSync('git', ['-C', host, 'apply', '--check', src + '/host.patch'], {stdio: 'ignore'}); execFileSync('git', ['-C', host, 'apply', src + '/host.patch']); console.log('host.patch applied') }
catch { execFileSync('git', ['-C', host, 'apply', '--reverse', '--check', src + '/host.patch']); console.log('host.patch already applied') }
const lib = host + '/app/lib/outsource'
await rm(lib, {recursive: true, force: true})
await cp('app/server', lib + '/server', {recursive: true})
await cp('app/shared', lib + '/shared', {recursive: true})
for (const f of ['types.d.mts', 'store.d.mts', 'respond.d.mts', 'billing.d.mts', 'directory.d.mts']) await cp(src + '/types/' + f, lib + '/server/' + f)
await cp(src + '/adapter.ts', lib + '/adapter.ts')
await writeFile(lib + '/SOURCE.md', 'Vendored from https://github.com/tarous89/trialagents_outsource at ' + git('rev-parse', 'HEAD') + ' by scripts/stage-app.mjs. Edit it there, not here.\n')
await cp(src + '/app', host + '/app', {recursive: true})
await cp(src + '/worker.mjs', host + '/scripts/outsource-worker.mjs')
await mkdir(host + '/public/outsource-assets', {recursive: true})
for (const f of ['outsource.html', 'outsource.js']) await cp('dist/' + f, host + '/public/outsource-assets/' + f)
console.log('Staged into', host)
