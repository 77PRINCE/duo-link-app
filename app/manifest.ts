import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Duo Link — Smart App Store Link Router',
    short_name: 'Duo Link',
    description:
      'One shareable URL that routes iOS, Android, and desktop visitors to the right app store destination with QR fallback and redirect analytics.',
    start_url: '/',
    display: 'standalone',
    background_color: '#090B11',
    theme_color: '#090B11',
    icons: [
      {
        src: '/favicon.png?v=3',
        sizes: '1024x1024',
        type: 'image/png',
      },
      {
        src: '/assets/aistudio/image_dd2bc4db_7d9539f3.png?v=3',
        sizes: '1024x1024',
        type: 'image/png',
      },
    ],
  };
}
