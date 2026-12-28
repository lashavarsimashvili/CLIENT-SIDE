// Keep Georgian uppercase and lowercase searches equivalent, including pasted text.
const normalize = (value) => value.normalize('NFC').toLowerCase().trim().replace(/\s+/g, ' ')

export function matchesSearch(query, ...fields) {
  const text = normalize(fields.join(' '))
  return normalize(query).split(' ').every((word) => text.includes(word))
}
