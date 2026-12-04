// Empaquette le jeu en application macOS (.app) avec Electron.
// Usage : npm run mac            (sur Mac : universelle, signée ad hoc + .dmg)
//         npm run mac -- arm64   (ou x64, universal)
import { packager } from '@electron/packager'
import { execFileSync } from 'node:child_process'
import { existsSync, rmSync } from 'node:fs'
import path from 'node:path'

const onMac = process.platform === 'darwin'
const requested = process.argv[2]
// La version universelle nécessite les outils Apple (lipo) : uniquement sur Mac.
const archs = requested ? [requested] : onMac ? ['universal'] : ['arm64', 'x64']

for (const arch of archs) {
  const [appDir] = await packager({
    dir: '.',
    name: 'Hypercroissance',
    executableName: 'Hypercroissance',
    platform: 'darwin',
    arch,
    out: 'release',
    overwrite: true,
    asar: true,
    prune: true,
    icon: 'build/icon.icns',
    appBundleId: 'fr.hypercroissance.jeu',
    appCategoryType: 'public.app-category.simulation-games',
    appCopyright: 'Hypercroissance',
    darwinDarkModeSupport: true,
    // On n'embarque que le build web et le process principal
    ignore: (p) => p !== '' && !/^\/(dist|electron|package\.json)(\/|$)/.test(p),
  })
  const app = path.join(appDir, 'Hypercroissance.app')
  const zip = path.join('release', `Hypercroissance-mac-${arch}.zip`)
  if (existsSync(zip)) rmSync(zip)
  if (onMac) {
    // Signature ad hoc : indispensable pour lancer l'app sur Mac Apple Silicon
    execFileSync('codesign', ['--force', '--deep', '--sign', '-', app], { stdio: 'inherit' })
    execFileSync('ditto', ['-c', '-k', '--sequesterRsrc', '--keepParent', app, zip], { stdio: 'inherit' })
    const dmg = path.join('release', `Hypercroissance-mac-${arch}.dmg`)
    if (existsSync(dmg)) rmSync(dmg)
    execFileSync('hdiutil', ['create', '-volname', 'Hypercroissance', '-srcfolder', app, '-ov', '-format', 'UDZO', dmg], { stdio: 'inherit' })
    console.log(`✅ ${dmg}`)
  } else {
    execFileSync('zip', ['-qry', path.resolve(zip), 'Hypercroissance.app'], { cwd: appDir, stdio: 'inherit' })
    console.log(`✅ ${zip} (non signée : voir README pour l'ouvrir sur Mac)`)
  }
}
