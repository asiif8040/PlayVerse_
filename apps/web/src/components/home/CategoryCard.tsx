import Link from "next/link";

interface CategoryCardProps {
  title: string;
  href: string;
  thumbnailUrl: string;
  count: number;
}

export function CategoryCard({
  title,
  href,
  thumbnailUrl,
  count,
}: CategoryCardProps) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-3.5 rounded-xl border border-[#EAEAEA] bg-white p-3 transition-all duration-150 hover:border-[#D4D4D4] hover:shadow-xs"
    >
      <div className="h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-[#F8F8F7]">
        <img
          src={thumbnailUrl}
          alt={title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-[#171717] truncate">{title}</p>
        <p className="text-xs text-[#737373]">
          {count} {count === 1 ? "game" : "games"}
        </p>
      </div>
    </Link>
  );
}
