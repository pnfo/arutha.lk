<template>
  <div class="space-y-5" data-testid="liyamu-page">
    <section class="card text-center">
      <img :src="img + 'icon.png'" alt="" class="mx-auto h-24 w-24 rounded-3xl shadow">
      <h1 class="brand-title mt-3 text-primary">ලියමු</h1>
      <p class="mt-1 text-lg">ඔබ ලියන දේ ඔබට පමණක් තබා දෙන සිංහල යතුරුපුවරුව</p>
      <p class="text-sm text-muted">Liyamu – the private Sinhala keyboard</p>
      <div class="mt-3 flex flex-wrap justify-center gap-2">
        <span v-for="c in promises" :key="c" class="chip on">{{ c }}</span>
      </div>
      <div class="mt-5 grid gap-2 sm:grid-cols-2">
        <component :is="p.url ? 'a' : 'div'" v-for="p in platforms" :key="p.name" :href="p.url || undefined" rel="noopener"
          class="card flex items-center justify-between gap-3 text-left" :class="p.url ? 'hover:border-primary' : 'opacity-70'" :data-testid="'liyamu-' + p.key">
          <span><span class="block font-medium">{{ p.name }}</span><span class="block text-xs text-muted">{{ p.where }}</span></span>
          <span class="chip" :class="{ on: p.url }">{{ p.url ? 'ලබාගන්න →' : 'ළඟදීම' }}</span>
        </component>
      </div>
    </section>

    <section class="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <img v-for="s in shots" :key="s[0]" :src="img + s[0] + '.png'" :alt="s[1]" loading="lazy" class="w-full rounded-2xl border border-line">
    </section>

    <section id="privacy" class="card prose">
      <h2>පෞද්ගලිකත්වය / Privacy</h2>
      <p>යතුරුපුවරුවක් ඔබ ලියන සියල්ල දකී: පණිවිඩ, මුරපද, බැංකු තොරතුරු. ඒ නිසා ලියමු සෑදුවේ මුල සිටම මෙසේය:</p>
      <ul>
        <li><b>ඔබ ලියන කිසිවක් රැස් කරන්නේ, ගබඩා කරන්නේ හෝ යවන්නේ නැත.</b> යතුරුපුවරුවේ අන්තර්ජාලයට සම්බන්ධ වන කේතයක් නැත.
          Android යෙදුම අන්තර්ජාල අවසරය ඉල්ලන්නේ නැත; iPhone යතුරුපුවරුව “Allow Full Access” ඉල්ලන්නේ නැත.</li>
        <li>ගිණුම් නැත, දැන්වීම් නැත, analytics නැත, ලුහුබැඳීම් නැත.</li>
        <li>මුරපද ක්ෂේත්‍ර සාමාන්‍ය අකුරෙන් ලියවේ; ඒවා යෝජනා සඳහා බලන්නේ නැත.</li>
        <li>ඔබේ උපාංගයේ පමණක් රැඳෙන දේ: සැකසුම් සහ ඔබ ලියාගත් කෙටි යෙදුම්. යෙදුම ඉවත් කළ විට ඒවාද ඉවත් වේ.</li>
        <li>වචන යෝජනා ලැබෙන්නේ යෙදුම තුළම ඇති වචන ලැයිස්තුවලිනි.</li>
      </ul>
      <p lang="en">Liyamu does not collect, store or send anything you type. It has no network code: the Android app does not
        request the internet permission and the iOS keyboard does not ask for Full Access. No accounts, no ads, no analytics.
        Only your settings and your own shortcuts are kept, on your device.</p>
      <p>ලියමු විවෘත මූලාශ්‍ර (GPL) මෘදුකාංගයකි<template v-if="LIYAMU_SOURCE">: <a :href="LIYAMU_SOURCE" rel="noopener">source code</a></template>.
        සියල්ල නොමිලේ; ගෙවිය යුතු පහසුකම් නැත.</p>
    </section>

    <section class="card prose">
      <h2>ලියන ක්‍රම / Layouts</h2>
      <table class="w-full">
        <tr v-for="[a, b] in layouts" :key="a" class="border-t border-line"><td class="py-1 pr-3">{{ a }}</td><td>{{ b }}</td></tr>
      </table>
    </section>

    <section class="card prose">
      <h2>නියම වචන පමණක් යෝජනා කරයි / Suggestions</h2>
      <table class="w-full">
        <tr v-for="[a, b] in features" :key="a" class="border-t border-line"><td class="py-1 pr-3">{{ a }}</td><td>{{ b }}</td></tr>
      </table>
      <p class="mt-2">වචන 146,000ක පමණ ලැයිස්තුවකි: මෙම ශබ්දකෝෂයේ ශීර්ෂ පද, pitaka.lk පොත්, එදිනෙදා කතා බස, ලංකාවේ ස්ථාන නාම 10,000ක් පමණ සහ නම්.</p>
    </section>

    <section class="card prose">
      <h2>පාලි සහ ධර්ම ග්‍රන්ථ සඳහා</h2>
      <ul>
        <li>රේඵය: ධර්ම → ධර්‍ම</li>
        <li>බැඳි අකුරු: බුද්ධ → බුද්‍ධ · ස්පර්ශ අකුරු: ධම්ම → ධම‍්ම</li>
        <li>අවශ්‍ය විට පාලි වචන යෝජනා: ධම්මං, භික්ඛූනං</li>
        <li>Mac සහ Windows: පැරණි FM / Isi අකුරු (FM Abhaya …) සඳහාද ලිවිය හැක</li>
      </ul>
    </section>

    <section class="card prose">
      <h2>අප ගැන</h2>
      <p>ලියමු නිර්මාණය කළේ අරුත.lk සහ pitaka.lk පවත්වාගෙන යන Path Nirvana Foundation විසිනි. එය ආරම්භ වූයේ පූජ්‍ය එම්. පඤ්ඤාසීහ හිමියන්ගේ
        “අක්ඛරාපාදයො” මෘදුකාංගයෙනි. යෝජනා සහ වැරදි: <a href="mailto:path.nirvana@gmail.com">path.nirvana@gmail.com</a></p>
    </section>
  </div>
</template>

<script setup lang="ts">
import { useHead } from '@unhead/vue'
import { LIYAMU, LIYAMU_SOURCE } from '@/apps'

const img = import.meta.env.BASE_URL + 'images/liyamu/'
const promises = ['අන්තර්ජාල අවසර නැත', 'දැන්වීම් නැත', 'නොමිලේ', 'Open source']
const platforms = [
  { key: 'android', name: 'Android', where: 'Google Play', url: LIYAMU.android },
  { key: 'ios', name: 'iPhone / iPad', where: 'App Store', url: LIYAMU.ios },
  { key: 'macos', name: 'Mac', where: 'macOS 12 +', url: LIYAMU.macos },
  { key: 'windows', name: 'Windows', where: 'Windows 10 / 11', url: LIYAMU.windows },
]
const shots: [string, string][] = [
  ['01-easy-singlish', 'පහසු සිංග්ලිෂ්: api heta colamba yan → අපි හෙට කොළඹ යනවා'],
  ['02-shorthand', 'ස්වර නැතිව: hri mn gdr ennm → හරි මං ගෙදර එන්නම්'],
  ['03-wijesekara', 'විජේසේකර යතුරු සැකැස්ම'],
  ['05-dark', 'අඳුරු තේමාව'],
]
const layouts: [string, string][] = [
  ['පහසු සිංග්ලිෂ්', 'chat එකක ලියන විදියට ලියා වචනය තෝරන්න: mama gedara yanawa → මම ගෙදර යනවා'],
  ['විජේසේකර', 'සම්මත යතුරු සැකැස්ම; අමතර අකුරු long press / Option යතුරෙන්'],
  ['හෙළකුරු යතුරු', 'ඔබ දන්නා ශබ්ද යතුරු: a අ, aa ආ, th ත, t ට, sh ශ'],
  ['English', 'යතුරුපුවරුව මාරු නොකර ඉංග්‍රීසි'],
]
const features: [string, string][] = [
  ['ස්වර නැතිව', 'hri ennm → හරි එන්නම් · gdr → ගෙදර · khmd → කොහොමද'],
  ['කුඩා වැරදි', 'gedar, gedra → ගෙදර'],
  ['අක්ෂර වින්‍යාසය', 'පුලුවන් → පුළුවන් · එලියට → එළියට'],
  ['ස්ථාන සහ නම්', 'homagama → හෝමාගම · col → කොළඹ · kandy → මහනුවර'],
  ['පෙර වචනය', 'api gedara g → ගියා, ගිහින්'],
  ['ඔබේම කෙටි යෙදුම්', 'bs → බුදු සරණයි'],
]
useHead({ title: 'ලියමු – සිංහල යතුරුපුවරුව / Liyamu Sinhala Keyboard | අරුත.lk' })
</script>
