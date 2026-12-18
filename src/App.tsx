import { useCallback, useState } from 'react'
import { showAdBreak } from './ads'
import { CardPreview } from './components/CardPreview'
import { Hand } from './components/Hand'
import { History } from './components/History'
import { MenuIcon } from './components/icons'
import { GameOver, Menu } from './components/Overlays'
import { PlayerBar } from './components/PlayerBar'
import { Table } from './components/Table'
import { whoseTurn } from './game/engine'
import { useGame } from './hooks/useGame'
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
        <header className="topbar">
          <PlayerBar
            side="mgr"
            hp={state.players.mgr.hp}
            effects={state.effects.filter((e) => e.owner === 'mgr')}
            deckCount={state.players.mgr.drawPile.length}
            cardsInHand={state.players.mgr.hand.length}
          />
          <button type="button" className="icon-btn" aria-label="Menu" onClick={() => setMenuOpen(true)}>
            <MenuIcon />
          </button>
        </header>
        <Table state={state} bindPeek={bind} peekKey={peekKey} glow={outro?.stage === 'glow'}>
          <History history={state.history} effects={state.effects} bindPeek={bind} peekKey={peekKey} onDragStart={close} pendingRound={pendingRound} />
        </Table>

        {/* Hovering shows the card above the hand without covering it. */}
        {peek && !peek.pinned && preview}
      </div>

      <Hand state={state} bindPeek={bind} peekKey={peekKey} />
      <PlayerBar
        side="dev"
        hp={state.players.dev.hp}
        effects={state.effects.filter((e) => e.owner === 'dev')}
        deckCount={state.players.dev.drawPile.length}
      />

      {peek?.pinned && preview}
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
