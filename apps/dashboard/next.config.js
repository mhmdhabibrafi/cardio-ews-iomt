const path = require('path');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  devIndicators: {
    position: 'bottom-right',
  },
  transpilePackages: [
    '@cardio-ews/shared-types',
    '@cardio-ews/validation',
    '@cardio-ews/rule-engine',
    'echarts-for-react',
    'echarts',
  ],
  outputFileTracingRoot: path.join(__dirname, '../../'),
  generateEtags: false,
  headers: async () => [
    {
      source: '/:path*',
      headers: [
        {
          key: 'Cache-Control',
          value: 'no-cache, no-store, must-revalidate',
        },
        {
          key: 'Pragma',
          value: 'no-cache',
        },
        {
          key: 'Expires',
          value: '0',
        },
      ],
    },
  ],
};

module.exports = nextConfig;
