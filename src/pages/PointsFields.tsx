import type { MusicQuestion, SplitPoints } from '../quiz/types'

export function PointsField({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label className="field points">
      <span>{label}</span>
      <input
        type="number"
        min={1}
        step={1}
        value={Number.isFinite(value) ? value : ''}
        onChange={(event) => onChange(event.target.valueAsNumber)}
      />
    </label>
  )
}

/** Pontuação por partes da pergunta de música: só a música, só o artista ou os dois. */
export function SplitPointsFields({ question, onChange }: { question: MusicQuestion; onChange: (question: MusicQuestion) => void }) {
  const { splitPoints, points } = question

  function setSplit(patch: Partial<SplitPoints>) {
    onChange({ ...question, splitPoints: { ...splitPoints, ...patch } })
  }

  function toggle(enabled: boolean) {
    // Ao ligar, acertar os dois já vale pelo menos a soma das partes.
    const sum = splitPoints.song + splitPoints.artist
    onChange({ ...question, splitPoints: { ...splitPoints, enabled }, points: enabled && !(points >= sum) ? sum : points })
  }

  return (
    <div className={`split-points${splitPoints.enabled ? ' on' : ''}`}>
      <label className="check">
        <input type="checkbox" checked={splitPoints.enabled} onChange={(event) => toggle(event.target.checked)} />
        Pontuar música e artista separados
      </label>
      {splitPoints.enabled && (
        <>
          <div className="split-points-fields">
            <PointsField label="Só a música" value={splitPoints.song} onChange={(song) => setSplit({ song })} />
            <PointsField label="Só o artista" value={splitPoints.artist} onChange={(artist) => setSplit({ artist })} />
            <PointsField label="Os dois" value={points} onChange={(both) => onChange({ ...question, points: both })} />
          </div>
          <p className="muted small">"Os dois" é o total de quem acerta a música e o artista. Para dar um bônus, coloque mais do que a soma.</p>
        </>
      )}
    </div>
  )
}
