import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl py-20">
      <div className="font-mono text-xs text-accent-ink">404</div>
      <h1 className="mt-2 font-serif text-2xl font-bold">这一页不存在</h1>
      <p className="mt-3 text-sm leading-relaxed text-ink-2">
        可能是链接拼写有误，或者对应条目已经调整了编号。你可以回首页翻看目录，或直接去提问台检索。
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/" className="btn btn-primary">
          回到首页
        </Link>
        <Link href="/ask/" className="btn">
          去提问台
        </Link>
        <Link href="/crimes/" className="btn">
          查罪名
        </Link>
      </div>
    </div>
  );
}
