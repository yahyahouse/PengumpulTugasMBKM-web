import type { Timestamp } from './types'

const dateFormatter = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' })

export function formatDate(value: Timestamp | undefined): string {
  if (value === null || value === undefined || value === '') return '-'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '-' : dateFormatter.format(date)
}

export type Verification = 'pending' | 'approved' | 'rejected'

export function verificationOf(verifikasi: boolean | null | undefined): Verification {
  if (verifikasi === true) return 'approved'
  if (verifikasi === false) return 'rejected'
  return 'pending'
}

const SIGNATURES: Array<{ bytes: number[]; mime: string; ext: string }> = [
  { bytes: [0x25, 0x50, 0x44, 0x46], mime: 'application/pdf', ext: 'pdf' },
  { bytes: [0x89, 0x50, 0x4e, 0x47], mime: 'image/png', ext: 'png' },
  { bytes: [0xff, 0xd8, 0xff], mime: 'image/jpeg', ext: 'jpg' },
  { bytes: [0x50, 0x4b, 0x03, 0x04], mime: 'application/zip', ext: 'zip' },
]

/** Turns a Jackson base64 byte[] into a Blob, guessing the type from its magic bytes. */
export function base64ToFile(base64: string): { blob: Blob; ext: string } {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  const match = SIGNATURES.find((s) => s.bytes.every((b, i) => bytes[i] === b))
  return {
    blob: new Blob([bytes], { type: match?.mime ?? 'application/octet-stream' }),
    ext: match?.ext ?? 'bin',
  }
}

export function downloadBase64(base64: string, baseName: string) {
  const { blob, ext } = base64ToFile(base64)
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${baseName}.${ext}`
  link.click()
  URL.revokeObjectURL(url)
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/** Reports sent before titles existed show the start of their text instead. */
export function reportTitle(report: { judul: string | null; laporan: string }): string {
  if (report.judul) return report.judul
  const text = report.laporan.trim().replace(/\s+/g, ' ')
  return text.length > 60 ? `${text.slice(0, 60)}…` : text || '(tanpa judul)'
}

const URL_PATTERN = /(https?:\/\/[^\s<>"')]+)/g

/** Splits text into plain parts and http(s) links, so links can be rendered as anchors without HTML injection. */
export function splitLinks(text: string): Array<{ text: string; href?: string }> {
  return text
    .split(URL_PATTERN)
    .filter((part) => part !== '')
    .map((part) => (/^https?:\/\//.test(part) ? { text: part, href: part } : { text: part }))
}
