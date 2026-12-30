import type { Entry } from "@/engine/entry.ts";

type Draft = Omit<Entry, "n">;

/** Made-up people and amounts. Entry 17 is Kamala, the example on the landing page. */
const PEOPLE: [name: string, rupees: number][] = [
  ["Asha", 500], ["Ravi", 1200], ["Meena", 750], ["Imran", 2000], ["Lakshmi", 300],
  ["Joseph", 1500], ["Farida", 900], ["Suresh", 650], ["Geeta", 4000], ["Arjun", 1100],
  ["Nasreen", 800], ["Prakash", 2500], ["Radha", 450], ["Vikram", 3200], ["Sunita", 600],
  ["Thomas", 1750], ["Kamala", 5000], ["Harish", 1400], ["Pooja", 950], ["Salim", 2200],
  ["Anita", 700], ["Mohan", 1300], ["Shanti", 550], ["Dinesh", 2800], ["Rekha", 1000],
  ["Yusuf", 1600], ["Bhavna", 850], ["Ganesh", 3500], ["Leela", 400], ["Naveen", 1900],
];

const LATER: [name: string, rupees: number][] = [
  ["Usha", 600], ["Karthik", 1800], ["Zoya", 1050], ["Balu", 750], ["Mary", 2400],
  ["Irfan", 900], ["Seema", 1350], ["Raju", 500], ["Divya", 2100], ["Akhil", 1250],
];

const HOUR = 3600;
const draft = ([label, rupees]: [string, number], member: number, time: number): Draft => ({
  label, member, time, type: 1, paise: rupees * 100,
});

/** Thirty entries over the ten days before `now` (Unix seconds). */
export const seedEntries = (now: number): Draft[] =>
  PEOPLE.map((person, i) => draft(person, 1001 + i, now - (PEOPLE.length - i) * 8 * HOUR));

export const fiveCustomers = (now: number, entriesSoFar: number): Draft[] =>
  Array.from({ length: 5 }, (_, i) => {
    const at = entriesSoFar + i;
    return draft(LATER[at % LATER.length], 1101 + at, now + i);
  });

/** Many made-up deposits in a row, one a minute, ending at `now`. */
export function manyCustomers(now: number, entriesSoFar: number, amount: number): Draft[] {
  const names = [...PEOPLE, ...LATER];
  return Array.from({ length: amount }, (_, i) => {
    const at = entriesSoFar + i;
    const [label] = names[(at * 7) % names.length];
    return draft([label, 50 * (1 + ((at * 7919) % 400))], 2001 + (at % 5000), now - (amount - 1 - i) * 60);
  });
}
