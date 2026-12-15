/**
 * The text format of data/dicts/*.txt: entries separated by blank lines, the headword on the first line
 * ("අංක, අඞ්ක": variants separated by commas when `aliases` is set), the meaning on the lines after it.
 *
 * Markup (the vocabulary of web/src/composables/dict.ts cleanMeaning; the text is html-escaped first):
 *  - [නා.] (ව්‍යාක.) [n.]          -> <abbr data-a="නා.">නා.</abbr> when the label is in the dictionary's list
 *                                     (data/abbrev/<code>.json), otherwise <span class="gram">
 *  - (සං. අඞ්කන පා. අඞ්කුස)         -> abbreviations inside etymology brackets
 *  - "1. " at the start of a line   -> <b class="sn">1.</b>
 *  - [අංග+අංගී] as the first line   -> <span class="breakup">, parts that are headwords linked
 *  - "අඞ්කය බ." (see)               -> <a data-dict="අඞ්කය"> when it is a headword
 *  - linkSenses: a sense that is a headword (English-Sinhala senses are Sinhala-English headwords and back)
 *  - {පි. 6 2839} as the last line   -> <span class="lnum">(6 කා. 2839 පි.)</span>: the volume and page of the printed book
 *  - kosha (සිංහල ශබ්දකෝෂය): brackets of several labels ([නා. ප්‍ර.], the etymology [සං. කරණ්ඩක.]), sense letters (අ. ආ.),
 *    citations that stand without brackets ("රත්නා. 478-18")
 * Lines are joined with <br>.
 */
import fs from 'node:fs'
import { escapeAttr, escapeHtml } from '@shared/normalize'
import type { DictRow } from './types'

/**
 * The mechanical cleaning of a line (M3): Unicode NFC, ෆ written as "fප" (an old font conversion), joiners that join
 * nothing (a ZWJ belongs after the hal kirima: ක්‍ෂ ක්‍ය ක්‍ර), invisible characters, the spacing around punctuation
 * ("X ; Y", "(නා. )") and doubled punctuation ("; ;", "..", not "...").
 */
export function cleanLine(s: string): string {
  return s.normalize('NFC')
    .replace(/f\u0db4/g, '\u0dc6')
    .replace(/(^|[^\u0dca])\u200d+/g, '$1').replace(/\u200d+(?=$|[^\u0d9a-\u0dc6])/g, '').replace(/\u200c/g, '')
    .replace(/[\u00a0\t]/g, ' ').replace(/[\u0000-\u0008\u000b-\u001f\u007f\u00ad\u200b\ufeff]/g, '')
    .replace(/ {2,}/g, ' ')
    .replace(/ +([,;:)\]])/g, '$1').replace(/([([]) +/g, '$1').replace(/ +\.(?=\s|$)/g, '.')
    .replace(/([,;])(?: ?\1)+/g, '$1').replace(/(?<!\.)\.\.(?!\.)/g, '.')
    .trim()
}

/**
 * The hand fixes of a dictionary (data/dict-fixes/<code>.tsv: headword, text, replacement; \\n a line break; # comments): applied to the
 * entry (its headword line and meaning) after the cleaning; the fixes that found nothing are returned (build report)
 */
export function readFixes(file: string): string[][] {
  if (!fs.existsSync(file)) return []
  return fs.readFileSync(file, 'utf8').split('\n').filter(l => l.trim() && !l.startsWith('#'))
    .map(l => l.split('\t').map(f => f.replace(/\\n/g, '\n').normalize('NFC')))
}

/**
 * opts.senses: the Sinhala senses of the English-Sinhala dictionary renamed everywhere (data/dict-fixes/senses.tsv: a
 * typo fixed once): on the sense lines of English-Sinhala (senses: 'lines') and as the headwords of Sinhala-English
 * (senses: 'headword')
 */
export function readTextDict(file: string, opts: { aliases?: boolean; fixes?: [string, string, string][]; missed?: string[]; senses?: Map<string, string>; sensesIn?: 'lines' | 'headword' } = {}): DictRow[] {
  const text = fs.readFileSync(file, 'utf8').replace(/\r\n?/g, '\n')
  const fixes = new Map<string, [string, string][]>()
  for (const [w, a, b] of (opts.fixes ?? []) as [string, string, string][]) fixes.set(w, [...(fixes.get(w) ?? []), [a, b]])
  const rows: DictRow[] = [], used = new Set<string>()
  for (const block of text.split(/\n\s*\n/)) {
    let lines = block.split('\n').map(cleanLine).filter(Boolean)
    if (lines.length < 2) continue
    const head = fixes.has(lines[0]) ? lines[0] : lines[0].split(/\s*,\s*/)[0] // the first variant names an entry
    if (fixes.has(head)) used.add(head)
    for (const [a, b] of fixes.get(head) ?? []) {
      const joined = lines.join('\n')
      if (!joined.includes(a)) { opts.missed?.push(`${head}: ${a}`); continue }
      lines = joined.replace(a, b).split('\n').map(cleanLine).filter(Boolean)
    }
    if (opts.senses?.size) {
      if (opts.sensesIn === 'headword') lines[0] = opts.senses.get(lines[0]) ?? lines[0]
      else lines = lines.map((l, i) => {
        const m = i ? /^((?:\d+\.\s*)?(?:\[[^\]]*\]\s*)*)(.+)$/.exec(l) : null
        return m && opts.senses!.has(m[2]) ? m[1] + opts.senses!.get(m[2]) : l
      })
    }
    const words = opts.aliases ? lines[0].split(/\s*,\s*/).filter(Boolean) : [lines[0]]
    rows.push({ word: words[0], aliases: words.slice(1), meaning: lines.slice(1).join('\n') })
  }
  if (opts.sensesIn === 'headword' && opts.senses?.size) mergeSame(rows)
  for (const w of fixes.keys()) if (!used.has(w)) opts.missed?.push(`${w}: no such headword`)
  return rows
}

/** the entries of the same headword (a renamed sense meets the correct one) as one: the senses renumbered, once each */
function mergeSame(rows: DictRow[]) {
  const first = new Map<string, DictRow>()
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i], f = first.get(r.word)
    if (!f) { first.set(r.word, r); continue }
    const senses = [...new Set([f.meaning, r.meaning].flatMap(m => m.split('\n')).map(l => l.replace(/^\d+\.\s*/, '')))]
    f.meaning = senses.length > 1 ? senses.map((l, j) => `${j + 1}. ${l}`).join('\n') : senses[0]
    rows.splice(i--, 1)
  }
}

export interface MarkupCtx {
  abbrevs: Record<string, string>
  /** is the word a headword (of any dictionary): links are only made to existing pages */
  isHeadword: (w: string) => boolean
  linkSenses?: boolean
  /** the signs of the dictionary's sources (data/abbrev/<code>-sources.json): marked inside citation brackets, "(මනි 59¹)" */
  sources?: Record<string, string>
  /**
   * the conventions of සිංහල ශබ්දකෝෂය: a bracket holds several labels ("[නා. ප්‍ර.]") or an etymology ("[සං. කරණ්ඩක.]"), senses
   * carry letters ("අ. ", "ආ. "), and a citation is the sign of a source and a place without brackets ("රත්නා. 478-18")
   */
  kosha?: boolean
  /** counts of what was marked, and the labels and references that were not resolved (build report) */
  stats: { abbr: number; gram: number; breakups: number; refs: number; senseLinks: number; unknownLabels: Map<string, number>; unresolvedRefs: string[] }
}

export function newStats(): MarkupCtx['stats'] {
  return { abbr: 0, gram: 0, breakups: 0, refs: 0, senseLinks: 0, unknownLabels: new Map(), unresolvedRefs: [] }
}

const link = (w: string, text = escapeHtml(w)) => `<a data-dict="${escapeAttr(w)}">${text}</a>`

function label(l: string, ctx: MarkupCtx): string {
  if (ctx.abbrevs[l] !== undefined) {
    ctx.stats.abbr++
    return `<abbr data-a="${escapeAttr(l)}">${escapeHtml(l)}</abbr>`
  }
  ctx.stats.gram++
  ctx.stats.unknownLabels.set(l, (ctx.stats.unknownLabels.get(l) || 0) + 1)
  return `<span class="gram">${escapeHtml(l)}</span>`
}

/** the labels inside an etymology bracket: "(සං. අඞ්ගච්ඡෙදන පා. අඞ්ගච්ඡෙදන)" */
function etymology(inner: string, ctx: MarkupCtx): string {
  return inner.replace(/(^|\s)([^\s.]+\.)(?=\s|$)/g, (m, sp, a) => ctx.abbrevs[a] !== undefined ? sp + label(a, ctx) : m)
}

/**
 * The signs of sources in a citation bracket: "(රු 189. කව් 346)", "(අමා 1. 214²⁵)", "(ජාගැ12¹⁰)". A sign is taken only when a
 * number follows it and it starts the bracket or follows a space or a stop; a sign printed with or without its inner space
 * ("ශුසිං අ", "ශුසිංඅ") is the same sign.
 */
const srcRes = new WeakMap<object, { re: RegExp; keys: Map<string, string> }>()
function citations(inner: string, ctx: MarkupCtx): string {
  const src = ctx.sources!
  let c = srcRes.get(src)
  if (!c) {
    const keys = new Map(Object.keys(src).map(k => [k.replace(/\s+/g, ''), k]))
    const alt = [...keys.keys()].sort((x, y) => y.length - x.length)
      .map(k => [...k].map(ch => ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join(' ?')).join('|')
    c = { re: new RegExp(`(^|[\\s.;,])(${alt})(?=\\.?\\s?[\\dIVXivx⁰¹²³⁴-⁹])`, 'g'), keys }
    srcRes.set(src, c)
  }
  return inner.replace(c.re, (m, pre, a) => {
    const k = c!.keys.get(a.replace(/\s+/g, ''))
    if (!k) return m
    ctx.stats.abbr++
    return `${pre}<abbr class="src" data-a="${escapeAttr(k)}">${a}</abbr>`
  })
}

/** kosha: "[නා. ප්‍ර.]" is two labels, "[සං. කරණ්ඩක.]" an etymology (its labels marked, the brackets kept) */
function koshaBracket(inner: string, ctx: MarkupCtx): string {
  const l = inner.trim()
  if (ctx.abbrevs[l] !== undefined) return label(l, ctx)
  const parts = l.split(/[\s,]+/).filter(Boolean)
  if (parts.every(p => ctx.abbrevs[p] !== undefined)) return parts.map(p => label(p, ctx)).join(' ')
  if (parts.some(p => ctx.abbrevs[p] !== undefined)) return `[${etymology(l, ctx)}]`
  return l.length <= 24 && parts.every(p => p.endsWith('.')) ? label(l, ctx) : `[${l}]`
}

/** kosha: the sign of a source before a place, "රත්නා. 478-18", "බුත්ස. (ඤා.) 314-13", "ලංශිලා. I 88-4" */
// the sign with its place is set small (as the citation brackets of the other dictionaries), so that the meaning stands out;
// with the mark of an edition the tooltip shows that edition alone: data-a="විශුද්ධි.|ස."
// a place: "478-18", "(ඤා.) 314-13", "I 88-4", "11-28, 32-9", "III 29 (81-4)", "3 (සං. 1)", "26 පි."
const openCite = /(^|[\s;,:(—"“”])([^\s;,:()<>"“”—=]+\.)(\s?(?:\(([^()<>]{1,14})\)\s?)?(?:[IVXLivxl]+\s)?\d+(?:\s?[-–.]\s?\d+)*(?:\s?පි\.)?(?:,\s?\d+(?:[-–.]\d+)*)*(?:\s?\([^()<>\d]{0,10}\d[^()<>]{0,8}\))?)/g
function openCitations(s: string, ctx: MarkupCtx): string {
  const src = ctx.sources!
  return s.replace(openCite, (m, pre, a, place, ed) => {
    // a general label is a source too when an edition follows it: "පාරිභා. (කෘෂි.) 26 පි." (the glossary of agriculture)
    if (ctx.abbrevs[a] !== undefined) return ed ? `${pre}<span class="cite">${label(a, ctx)}${place}</span>` : m
    if (src[a] === undefined) return a.length >= 4 ? `${pre}<span class="cite">${a}${place}</span>` : m // a sign the list lacks
    ctx.stats.abbr++
    const key = ed && src[a].includes(`(${ed})`) ? `${a}|${ed.replace(/\.$/, '')}.` : a
    return `${pre}<span class="cite"><abbr class="src" data-a="${escapeAttr(key)}">${a}</abbr>${place}</span>`
  }).replace(bareCite, (m, pre, a) => {
    // a dictionary is cited by the headword, without a place: "සහිඳ ලුණු: දේශීවෛ.", "සෝරත.; රේවත. — සා." (listed signs only)
    if (src[a] === undefined || ctx.abbrevs[a] !== undefined) return m
    ctx.stats.abbr++
    return `${pre}<span class="cite"><abbr class="src" data-a="${escapeAttr(a)}">${a}</abbr></span>`
  })
}
const bareCite = /(^|[:;,—]\s)([^\s;,:()<>"“”—=&]+\.)(?=\s*(?:[;,:—(-]|$))/g

const SUPS = /[⁰¹²³⁴-⁹]/g, hasSup = (p: string) => /[⁰¹²³⁴-⁹]/.test(p)

export function markupMeaning(row: DictRow, ctx: MarkupCtx): string {
  const lines = row.meaning.split('\n')
  const out: string[] = []
  lines.forEach((raw, i) => {
    // breakup on the first line: [අංග+අංගී]
    const bu = i === 0 && raw.match(/^\[([^\]]*\+[^\]]*)\]$/)
    if (bu) {
      ctx.stats.breakups++
      const parts = bu[1].split('+').map(p => p.trim())
      // a part with the raised number of its homonym ("කර¹") is the headword without it
      const head = (p: string) => ctx.isHeadword(p) ? p : hasSup(p) && ctx.isHeadword(p.replace(SUPS, '')) ? p.replace(SUPS, '') : ''
      out.push(`<span class="breakup">[${parts.map(p => head(p) ? link(head(p), escapeHtml(p)) : escapeHtml(p)).join(' + ')}]</span>`)
      return
    }
    // the place in the printed book, the last line: {පි. 6 2839}
    const pg = i === lines.length - 1 && raw.match(/^\{පි\. ([\d-]+) (\d+)\}$/)
    if (pg) {
      out.push(`<span class="lnum">(${pg[1]} කා. ${pg[2]} පි.)</span>`)
      return
    }
    let s = escapeHtml(raw)
    let sn = ''
    // the sense number, also when labels come first ("[ක්‍රි.] 1. ..."): in front, so that the senses line up
    const num = s.match(/^((?:\[[^\][]{1,24}\]\s*)*)(\d+)\.\s+/)
    if (num) {
      sn = `<b class="sn">${num[2]}.</b> `
      s = num[1] + s.slice(num[0].length)
    }
    if (ctx.kosha) {
      const letter = !sn && s.match(/^([අආඇඈඉඊඋඌඍඎ])\.(?:\s+|(?==))/)
      if (letter) {
        sn = `<b class="sn">${letter[1]}.</b> `
        s = s.slice(letter[0].length)
      }
      s = s.replace(/\[([^\][<>]{1,160})\]/g, (_, l) => koshaBracket(l, ctx))
    }
    // labels: [නා.] [n.] [Civ.] and (පාරිභා.) - a round bracket is a label when its whole content is one
    else s = s.replace(/\[([^\][]{1,24})\]/g, (_, l) => label(l.trim(), ctx))
    // (a list whose labels have no stop, "(නි)", is matched the same way: only what the list holds)
    // (kosha: not the edition of a cited book, "භෝජ. (ගු.) 195-17")
    s = s.replace(/\(([^()\s]{1,20})\)/g, (m, l, at: number) => ctx.abbrevs[l] === undefined ? m
      : ctx.kosha && /[^\s.]\.\s?$/.test(s.slice(Math.max(0, at - 3), at)) && /^\s?[\dIVXLivxl]/.test(s.slice(at + m.length, at + m.length + 2)) ? m
      : `(${label(l, ctx)})`)
    // etymology brackets with several labels
    if (!ctx.kosha) s = s.replace(/\(([^()]*\.[^()]*)\)/g, (m, inner) => m.includes('<abbr') ? m : `(${etymology(inner, ctx)})`)
    // a bracket with a sign of a source is a citation: set small, the text of the meaning stands out
    if (ctx.sources && ctx.kosha) s = openCitations(s, ctx)
    else if (ctx.sources) s = s.replace(/\(([^()<>]+)\)/g, (m, inner) => { const c = citations(inner, ctx); return c === inner ? m : `<span class="cite">(${c})</span>` })
    // see references: "අඞ්කය බ.", also quoted and with the parts shown ("'නි-ජර' බ." is the headword නිජර)
    // the kosha also writes "වධක යට බ." (see under වධක): the word before යට is the headword
    s = s.replace(/(^|[\s;,(])(['‘]?)([^\s;,.()<>'‘’]+)(['’]?)( යට)? බ\./g, (m, pre, q1, w, q2, under) => {
      if (under && !ctx.kosha) return m
      const tail = `${under ?? ''} බ.`
      if (ctx.kosha && !/\p{L}/u.test(w)) return m // "38-14 බ.": see a place in a book, not a headword
      const t = ctx.isHeadword(w) ? w : (q1 && w.includes('-') && ctx.isHeadword(w.replace(/-/g, ''))) ? w.replace(/-/g, '')
        : ctx.kosha && hasSup(w) && ctx.isHeadword(w.replace(SUPS, '')) ? w.replace(SUPS, '') : ''
      if (t) {
        ctx.stats.refs++
        return `${pre}${q1}${link(t, escapeHtml(w))}${q2}${tail}`
      }
      ctx.stats.unresolvedRefs.push(w)
      return m
    })
    if (ctx.linkSenses) {
      // "<labels> sense": the text after the labels is a headword of the paired dictionary
      const m = s.match(/^((?:<(?:abbr|span)[^>]*>[^<]*<\/(?:abbr|span)>\s*)*)(.+)$/)
      if (m && !m[2].includes('<')) {
        const target = unescape(m[2]).trim()
        if (ctx.isHeadword(target)) {
          ctx.stats.senseLinks++
          s = m[1] + link(target, m[2])
        }
      }
    }
    out.push(sn + s)
  })
  return out.join('<br>')
}

const unescape = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&')
