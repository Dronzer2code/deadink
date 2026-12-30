const rupeeFormat = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
const dateFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });
const timeFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

export const rupees = (paise: number) => `₹${rupeeFormat.format(paise / 100)}`;
export const day = (seconds: number) => dateFormat.format(seconds * 1000);
export const dayAndTime = (seconds: number) => timeFormat.format(seconds * 1000);
/** Indian grouping, as for amounts: 1,00,036. */
export const number = (value: number) => rupeeFormat.format(value);
export const count = (value: number, one: string, many = `${one}s`) => `${number(value)} ${value === 1 ? one : many}`;
export const fileSize = (bytes: number) => (bytes < 1e6 ? `${rupeeFormat.format(Math.max(0.1, Math.round(bytes / 100) / 10))} KB` : `${rupeeFormat.format(Math.round(bytes / 1e5) / 10)} MB`);
