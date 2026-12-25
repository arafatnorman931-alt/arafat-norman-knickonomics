/** Day in New York: feeds give the clock time in UTC, which is already tomorrow on a U.S. evening. */
export const etDay = (iso: string) => (iso.length > 10 ? new Date(iso).toLocaleDateString('en-CA', { timeZone: 'America/New_York' }) : iso)
