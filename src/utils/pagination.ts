export function parsePagination(page: number, pageSize: number) {
  const safePage = page > 0 ? page : 1;
  const safePageSize = pageSize > 0 ? Math.min(pageSize, 100) : 20;
  const skip = (safePage - 1) * safePageSize;

  return {
    page: safePage,
    pageSize: safePageSize,
    skip,
    take: safePageSize
  };
}
