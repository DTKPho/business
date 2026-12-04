import { useState } from 'react'
import { quitGame } from '../game/turn'
import { useGame, useStore } from '../game/store'
import { log } from '../game/util'
import { Btn, Card, MoneyInput, Row, Toggle } from './ui'
import { money } from '../ui/format'

export function SettingsScreen() {
  const g = useGame()
  const run = useStore((s) => s.run)
  const ask = useStore((s) => s.ask)
  const exit = useStore((s) => s.exitToMenu)
  const importSave = useStore((s) => s.importSave)
  const toast = useStore((s) => s.toast)
  const [amount, setAmount] = useState(1_000_000)

  const exportSave = () => {
    const blob = new Blob([JSON.stringify(g)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `hypercroissance-${g.group.name}-${g.turn}.json`
    a.click()
  }
  const onImport = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'application/json'
    input.onchange = async () => {
      const f = input.files?.[0]
      if (!f) return
      const err = importSave(await f.text())
      if (err) toast(err, 'error')
      else toast('Partie chargée.')
    }
    input.click()
  }

  const cheat = (target: 'perso' | 'group') =>
    run((x) => {
      if (target === 'perso') x.personal.cash += amount
      else x.group.cash += amount
      x.cheated = true
      log(x, 'info', `🪄 Triche : +${money(amount)} ${target === 'perso' ? 'sur votre compte perso' : 'dans la trésorerie du groupe'}.`)
    }, 'Argent ajouté.')

  return (
    <div className="page">
      <h1>Options & triche</h1>
      <div className="grid-2">
        <Card title="Sauvegarde" help="La partie est sauvegardée automatiquement après chaque action.">
          <div className="inline">
            <Btn onClick={exportSave}>Exporter (.json)</Btn>
            <Btn onClick={onImport}>Importer…</Btn>
            <Btn
              kind="ghost"
              onClick={() =>
                navigator.clipboard.writeText(JSON.stringify(g)).then(
                  () => toast('Sauvegarde copiée dans le presse-papiers.'),
                  () => toast('Copie impossible ici.', 'error'),
                )
              }
            >
              Copier la sauvegarde
            </Btn>
          </div>
          <hr />
          <div className="inline">
            <Btn kind="ghost" onClick={() => ask('Partir à la retraite maintenant ? Votre score sera calculé sur la situation actuelle.', () => run((x) => quitGame(x)))}>
              Prendre sa retraite (finir la partie)
            </Btn>
            <Btn kind="danger" onClick={() => ask('Abandonner cette partie sans enregistrer de score ?', () => exit())}>
              Abandonner
            </Btn>
          </div>
        </Card>
        <Card title="🪄 Mode triche" help="Toute utilisation marque la partie « triche » dans le classement.">
          <Row label="Activer">
            <Toggle
              checked={g.cheatMode}
              onChange={(v) =>
                run((x) => {
                  x.cheatMode = v
                  if (v) {
                    x.cheated = true
                    log(x, 'info', '🪄 Mode triche activé : tous les déblocages sont disponibles.')
                  }
                })
              }
              label={g.cheatMode ? 'Actif : tout est débloqué' : 'Désactivé'}
            />
          </Row>
          {g.cheatMode && (
            <>
              <Row label="Montant">
                <MoneyInput value={amount} onChange={setAmount} />
              </Row>
              <div className="inline">
                <Btn onClick={() => cheat('group')}>Ajouter au groupe</Btn>
                <Btn onClick={() => cheat('perso')}>Ajouter en perso</Btn>
              </div>
            </>
          )}
          {g.cheated && <p className="badge bad">Cette partie est marquée « triche ».</p>}
        </Card>
      </div>
    </div>
  )
}
