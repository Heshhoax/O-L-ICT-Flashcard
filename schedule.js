export const DAY = 86400000;
export const ratings = ['Again', 'Hard', 'Good', 'Easy'];

export function nextReview(previous, rating, now = Date.now()) {
  const oldInterval = previous?.interval ?? 0;
  const grow = (factor, starting) => Math.min(365, Math.max(starting, Math.ceil(oldInterval * factor)));
  const interval = [0, grow(1.2, 1), grow(2, 3), grow(3, 7)][rating];
  return {
    interval,
    due: now + (interval ? interval * DAY : 600000),
    reviews: (previous?.reviews ?? 0) + 1
  };
}

export function reviewQueue(cards, records, now = Date.now()) {
  const due = cards.filter(card => records[card.id]?.due <= now);
  const fresh = cards.filter(card => !records[card.id]);
  return [...due.sort((a, b) => records[a.id].due - records[b.id].due), ...fresh];
}
