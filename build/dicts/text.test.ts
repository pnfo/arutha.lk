import { describe, expect, it } from 'vitest'
import { markupMeaning, newStats, type MarkupCtx } from './text'

const ctx = (heads: string[], linkSenses = false): MarkupCtx => ({
  abbrevs: { 'නා.': 'නාම පදය', 'නා.ප්‍ර.': 'නාම ප්‍රකෘතිය', 'ක්‍රි.': 'ක්‍රියා පදය', 'ව්‍යාක.': 'ව්‍යාකරණයෙහි', 'සං.': 'සංස්කෘත', 'පා.': 'පාලි', 'n.': 'Noun' },
  isHeadword: w => heads.includes(w), linkSenses, stats: newStats(),
})
const m = (meaning: string, c = ctx([])) => markupMeaning({ word: 'x', meaning }, c)

describe('text dictionary markup', () => {
  it('escapes the text before marking it up', () => {
    expect(m('a <b> & c')).toBe('a &lt;b&gt; &amp; c')
  })
  it('marks labels and sense numbers', () => {
    expect(m('[නා.] අංකය')).toBe('<abbr data-a="නා.">නා.</abbr> අංකය')
    expect(m('1. [නා.] a\n2. (ව්‍යාක.) b')).toBe('<b class="sn">1.</b> <abbr data-a="නා.">නා.</abbr> a<br><b class="sn">2.</b> (<abbr data-a="ව්‍යාක.">ව්‍යාක.</abbr>) b')
    // the number after the labels comes first
    expect(m('[ක්‍රි.] 1. පමුණුවා')).toBe('<b class="sn">1.</b> <abbr data-a="ක්‍රි.">ක්‍රි.</abbr> පමුණුවා')
    // an unknown label stays a grammar label
    const c = ctx([])
    expect(m('[Xyz.] a', c)).toBe('<span class="gram">Xyz.</span> a')
    expect(c.stats.unknownLabels.get('Xyz.')).toBe(1)
  })
  it('marks the labels of etymology brackets', () => {
    expect(m('මිදුල (පා. සං. අඞ්ගණ)')).toBe('මිදුල (<abbr data-a="පා.">පා.</abbr> <abbr data-a="සං.">සං.</abbr> අඞ්ගණ)')
  })
  it('marks the signs of sources inside citation brackets', () => {
    const c = { ...ctx([]), sources: { 'රු': 'රුවන්මල', 'අමා': 'අමාවතුර', 'ශුසිං අ': 'x' } }
    expect(m('රු පර්වතය (රු 189. අමා 1. 214²⁵) රු 5 (ශුසිංඅ 4) (රුක 2)', c)).toBe(
      'රු පර්වතය <span class="cite">(<abbr class="src" data-a="රු">රු</abbr> 189. <abbr class="src" data-a="අමා">අමා</abbr> 1. 214²⁵)</span> රු 5 <span class="cite">(<abbr class="src" data-a="ශුසිං අ">ශුසිංඅ</abbr> 4)</span> (රුක 2)')
  })
  it('links breakups and see references to headwords', () => {
    const c = ctx(['අංග', 'අඞ්කය'])
    expect(m('[අංග+අංගී]\n[නා.] අංකය; අඞ්කය බ.', c)).toBe(
      '<span class="breakup">[<a data-dict="අංග">අංග</a> + අංගී]</span><br><abbr data-a="නා.">නා.</abbr> අංකය; <a data-dict="අඞ්කය">අඞ්කය</a> බ.')
    expect(m('ශ්‍රී බ.', c)).toBe('ශ්‍රී බ.')
    expect(m("'අඞ්කය' බ. (නි)", { ...c, abbrevs: { 'නි': 'නිපාත' } })).toBe(`'<a data-dict="අඞ්කය">අඞ්කය</a>' බ. (<abbr data-a="නි">නි</abbr>)`)
    expect(c.stats.unresolvedRefs).toEqual(['ශ්‍රී'])
  })
  it('links the senses of the English-Sinhala dictionaries', () => {
    expect(m('1. [n.] ආදරය\n2. [n.] නැති වචනය', ctx(['ආදරය'], true))).toBe(
      '<b class="sn">1.</b> <abbr data-a="n.">n.</abbr> <a data-dict="ආදරය">ආදරය</a><br><b class="sn">2.</b> <abbr data-a="n.">n.</abbr> නැති වචනය')
  })
})

describe('the cleaning of the text (M3)', async () => {
  const { cleanLine } = await import('./text')
  it('fixes the encoding', () => {
    expect(cleanLine('ඇල්fපැල්fපා')).toBe('ඇල්ෆැල්ෆා')
    expect(cleanLine('අ‍ඥේයවාදය ‍තොරතුර')).toBe('අඥේයවාදය තොරතුර') // joiners that join nothing
    expect(cleanLine('ක්‍ෂණ ක්‍රම ක්‍ය')).toBe('ක්‍ෂණ ක්‍රම ක්‍ය') // kept
    expect(cleanLine('a b​c')).toBe('a bc')
  })
  it('fixes the spacing and punctuation', () => {
    expect(cleanLine(' තේරුම ;  අදහස . ')).toBe('තේරුම; අදහස.')
    expect(cleanLine('(නා. ) ( වෙන්කර ) x')).toBe('(නා.) (වෙන්කර) x')
    expect(cleanLine('පාපී ; ; සාපරාධි.. ආදී...')).toBe('පාපී; සාපරාධි. ආදී...')
  })
  it('marks the page of the printed book on the last line', () => {
    expect(m('[නා.] අංකය\n{පි. 6 2839}')).toBe('<abbr data-a="නා.">නා.</abbr> අංකය<br><span class="lnum">(6 කා. 2839 පි.)</span>')
    expect(m('{පි. 23-1 12}\nඅංකය')).toBe('{පි. 23-1 12}<br>අංකය')
  })
  it('follows the conventions of සිංහල ශබ්දකෝෂය (kosha)', () => {
    const c: MarkupCtx = { ...ctx(['කර', 'කරණ්ඩකය']), kosha: true, abbrevs: { 'නා.': 'නාම', 'ප්‍ර.': 'ප්‍රකෘතිය', 'සං.': 'සංස්කෘත', 'කථා.': 'කථා ව්‍යවහාරය' },
      sources: { 'රත්නා.': 'රත්නාවලිය', 'බුත්ස.': 'බුත්සරණ, 1930; (ඤා.) බුත්සරණ, ඤාණවිමල සංස්., 1955', 'ලංශිලා.': 'ලංකා ශිලාලිපි' } }
    // (a citation is set small, sign and place; with an edition the tooltip key names it: "බුත්ස.|ඤා.")
    // several labels in one bracket, the etymology with its brackets, a breakup part with a raised number
    expect(m('[කර¹ + තල]\n[නා. ප්‍ර.] අත\n[සං. කරතල.]', c)).toBe('<span class="breakup">[<a data-dict="කර">කර¹</a> + තල]</span><br>' +
      '<abbr data-a="නා.">නා.</abbr> <abbr data-a="ප්‍ර.">ප්‍ර.</abbr> අත<br>[<abbr data-a="සං.">සං.</abbr> කරතල.]')
    // sense letters, citations without brackets (with an edition, a volume), a sign that is not listed
    expect(m('අ. = කරණ්ඩකය: රත්නා. 478-18; බුත්ස. (ඤා.) 314-13; ලංශිලා. I 88-4; නැති. 5\nආ. (කථා.) කරටිය', c)).toBe(
      '<b class="sn">අ.</b> = කරණ්ඩකය: <span class="cite"><abbr class="src" data-a="රත්නා.">රත්නා.</abbr> 478-18</span>; <span class="cite"><abbr class="src" data-a="බුත්ස.|ඤා.">බුත්ස.</abbr> (ඤා.) 314-13</span>; ' +
      '<span class="cite"><abbr class="src" data-a="ලංශිලා.">ලංශිලා.</abbr> I 88-4</span>; <span class="cite">නැති. 5</span><br><b class="sn">ආ.</b> (<abbr data-a="කථා.">කථා.</abbr>) කරටිය')
    // places of other shapes; a general label with an edition is a source
    expect(m('රත්නා. 11- 28, 32-9; රත්නා. III 29 (81-4); රත්නා. 3 (සං. 1); කථා. (කෘෂි.) 26 පි.; x', c)).toBe(
      '<span class="cite"><abbr class="src" data-a="රත්නා.">රත්නා.</abbr> 11- 28, 32-9</span>; <span class="cite"><abbr class="src" data-a="රත්නා.">රත්නා.</abbr> III 29 (81-4)</span>; ' +
      '<span class="cite"><abbr class="src" data-a="රත්නා.">රත්නා.</abbr> 3 (සං. 1)</span>; <span class="cite"><abbr data-a="කථා.">කථා.</abbr> (කෘෂි.) 26 පි.</span>; x')
    // a see reference to a headword with its raised number; a place in a book is not one
    expect(m('කර යට බ.', c)).toBe('<a data-dict="කර">කර</a> යට බ.')
    expect(m('කර¹ බ.; රත්නා. 38-14 බ.', c)).toBe('<a data-dict="කර">කර¹</a> බ.; <span class="cite"><abbr class="src" data-a="රත්නා.">රත්නා.</abbr> 38-14</span> බ.')
    expect(c.stats.unresolvedRefs).toEqual([])
    // "අ.=" without a space; the edition of a cited book is not a label
    expect(m('අ.= කරණ්ඩකය: බුත්ස. (කථා.) 3; (කථා.) x', c)).toBe('<b class="sn">අ.</b> = කරණ්ඩකය: <span class="cite"><abbr class="src" data-a="බුත්ස.">බුත්ස.</abbr> (කථා.) 3</span>; (<abbr data-a="කථා.">කථා.</abbr>) x')
    // a dictionary cited without a place; an unlisted word at the end of a sense stays as it is
    expect(m('ඌ. බබලන: රත්නා. — සා. ශුද්ධ; පුණ්‍යවත්: රත්නා.; බුත්ස. (2) x; අත: කරටිය.', c)).toBe('<b class="sn">ඌ.</b> බබලන: ' +
      '<span class="cite"><abbr class="src" data-a="රත්නා.">රත්නා.</abbr></span> — සා. ශුද්ධ; පුණ්‍යවත්: <span class="cite"><abbr class="src" data-a="රත්නා.">රත්නා.</abbr></span>; ' +
      '<span class="cite"><abbr class="src" data-a="බුත්ස.">බුත්ස.</abbr></span> (2) x; අත: කරටිය.')
    expect(m('2. කරඬු [නා.] x: "රත්නා. කියයි" රත්නා. 3', c)).toBe('<b class="sn">2.</b> කරඬු <abbr data-a="නා.">නා.</abbr> x: "රත්නා. කියයි" <span class="cite"><abbr class="src" data-a="රත්නා.">රත්නා.</abbr> 3</span>')
  })
})
