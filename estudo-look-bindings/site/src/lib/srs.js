// Leitner spaced repetition: 5 boxes; right = up one box, wrong = back to box 1.
export const DAY = 24 * 60 * 60 * 1000;
const WAIT_DAYS = [0, 1, 3, 7, 14]; // wait after landing in box 1..5

export const newCard = id => ({ id, box: 1, due: 0 });

export function review(card, ok, nowMs) {
  const box = ok ? Math.min(5, card.box + 1) : 1;
  return { ...card, box, due: nowMs + WAIT_DAYS[box - 1] * DAY };
}

export const dueCards = (cards, nowMs) => cards.filter(c => c.due <= nowMs);
