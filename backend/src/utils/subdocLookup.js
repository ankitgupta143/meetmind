/**
 * Resolve a subdocument index in an array by stable subdocument `_id` first,
 * falling back cleanly to non-negative integer index for legacy documents
 * created before subdocument `_id`s were enabled.
 */
export function resolveSubdocumentTarget(items = [], rawIdentifier, invalidCode) {
  if (
    rawIdentifier === undefined ||
    rawIdentifier === null ||
    String(rawIdentifier).trim() === ""
  ) {
    const error = new Error("Invalid item identifier.");
    error.code = invalidCode;
    throw error;
  }

  const identifier = String(rawIdentifier).trim();

  const byIdIndex = items.findIndex(
    (entry) =>
      entry &&
      entry._id !== undefined &&
      entry._id !== null &&
      String(entry._id) === identifier
  );

  if (byIdIndex !== -1) {
    return { index: byIdIndex, matchedById: true, notFound: false };
  }

  if (/^\d+$/.test(identifier)) {
    const index = Number.parseInt(identifier, 10);
    if (Number.isInteger(index) && index >= 0 && index < items.length) {
      return { index, matchedById: false, notFound: false };
    }
    return { index: -1, matchedById: false, notFound: true };
  }

  if (/^[0-9a-fA-F]{24}$/.test(identifier)) {
    return { index: -1, matchedById: true, notFound: true };
  }

  const error = new Error("Invalid item identifier.");
  error.code = invalidCode;
  throw error;
}
