// Copies only the listed keys that are present (null counts as present, undefined does not).
// express-validator has already written its sanitized values (trim, toFloat) back into req.body.
export function pick(source, keys) {
  const result = {};
  for (const key of keys) {
    if (source?.[key] !== undefined) result[key] = source[key];
  }
  return result;
}
