const apiOrigin = new URL(process.env.BUSTOS_API_ORIGIN ?? "http://127.0.0.1:3411");

if (!["http:", "https:"].includes(apiOrigin.protocol) || apiOrigin.username || apiOrigin.password) {
  throw new Error("Configuración inválida: BUSTOS_API_ORIGIN");
}

export default {
  // código nuevo edizon
  poweredByHeader: false,
  output: "standalone",
  ...(process.env.BUSTOS_QA_AXE === "1" && process.env.NODE_ENV !== "production" && { distDir: ".next-axe" }),
  experimental: { useTypeScriptCli: false, proxyClientMaxBodySize: "22mb" },
  async rewrites() {
    return [
      {
        source: "/api/admin/:path*",
        destination: `${apiOrigin.origin}/api/admin/:path*`,
      },
      {
        source: "/api/v1/preview/:path*",
        destination: `${apiOrigin.origin}/api/v1/preview/:path*`,
      },
    ];
  },
};
