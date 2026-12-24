export const formText = (data: FormData, name: string) => String(data.get(name) ?? '').trim();
export const formNumber = (data: FormData, name: string) => { const number = Number(formText(data, name)); if (!Number.isSafeInteger(number) || number < 0) throw new Error('Số lượng/thứ tự phải là số nguyên không âm.'); return number; };
export const selectOptions = (values: string[]) => values.map(value => ({ value, label: value }));
export const localDate = (value: string | null) => value ? new Date(new Date(value).getTime() - new Date(value).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '';
export const utcDate = (data: FormData, name: string) => formText(data, name) ? new Date(formText(data, name)).toISOString() : null;

