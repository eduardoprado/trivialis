import { useId } from 'react'
import { languageName, languageTag } from '../quiz/languages'
import type { Language } from '../quiz/types'

export type EditorLanguages = { primary: Language; second: Language | null }

type Props = {
  label: string
  languages: EditorLanguages
  value: string
  translated: string
  onChange: (value: string) => void
  onTranslatedChange: (value: string) => void
  placeholder?: string
  translatedPlaceholder?: string
  /** Número de linhas; sem isto, campo de uma linha. */
  rows?: number
  autoFocus?: boolean
}

/** Campo de texto que, no quiz bilíngue, ganha ao lado o mesmo campo na segunda língua. */
export default function BilingualField({
  label,
  languages,
  value,
  translated,
  onChange,
  onTranslatedChange,
  placeholder,
  translatedPlaceholder,
  rows,
  autoFocus,
}: Props) {
  const id = useId()
  const { primary, second } = languages

  function input(language: Language, text: string, change: (value: string) => void, hint?: string, focus?: boolean) {
    const props = {
      id: language === primary ? id : `${id}-2`,
      value: text,
      placeholder: hint,
      autoFocus: focus,
      lang: second ? language : undefined,
      'aria-label': second ? `${label} em ${languageName(language)}` : undefined,
      onChange: (event: { target: { value: string } }) => change(event.target.value),
    }
    return rows ? <textarea rows={rows} {...props} /> : <input type="text" {...props} />
  }

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {second ? (
        <div className="lang-pair">
          <div className="lang-input">
            <span className="lang-tag" aria-hidden="true">
              {languageTag(primary)}
            </span>
            {input(primary, value, onChange, placeholder, autoFocus)}
          </div>
          <div className="lang-input second">
            <span className="lang-tag" aria-hidden="true">
              {languageTag(second)}
            </span>
            {input(second, translated, onTranslatedChange, translatedPlaceholder)}
          </div>
        </div>
      ) : (
        input(primary, value, onChange, placeholder, autoFocus)
      )}
    </div>
  )
}
