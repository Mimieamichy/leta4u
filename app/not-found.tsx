import Link from "next/link";

export default function NotFoundPage() {
  return (
    <div className="min-h-dvh bg-[#F0E5DB] text-[#474329] flex flex-col items-center justify-center p-6 text-center">
      <p className="font-serif italic text-3xl text-[#474329]">leta4u</p>
      <h1 className="mt-4 font-serif text-5xl text-[#474329]">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-[#6E694C] leading-relaxed">
        The page or memory you&apos;re looking for isn&apos;t here, or you may
        not have access to it.
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/journal"
          className="inline-flex min-h-[44px] items-center rounded-full bg-[#474329] px-6 text-sm font-medium text-[#F0E5DB] hover:bg-[#383520]"
        >
          Open My Journals
        </Link>
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center rounded-full border border-[#474329]/20 bg-white px-6 text-sm font-medium text-[#474329] hover:bg-[#E6D9CC]"
        >
          Back Home
        </Link>
      </div>
    </div>
  );
}
