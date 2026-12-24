function normalizeSearch(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLocaleLowerCase('vi');
}

export function matchesSearch(query: string, ...values: (string | null | undefined)[]) {
  return normalizeSearch(values.join(' ')).includes(normalizeSearch(query.trim()));
}
