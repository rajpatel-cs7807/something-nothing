/** Two-digit chapter number, e.g. 2 → "02". */
export const formatChapterNumber = (n: number) => String(n).padStart(2, '0');
