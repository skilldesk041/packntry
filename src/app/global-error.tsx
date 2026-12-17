"use client";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ reset }: GlobalErrorProps) {
  return (
    <html lang="en-IN">
      <body className="min-h-screen flex items-center justify-center bg-[#F8FAF7] px-4 py-12 text-[#0F172A]">
        <section className="w-full max-w-md rounded-xl border border-[#E2E8F0] bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold">Critical Application Error</h1>
          <p className="mt-2 text-sm text-[#64748B]">
            The application encountered an unexpected error. Please try again.
          </p>
          <button
            type="button"
            onClick={reset}
            className="mt-6 inline-flex items-center justify-center rounded-lg bg-[#14532D] px-4 py-2 text-sm font-medium text-white"
          >
            Reload Application
          </button>
        </section>
      </body>
    </html>
  );
}
