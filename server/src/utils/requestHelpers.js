// Copies only the fields we allow from a request body. Anything else the
// caller sends, such as _id or tuningLog, is ignored.
function pickFields(body, allowedFields) {
  const picked = {};

  for (const field of allowedFields) {
    if (body?.[field] !== undefined) {
      picked[field] = body[field];
    }
  }

  return picked;
}

// Builds a "contains this text" search that ignores upper and lower case.
// Characters with a special meaning in regular expressions, such as ( or *,
// are escaped so they are searched for as ordinary text.
function containsText(text) {
  const escaped = text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(escaped, 'i');
}

module.exports = { pickFields, containsText };
