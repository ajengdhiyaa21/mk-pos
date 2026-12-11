export function formatDocumentNumber(originOutlet, date, sequence) {
  const compact = String(date).replaceAll('-', '').slice(2, 8);
  return `MUT-${originOutlet}-${compact}-${String(sequence).padStart(3, '0')}`;
}

export function createNumberAllocator(documents = []) {
  const used = new Set(documents.map((document) => document.number).filter(Boolean));
  return {
    next(originOutlet, date) {
      let sequence = 1;
      let number = formatDocumentNumber(originOutlet, date, sequence);
      while (used.has(number)) number = formatDocumentNumber(originOutlet, date, ++sequence);
      used.add(number);
      return number;
    },
    markUsed(number) { if (number) used.add(number); },
  };
}
