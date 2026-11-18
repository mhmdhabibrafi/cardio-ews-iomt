const path = require('path');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@cardio-ews/shared-types', '@cardio-ews/validation', '@cardio-ews/rule-engine'],
  outputFileTracingRoot: path.join(__dirname, '../../'),
};

module.exports = nextConfig;
