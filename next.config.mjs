/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [
      { source: "/products", destination: "/produits", permanent: false },
      { source: "/settings", destination: "/parametres", permanent: false },
      { source: "/clients", destination: "/ventes", permanent: false },
    ];
  },
};

export default nextConfig;
