/** The apps (lk.pitaka.dictionary; App Store "Arutha Sinhala Dictionary", id 6829488363, submitted 2026-11-01). The links
 *  are used by App.vue and About.vue; data/about/pali.html, public/offline.html, index.html (apple-itunes-app) and
 *  public/manifest.webmanifest have their own. IOS_SOON is shown while IOS_URL is empty. */
export const ANDROID_URL = 'https://play.google.com/store/apps/details?id=lk.pitaka.dictionary'
export const IOS_URL = 'https://apps.apple.com/app/id6829488363'
export const IOS_SOON = 'iPhone / iPad app – ළඟදීම'

/** Liyamu, the Sinhala keyboard (views/Liyamu.vue; app id lk.arutha.liyamu). A link that is still empty is shown as
 *  "ළඟදීම" (coming soon): fill each in when that release is out. LIYAMU_SOURCE once github.com/pnfo/liyamu is public. */
export const LIYAMU = {
  android: 'https://play.google.com/store/apps/details?id=lk.arutha.liyamu',
  ios: '',
  macos: '',   // https://github.com/pnfo/liyamu/releases/latest
  windows: 'https://github.com/pnfo/liyamu/releases/latest', // the installer (LiyamuSetup-x.y.z.exe) is under Assets
}
export const LIYAMU_SOURCE = 'https://github.com/pnfo/liyamu'
