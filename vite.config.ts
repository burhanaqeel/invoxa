import { defineConfig } from "vite";
export default defineConfig({
  optimizeDeps: {
    include: ["pdfmake/build/pdfmake", "pdfmake/build/vfs_fonts", "pdfjs-dist"],
  },
});
