import { useCallback, useState } from 'react'
import { showAdBreak } from './ads'
import { CardPreview } from './components/CardPreview'
import { Hand } from './components/Hand'
import { History } from './components/History'
import { ManagerRow } from './components/ManagerRow'
import { GameOver, Menu } from './components/Overlays'
import { SprintBar } from './components/SprintBar'
import { Table } from './components/Table'
import { whoseTurn } from './game/engine'
import { useGame } from './hooks/useGame'
import { useManagerFlip } from './hooks/useManagerFlip'
import { useRoundOutro } from './hooks/useRoundOutro'
import { resolvePeek, usePeek } from './lib/peek'

export default function App() {
  const { state, play, nextRound, restart } = useGame()
  const { peek, bind, close } = usePeek()
  const [menuOpen, setMenuOpen] = useState(false)
  const [adBusy, setAdBusy] = useState(false)

  const target = peek ? resolvePeek(state, peek.key) : null
  const peekKey = target ? peek!.key : null
  const myMove = whoseTurn(state) === 'dev'

  const playPeeked = useCallback(() => {
    if (target?.source === 'hand') play(target.card.uid)
    close()
  }, [target, play, close])

  const onNextRound = useCallback(() => {
    close()
    nextRound()
  }, [close, nextRound])

  // End of a round: your card glows, both cards fly into the history, then the next round starts.
  const outro = useRoundOutro(state, onNextRound)
  useManagerFlip(state)
  const pendingRound = outro && outro.stage !== 'done' ? outro.round : undefined
  const showGameOver = state.phase === 'over' && (!state.lastRound || outro?.stage === 'done')

  // Between games is the one place an ad shows.
  const newSprint = useCallback(async () => {
    setAdBusy(true)
    await showAdBreak('new_sprint')
    setAdBusy(false)
    close()
    restart()
  }, [close, restart])

  const preview = target && (
    <CardPreview
      target={target}
      pinned={peek!.pinned}
      canPlay={target.source === 'hand' && myMove}
      effects={state.effects}
      onPlay={playPeeked}
      onClose={close}
    />
  )

  return (
    <div className="app">
      <div className="upper">
        {/* Title kept for screen readers and the browser tab; the screen goes straight to the game. */}
        <h1 className="sr-only">Beat the Sprint</h1>
        <ManagerRow hand={state.players.mgr.hand} deckCount={state.players.mgr.drawPile.length} onMenu={() => setMenuOpen(true)} />
        <div className="board">
          <SprintBar sprint={state.sprint} lastRound={state.lastRound} />
          <Table state={state} bindPeek={bind} peekKey={peekKey} glow={outro?.stage === 'glow'}>
            <History history={state.history} effects={state.effects} bindPeek={bind} peekKey={peekKey} onDragStart={close} pendingRound={pendingRound} />
          </Table>

          {/* Hovering a card previews it over the meters and table (between the manager's row and your hand); a tap or click pins it there with its buttons. */}
          {preview}
        </div>
      </div>

      <Hand state={state} bindPeek={bind} peekKey={peekKey} />

      {menuOpen && (
        <Menu
          onClose={() => setMenuOpen(false)}
          onNewGame={() => {
            setMenuOpen(false)
            close()
            restart()
          }}
        />
      )}
      {showGameOver && <GameOver state={state} busy={adBusy} onRestart={newSprint} />}
    </div>
  )
}
