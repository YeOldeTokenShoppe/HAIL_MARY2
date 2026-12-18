/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  devIndicators: false,

  // Firebase App Hosting builds with `output: standalone` and then copies each
  // top-level repo entry into .next/standalone — but SKIPS any entry that
  // already exists there. Next's file tracing pulls public/manifest.json into
  // .next/standalone/public, so the directory exists and the whole of public/
  // (every .glb, the draco decoders, fonts, favicon) was silently left out of
  // the deployed container: 404 in production, fine in `next dev`.
  // Tracing public/ ourselves populates that directory for real.
  outputFileTracingIncludes: {
    '/**': ['./public/**/*'],
  },
  turbopack: {
    rules: {
      '*.vert': {
        loaders: ['raw-loader'],
        as: '*.js',
      },
      '*.frag': {
        loaders: ['raw-loader'],
        as: '*.js',
      },
      '*.glsl': {
        loaders: ['raw-loader'],
        as: '*.js',
      },
    },
  },
  webpack: (config, { isServer }) => {
    // Handle WASM files
    config.module.rules.push({
      test: /\.wasm$/,
      type: 'asset/resource',
    });
    
    // Handle shader files (.vert, .frag, .glsl)
    config.module.rules.push({
      test: /\.(vert|frag|glsl)$/,
      type: 'asset/source',
    });
    
    // Resolve fallbacks for client-side
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
      };
    }
    
    // Add alias for Three.js BufferGeometryUtils compatibility
    config.resolve.alias = {
      ...config.resolve.alias,
      'three/examples/jsm/utils/BufferGeometryUtils.js': new URL('./patches/BufferGeometryUtils.js', import.meta.url).pathname,
    };
    
    return config;
  },
  async redirects() {
    return [
      {
        source: '/.well-known/farcaster.json',
        destination: 'https://api.farcaster.xyz/miniapps/hosted-manifest/019c489b-42ae-437f-33ca-3afe37fd6073',
        permanent: false, // 307 temporary redirect
      },
      {
        // The drive is now the root page; /old_landing links keep working.
        source: '/old_landing',
        destination: '/',
        permanent: true, // 308 permanent redirect
      },
      {
        // The game moved /oil -> /hailmary (substance is no longer "oil").
        // Query strings (?ref=, ?mode=report, ?preview=1) are preserved, so old
        // shared polaroids, referral links, and bookmarks keep working.
        source: '/oil',
        destination: '/hailmary',
        permanent: true, // 308 permanent redirect
      },
      {
        // The fountain replaced the old /home page; old links and bookmarks land
        // there. Temporary (307) so browsers don't cache it if /home ever returns.
        source: '/home',
        destination: '/fountain',
        permanent: false,
      },
      {
        // The card game moved /playtest3 -> /tcg (2026-12-18). Query strings (?room=, ?ranked=1, ?bot=1)
        // are kept, so friend-game links already sent still open. Only the page: the table's files
        // (/playtest3/table.html, its sounds, the vending machine) stay where they are.
        source: '/playtest3',
        destination: '/tcg',
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/.well-known/:path*',
        headers: [
          {
            key: 'Access-Control-Allow-Origin',
            value: '*',
          },
          {
            key: 'Access-Control-Allow-Methods',
            value: 'GET',
          },
          {
            key: 'Access-Control-Allow-Headers',
            value: 'Content-Type',
          },
        ],
      },
      {
        source: '/:path*.wasm',
        headers: [
          {
            key: 'Content-Type',
            value: 'application/wasm',
          },
        ],
      },
      {
        // Cache GLB models for 1 year (they're versioned by filename)
        source: '/models/:path*.glb',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        // Cache draco decoder files
        source: '/draco/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        // Cache fonts
        source: '/fonts/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
