import { useEffect, useState } from 'react'
import type { MediaKind, QuestionMedia, Quiz } from './types'

/**
 * Imagens e músicas das perguntas ficam no IndexedDB do navegador, fora do quiz: o localStorage
 * tem poucos megabytes e não guarda arquivos. O quiz só guarda o id do arquivo.
 */
const DB_NAME = 'trivialis-media'
const STORE = 'files'

export const MAX_MEDIA_BYTES = 25 * 1024 * 1024

export const MEDIA_ACCEPT: Record<MediaKind, string> = { image: 'image/*', audio: 'audio/*' }

/** Arquivos órfãos mais novos que isto ficam: podem ser de um quiz ainda aberto no editor, sem salvar. */
const PRUNE_GRACE_MS = 24 * 60 * 60 * 1000

type StoredMedia = { file: Blob; savedAt: number }

let dbPromise: Promise<IDBDatabase> | null = null

function openDb(): Promise<IDBDatabase> {
  dbPromise ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => {
      dbPromise = null
      reject(request.error)
    }
  })
  return dbPromise
}

function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const request = action(db.transaction(STORE, mode).objectStore(STORE))
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
      }),
  )
}

/** Tipo de mídia do arquivo, ou null se não for imagem nem áudio. */
export function mediaKindOf(file: File): MediaKind | null {
  if (file.type.startsWith('image/')) return 'image'
  if (file.type.startsWith('audio/')) return 'audio'
  return null
}

/** Guarda o arquivo e devolve a referência para pôr na pergunta. */
export async function storeMedia(file: File, id: string): Promise<QuestionMedia> {
  const kind = mediaKindOf(file)
  if (!kind) throw new Error('Escolha uma imagem ou um arquivo de áudio.')
  if (file.size > MAX_MEDIA_BYTES) {
    throw new Error(`O arquivo tem ${formatBytes(file.size)}; o limite é ${formatBytes(MAX_MEDIA_BYTES)}.`)
  }
  const stored: StoredMedia = { file, savedAt: Date.now() }
  await run('readwrite', (store) => store.put(stored, id))
  return { id, kind, name: file.name }
}

async function loadMedia(id: string): Promise<Blob | undefined> {
  const stored = await run<StoredMedia | undefined>('readonly', (store) => store.get(id))
  return stored?.file
}

/**
 * Apaga os arquivos que nenhum quiz nem partida usa mais. Remover a mídia no editor não apaga
 * o arquivo na hora: o quiz pode não ser salvo, e uma partida em andamento ainda o mostra.
 */
export async function pruneMedia(inUse: Set<string>, now = Date.now()): Promise<void> {
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(STORE, 'readwrite')
    const request = transaction.objectStore(STORE).openCursor()
    request.onsuccess = () => {
      const cursor = request.result
      if (!cursor) return
      const stored = cursor.value as StoredMedia
      if (!inUse.has(String(cursor.key)) && now - stored.savedAt > PRUNE_GRACE_MS) cursor.delete()
      cursor.continue()
    }
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error)
  })
}

/** Ids dos arquivos usados pelas perguntas destes quizzes. */
export function mediaIdsOf(quizzes: Iterable<Quiz>): Set<string> {
  const ids = new Set<string>()
  for (const quiz of quizzes) {
    for (const section of quiz.sections) {
      for (const question of section.questions) {
        if (question.media) ids.add(question.media.id)
        if (question.kind === 'music') {
          if (question.audio) ids.add(question.audio.id)
          if (question.cover) ids.add(question.cover.id)
        }
      }
    }
  }
  return ids
}

export type MediaUrl = { status: 'loading' } | { status: 'missing' } | { status: 'ready'; url: string }

/** Endereço temporário para mostrar ou tocar o arquivo. */
export function useMediaUrl(id: string | null | undefined): MediaUrl {
  const [state, setState] = useState<{ id: string; value: MediaUrl } | null>(null)
  useEffect(() => {
    if (!id) return
    let url: string | null = null
    let cancelled = false
    loadMedia(id)
      .then((blob) => {
        if (cancelled) return
        if (!blob) return setState({ id, value: { status: 'missing' } })
        url = URL.createObjectURL(blob)
        setState({ id, value: { status: 'ready', url } })
      })
      .catch(() => {
        if (!cancelled) setState({ id, value: { status: 'missing' } })
      })
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [id])
  if (!id) return { status: 'missing' }
  return state?.id === id ? state.value : { status: 'loading' }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0).replace('.', ',')} MB`
}
