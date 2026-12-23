export const modifier = (value) => value > 0 ? `+${value}` : value;
export const signed = (value) => value === undefined || value === null ? '—' : Number(value) >= 0 ? `+${value}` : value;
