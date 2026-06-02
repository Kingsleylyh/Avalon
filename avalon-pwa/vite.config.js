import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Avalon Online',
        short_name: 'Avalon',
        theme_color: '#111827',
        background_color: '#111827',
        display: 'standalone', // Makes it look like a native app
        icons: [
          // You'll need to generate a 192x192 and 512x512 logo later
          {
            src: '/icon-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: '/icon-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      }
    })
  ],
})