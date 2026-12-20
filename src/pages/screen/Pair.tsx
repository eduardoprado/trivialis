/**
 * Texto na primeira língua e, no quiz bilíngue, o mesmo na segunda: ao lado, separado por uma
 * barra, ou embaixo (`stacked`), em itálico e na cor da segunda língua.
 */
export default function Pair({ text, second, lang, stacked }: { text: string; second?: string | null; lang?: string; stacked?: boolean }) {
  return (
    <span className={`ps-pair${stacked ? ' stacked' : ''}`}>
      <span>{text}</span>
      {second && second !== text && (
        <span className="ps-second" lang={lang}>
          {second}
        </span>
      )}
    </span>
  )
}
