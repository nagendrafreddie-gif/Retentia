"use client";

/** Opens the browser's print dialog ("Save as PDF"); print CSS hides the app chrome. */
export function PrintButton({ fileName, children = "Export to PDF" }: { fileName: string; children?: React.ReactNode }) {
  return (
    <button
      type="button"
      className="btn-primary"
      onClick={() => {
        const prev = document.title;
        document.title = fileName; // becomes the suggested PDF file name
        const restore = () => { document.title = prev; window.removeEventListener("afterprint", restore); };
        window.addEventListener("afterprint", restore);
        window.print();
      }}
    >
      <svg viewBox="0 0 16 16" className="h-4 w-4" fill="currentColor" aria-hidden="true"><path d="M4 1.5A1.5 1.5 0 0 1 5.5 0h5A1.5 1.5 0 0 1 12 1.5V4h1.5A2.5 2.5 0 0 1 16 6.5v4a1.5 1.5 0 0 1-1.5 1.5H12v2.5a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 4 14.5V12H1.5A1.5 1.5 0 0 1 0 10.5v-4A2.5 2.5 0 0 1 2.5 4H4zM5.5 1a.5.5 0 0 0-.5.5V4h6V1.5a.5.5 0 0 0-.5-.5zM5 9.5v5a.5.5 0 0 0 .5.5h5a.5.5 0 0 0 .5-.5v-5z" /></svg>
      {children}
    </button>
  );
}
