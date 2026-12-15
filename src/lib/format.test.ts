import { describe, expect, it } from 'vitest'
import { base64ToFile, formatDate, verificationOf } from './format'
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
