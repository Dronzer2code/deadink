const rupeeFormat = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
const dateFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });
const timeFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

export const rupees = (paise: number) => `₹${rupeeFormat.format(paise / 100)}`;
export const day = (seconds: number) => dateFormat.format(seconds * 1000);
export const dayAndTime = (seconds: number) => timeFormat.format(seconds * 1000);
export const count = (value: number, one: string, many = `${one}s`) => `${value} ${value === 1 ? one : many}`;
