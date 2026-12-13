import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'GameTableSync',
    short_name: 'GameTableSync',
    description: 'Tabletop, TCG & RPG Club & Tournament Engine',
    start_url: '/',
    display: 'standalone',
    background_color: '#070d1a',
    theme_color: '#1864ff',
    icons: [
      {
        src: '/apple-icon.png',
        sizes: '180x180',
        type: 'image/png',
      },
      {
        src: '/icon.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
