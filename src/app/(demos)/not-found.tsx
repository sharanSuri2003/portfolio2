export default function DemosNotFound() {
  return (
    <main className='flex min-h-dvh items-center justify-center bg-neutral-950 px-6 text-neutral-100'>
      <div className='w-full max-w-md rounded-2xl border border-neutral-800 bg-neutral-900/70 p-8 text-center'>
        <p className='text-xs font-medium tracking-[0.18em] text-neutral-400 uppercase'>
          404 · Preview Not Found
        </p>
        <h1 className='mt-3 text-xl font-semibold tracking-tight text-neutral-50'>
          This link does not exist
        </h1>
        <p className='mt-3 text-sm leading-relaxed text-neutral-400'>
          Check the preview URL you received or reach out if the link may have
          been removed.
        </p>
      </div>
    </main>
  );
}
