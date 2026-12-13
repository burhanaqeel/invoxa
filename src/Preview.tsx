import { useEffect, useState, useRef } from "react";
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import worker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { pdf } from "./pdf";
import type { Invoice } from "./model";
GlobalWorkerOptions.workerSrc = worker;
export default function Preview({ invoice }: { invoice: Invoice }) {
  const ref = useRef<HTMLDivElement>(null);
  const [msg, set] = useState("Preparing preview…");
  useEffect(() => {
    let stop = false,
      task: ReturnType<typeof getDocument> | undefined;
    const timer = setTimeout(async () => {
      try {
        const bytes = await (await pdf(invoice)).arrayBuffer();
        if (stop) return;
        task = getDocument({ data: bytes });
        const doc = await task.promise;
        const pages = [];
        for (let n = 1; n <= doc.numPages; n++) {
          if (stop) return;
          const page = await doc.getPage(n);
          const canvas = document.createElement("canvas"),
            viewport = page.getViewport({ scale: 1.6 });
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          await page.render({ canvas, viewport }).promise;
          pages.push(canvas);
        }
        if (!stop) {
          ref.current?.replaceChildren(...pages);
          set("");
        }
      } catch (e) {
        if (!stop) {
          console.error(e);
          set("Preview unavailable. Check the invoice fields.");
          ref.current?.replaceChildren();
        }
      }
    }, 220);
    return () => {
      stop = true;
      clearTimeout(timer);
      void task?.destroy();
    };
  }, [invoice]);
  return (
    <>
      {msg}
      <div className="paper" ref={ref} />
    </>
  );
}
