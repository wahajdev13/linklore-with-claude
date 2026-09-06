import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rolldownOptions: {
      output: {
        // Split the dependencies that never change from the app code that does,
        // so editing a line of copy no longer cache-busts the whole bundle for
        // every returning visitor.
        //
        // Deliberately no `firebase` group: natural code-splitting already puts
        // `firebase/auth` behind the lazy admin routes and `firebase/firestore`
        // behind the lazy order write. Grouping them together would merge those
        // two chunks, so a customer placing an order would download the entire
        // auth SDK — reCAPTCHA included — to write one document.
        advancedChunks: {
          groups: [
            {
              name: 'react',
              test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/,
              priority: 3,
            },
            {
              name: 'router',
              test: /[\\/]node_modules[\\/]react-router/,
              priority: 2,
            },
            {
              name: 'icons',
              test: /[\\/]node_modules[\\/]lucide-react[\\/]/,
              priority: 2,
            },
          ],
        },
      },
    },
  },
})
