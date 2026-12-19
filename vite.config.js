import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Social crawlers need absolute URLs for og:image / og:url, so those tags are only
// emitted when VITE_SITE_URL is set (e.g. https://your-portfolio.vercel.app).
function socialMeta(siteUrl) {
  return {
    name: 'social-meta',
    transformIndexHtml() {
      // Structured data: helps search engines show the right name, role and profile links.
      const person = {
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: 'Tanmay Khandelwal',
        jobTitle: 'Full Stack Developer & AI/ML Engineer',
        sameAs: ['https://github.com/RecurringNoob'],
        ...(siteUrl ? { url: siteUrl.replace(/\/+$/, '') + '/' } : {}),
      }
      const jsonLd = {
        tag: 'script',
        attrs: { type: 'application/ld+json' },
        children: JSON.stringify(person),
        injectTo: 'head',
      }
      if (!siteUrl) return [jsonLd]
      const base = siteUrl.replace(/\/+$/, '')
      const meta = (attrs) => ({ tag: 'meta', attrs, injectTo: 'head' })
      return [
        jsonLd,
        meta({ property: 'og:url', content: `${base}/` }),
        meta({ property: 'og:image', content: `${base}/og-image.png` }),
        meta({ property: 'og:image:width', content: '1200' }),
        meta({ property: 'og:image:height', content: '630' }),
        meta({ name: 'twitter:card', content: 'summary_large_image' }),
        meta({ name: 'twitter:image', content: `${base}/og-image.png` }),
      ]
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')

  return {
    plugins: [react(), tailwindcss(), socialMeta(env.VITE_SITE_URL)],
    build: {
      rollupOptions: {
        output: {
          // Stable vendor chunks: they change rarely, so browsers keep them cached
          // across deploys. Framer Motion is only used by the Netflix-side pages, so
          // the CV home page never downloads it.
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined
            if (/node_modules\/(react|react-dom|react-router|react-router-dom|scheduler)\//.test(id)) {
              return 'react-vendor'
            }
            if (/node_modules\/(framer-motion|motion-dom|motion-utils)\//.test(id)) {
              return 'motion'
            }
            return undefined
          },
        },
      },
    },
  }
})
