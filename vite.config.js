import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Served behind the main Caddy at /pm/, which strips the prefix before reaching this
// tool's own file server. The asset URLs the browser requests still need the prefix,
// hence `base`. Overridable so the app can be mounted elsewhere, same as pplot.
const base = process.env.PM_BASE || "/pm/";

export default defineConfig({
  plugins: [react()],
  base,
  server: { port: 5173, open: base },
});
