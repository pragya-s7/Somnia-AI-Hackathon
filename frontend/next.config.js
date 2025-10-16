/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  webpack: (config) => {
    config.resolve.fallback = {
      fs: false,
      net: false,
      tls: false,
    };
    return config;
  },
  env: {
    NEXT_PUBLIC_SOMNIA_RPC_URL: process.env.NEXT_PUBLIC_SOMNIA_RPC_URL,
    NEXT_PUBLIC_CHAIN_ID: process.env.NEXT_PUBLIC_CHAIN_ID,
    NEXT_PUBLIC_AGENT_FACTORY_ADDRESS: process.env.AGENT_FACTORY_ADDRESS,
    NEXT_PUBLIC_SWARM_COORDINATOR_ADDRESS: process.env.SWARM_COORDINATOR_ADDRESS,
    NEXT_PUBLIC_MEMORY_MARKET_ADDRESS: process.env.MEMORY_MARKET_ADDRESS,
  },
};

module.exports = nextConfig;
