import { describe, expect, it } from 'vitest'
import { base64ToFile, formatBytes, formatDate, reportTitle, splitLinks, verificationOf } from './format'
import { pendingFirst } from './queries'
import { programLabel } from './programs'

describe('verificationOf', () => {
  it('maps the backend tri-state', () => {
    expect(verificationOf(null)).toBe('pending')
    expect(verificationOf(true)).toBe('approved')
    expect(verificationOf(false)).toBe('rejected')
  })
})

describe('formatDate', () => {
  it('accepts epoch millis and ISO strings, and dashes out missing values', () => {
    expect(formatDate(Date.UTC(2026, 0, 2, 3, 4))).toContain('2026')
    expect(formatDate('2026-01-02T03:04:00Z')).toContain('2026')
    expect(formatDate(null)).toBe('-')
    expect(formatDate('not a date')).toBe('-')
  })
})

describe('base64ToFile', () => {
  it('detects PDF from magic bytes', () => {
    const { blob, ext } = base64ToFile(btoa('%PDF-1.7 rest'))
    expect(ext).toBe('pdf')
    expect(blob.type).toBe('application/pdf')
  })

  it('falls back to a binary blob for unknown content', () => {
    expect(base64ToFile(btoa('hello')).ext).toBe('bin')
  })
})

describe('programLabel', () => {
  it('labels known IDs and degrades gracefully', () => {
    expect(programLabel(1)).toBe('Bangkit Academy')
    expect(programLabel(99)).toBe('Program #99')
    expect(programLabel(null)).toBe('-')
  })
})

describe('formatBytes', () => {
  it('uses B, KB and MB', () => {
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(2048)).toBe('2 KB')
    expect(formatBytes(5.5 * 1024 * 1024)).toBe('5.5 MB')
  })
})

describe('pendingFirst', () => {
  it('orders pending before decided, newest first within each group', () => {
    const items = [
      { id: 'decided-new', verifikasi: true, waktuUpdate: 30, waktuPengumpulan: null },
      { id: 'pending-old', verifikasi: null, waktuUpdate: null, waktuPengumpulan: 10 },
      { id: 'pending-new', verifikasi: null, waktuUpdate: 20, waktuPengumpulan: 5 },
      { id: 'rejected-old', verifikasi: false, waktuUpdate: 1, waktuPengumpulan: null },
    ]
    expect(pendingFirst(items).map((i) => i.id)).toEqual(['pending-new', 'pending-old', 'decided-new', 'rejected-old'])
  })
})

describe('reportTitle', () => {
  it('uses the title, or the start of the text for older reports', () => {
    expect(reportTitle({ judul: 'Minggu 1', laporan: 'x' })).toBe('Minggu 1')
    expect(reportTitle({ judul: null, laporan: 'a'.repeat(80) })).toBe(`${'a'.repeat(60)}…`)
    expect(reportTitle({ judul: null, laporan: '  ' })).toBe('(tanpa judul)')
  })
})

describe('splitLinks', () => {
  it('turns http(s) URLs into link parts and leaves other text alone', () => {
    expect(splitLinks('lihat https://a.com/x?y=1 dan http://b.id.')).toEqual([
      { text: 'lihat ' },
      { text: 'https://a.com/x?y=1', href: 'https://a.com/x?y=1' },
      { text: ' dan ' },
      { text: 'http://b.id.', href: 'http://b.id.' },
    ])
    expect(splitLinks('javascript:alert(1)')).toEqual([{ text: 'javascript:alert(1)' }])
  })
})
