/** @type {import('next').NextConfig} */
const apiTarget = process.env.API_PROXY_TARGET || "http://localhost:5173";

const nextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${apiTarget}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
