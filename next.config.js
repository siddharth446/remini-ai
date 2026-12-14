/** @type {import('next').NextConfig} */
module.exports = {
  serverExternalPackages: ['genkit', '@genkit-ai/core'],
  experimental: {cpus: 2, serverActions: {bodySizeLimit: '9mb'}},
};
