import Link from "next/link";

export default function TopNav() {
  return (
    <header className="border-b border-slate-800/80 bg-slate-950/95 backdrop-blur-xl">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <Link href="/" className="text-lg font-semibold text-white">
          Study Agent
        </Link>
        <nav className="flex items-center gap-2">
          <Link
            href="/"
            className="rounded-full px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800"
          >
            Chat
          </Link>
          <Link
            href="/dashboard"
            className="rounded-full px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800"
          >
            Dashboard
          </Link>
        </nav>
      </div>
    </header>
  );
}
