'use client';

import { useEffect, useMemo, useState } from 'react';
import { PAGE_SIZE } from '@/lib/constants';

export function usePagination(items, { pageSize = PAGE_SIZE, resetKey } = {}) {
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [resetKey]);

  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const currentPage = Math.min(page, totalPages);

  const pageItems = useMemo(
    () =>
      items.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [items, currentPage, pageSize]
  );

  return { page: currentPage, totalPages, pageItems, setPage };
}
