// Mirrors com.fasilkom.pengumpulmbkm.util.ValidationRules on the backend.
// HTML pattern attributes are anchored, so these match the whole value.

export const NPM_PATTERN = '\\d{10,20}'
export const NPM_HINT = '10–20 digit angka.'

export const PHONE_PATTERN = '(\\+62|62|0)8\\d{7,12}'
export const PHONE_HINT = 'Contoh: 081234567890.'
