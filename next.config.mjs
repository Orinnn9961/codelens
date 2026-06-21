/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['web-tree-sitter'],
  },
  webpack(config, { isServer }) {
    // Handle .wasm files as asset/resource
    config.experiments = {
      ...config.experiments,
      asyncWebAssembly: true,
      syncWebAssembly: true,
    };

    // Resolve tree-sitter WASM files from @repomix/tree-sitter-wasms
    config.module.rules.push({
      test: /\.wasm$/,
      type: 'asset/resource',
      generator: {
        filename: 'static/wasm/[name][ext]',
      },
    });

    return config;
  },
};

export default nextConfig;
