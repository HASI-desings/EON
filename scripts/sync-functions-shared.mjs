// Copies pure modules from packages/shared into supabase/functions/_shared/lib so the
// edge functions price orders, check hours and hash rider codes with the exact same code
// the apps use. Run after editing those modules: pnpm sync:functions
import { readFileSync, writeFileSync } from 'node:fs'
const mods = ['pricing', 'hours', 'riderCode', 'orderMachine']
for (const m of mods) {
  const src = readFileSync(`packages/shared/src/${m}.ts`, 'utf8')
  writeFileSync(`supabase/functions/_shared/lib/${m}.ts`, `// GENERATED from packages/shared/src/${m}.ts — do not edit (pnpm sync:functions)\n${src}`)
}
console.log('synced', mods.join(', '))
