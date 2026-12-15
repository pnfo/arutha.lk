// @vitest-environment jsdom
import fs from 'node:fs'
import { describe, expect, it } from 'vitest'
import { cleanMeaning, reserved, wordPath, sourceEdition } from './dict'

describe('word urls', () => {
  it('puts words that are routes under /word/', () => {
    expect(wordPath('about')).toBe('/word/about')
    expect(wordPath('About')).toBe('/word/About')
    expect(wordPath('love')).toBe('/love')
    expect(wordPath('ධම්ම')).toBe('/' + encodeURIComponent('ධම්ම'))
    expect(wordPath('a/b')).toBe('/a%2Fb')
  })
  it('has the routes of the server (server/ssr.go reserved)', () => {
    const go = fs.readFileSync('server/ssr.go', 'utf8') // vitest runs in the repo root
    const block = /var reserved = map\[string\]bool\{([\s\S]*?)\}\n/.exec(go)![1]
    expect([...block.matchAll(/"([^"]+)": true/g)].map(m => m[1]).sort()).toEqual([...reserved].sort())
  })
  it('shows the cited edition of a source alone', () => {
    const t = () => 'සන්නය I, 1925 (13 ශ. ව.); (ධ.) සන්නය, ධර්මරත්න, 1890; (ස.) සන්නය VII, සඞ්ඝරතන, 1946'
    expect(sourceEdition('විශුද්ධි.|ස.', t)).toEqual({ title: 'විශුද්ධි. (ස.)', text: 'සන්නය VII, සඞ්ඝරතන, 1946' })
    expect(sourceEdition('විශුද්ධි.', t).text).toBe(t())
    expect(sourceEdition('විශුද්ධි.|නැ.', t)).toEqual({ title: 'විශුද්ධි.', text: t() })
  })
  it('keeps only the meaning markup', () => {
    expect(cleanMeaning('<a data-dict="x" href="javascript:1" onclick="y">x</a><script>z</script><img src=x>')).toBe('<a data-dict="x">x</a>')
  })
})
