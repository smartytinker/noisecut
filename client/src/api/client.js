// Every request to the server goes through this file.

// An error with the details the server sends:
// `status` is the HTTP status, `fields` is { fieldName: 'what is wrong' }.
export class ApiError extends Error {
  constructor(message, status = 0, fields = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields;
  }
}

const UNREACHABLE =
  'Could not reach the NoiseCut server. Check that it is running, then try again.';

async function request(method, path, { body, signal } = {}) {
  let response;

  try {
    response = await fetch(`/api${path}`, {
      method,
      signal,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError(UNREACHABLE);
  }

  // 204 means "done, nothing to send back", for example after a delete.
  if (response.status === 204) return null;

  // Our server always answers with JSON. If this is something else, the
  // request never got there, which is what happens when it is not running.
  const data = await response.json().catch(() => null);
  if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
  if (data === null) throw new ApiError(UNREACHABLE, response.status);

  if (!response.ok) {
    throw new ApiError(
      data.error?.message ?? 'Something went wrong',
      response.status,
      data.error?.fields
    );
  }

  return data;
}

export const api = {
  get: (path, signal) => request('GET', path, { signal }),
  post: (path, body) => request('POST', path, { body }),
  put: (path, body) => request('PUT', path, { body }),
  delete: (path) => request('DELETE', path),
};

// Adds filters to a path and leaves out the empty ones:
// withQuery('/rules', { severity: 'High', search: '' }) is '/rules?severity=High'
export function withQuery(path, filters) {
  const used = Object.entries(filters).filter(([, value]) => value !== '');
  const query = new URLSearchParams(used).toString();
  return query ? `${path}?${query}` : path;
}
