'use client';

import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';

function pageNumbers(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

  const pages = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);

  if (left > 2) pages.push('...');
  for (let i = left; i <= right; i += 1) pages.push(i);
  if (right < total - 1) pages.push('...');
  pages.push(total);
  return pages;
}

export default function DataPagination({
  page,
  totalPages,
  onPageChange,
  totalItems,
  pageSize,
}) {
  if (totalPages <= 1) return null;

  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize + 1;
  const end = Math.min(safePage * pageSize, totalItems);
  const pages = pageNumbers(safePage, totalPages);

  const go = (target) => (event) => {
    event.preventDefault();
    if (target >= 1 && target <= totalPages) onPageChange(target);
  };

  return (
    <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs text-slate-500">
        Menampilkan <span className="font-semibold text-slate-700">{start}-{end}</span> dari{' '}
        <span className="font-semibold text-slate-700">{totalItems}</span> data
      </p>

      <Pagination className="mx-0 w-auto justify-end">
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious
              href="#"
              text="Sebelumnya"
              size="sm"
              onClick={go(safePage - 1)}
              aria-disabled={safePage <= 1}
              className={`h-8 rounded-lg px-2.5 text-xs ${
                safePage <= 1 ? 'pointer-events-none opacity-50' : ''
              }`}
            />
          </PaginationItem>

          {pages.map((item, idx) =>
            item === '...' ? (
              <PaginationItem key={`ellipsis-${idx}`}>
                <PaginationEllipsis className="size-8" />
              </PaginationItem>
            ) : (
              <PaginationItem key={item}>
                <PaginationLink
                  href="#"
                  size="sm"
                  isActive={item === safePage}
                  onClick={go(item)}
                  className={`h-8 min-w-8 rounded-lg px-2 text-xs ${
                    item === safePage
                      ? 'border-teal-600 bg-teal-600 text-white hover:bg-teal-700 hover:text-white'
                      : 'text-slate-600'
                  }`}
                >
                  {item}
                </PaginationLink>
              </PaginationItem>
            )
          )}

          <PaginationItem>
            <PaginationNext
              href="#"
              text="Berikutnya"
              size="sm"
              onClick={go(safePage + 1)}
              aria-disabled={safePage >= totalPages}
              className={`h-8 rounded-lg px-2.5 text-xs ${
                safePage >= totalPages ? 'pointer-events-none opacity-50' : ''
              }`}
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  );
}
