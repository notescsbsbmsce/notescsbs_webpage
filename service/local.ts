import { loadEnv, type Plugin } from "vite";

export function localMcp(): Plugin {
  return {
    name: "notes-csbs-local-mcp",
    apply: "serve",
    configureServer(server) {
      const env = loadEnv(server.config.mode, server.config.root, "VITE_SUPABASE_");
      for (const [name, value] of Object.entries(env)) process.env[name] ??= value;
      server.middlewares.use("/ask", async (req, res, next) => {
        try {
          req.url = "/ask" + req.url;
          const route = await server.ssrLoadModule("/api/ask.mjs");
          await route.default(req, res);
        } catch (error) {
          next(error);
        }
      });
      server.middlewares.use("/api/v1", async (req, res, next) => {
        try {
          req.url = "/api/v1" + req.url;
          const route = await server.ssrLoadModule("/api/v1.mjs");
          await route.default(req, res);
        } catch (error) {
          next(error);
        }
      });
      server.middlewares.use("/api/mcp", async (req, res, next) => {
        try {
          const route = await server.ssrLoadModule("/api/mcp.mjs");
          await route.default(req, res);
        } catch (error) {
          next(error);
        }
      });
    },
  };
}
