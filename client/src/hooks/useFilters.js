import { useSearchParams } from 'react-router';

// Keeps a page's filters in its address, such as /alerts?verdict=Pending, so
// they survive a refresh and can be linked to.
export function useFilters(names) {
  const [params, setParams] = useSearchParams();

  const filters = {};
  for (const name of names) {
    filters[name] = params.get(name) ?? '';
  }

  function setFilter(name, value) {
    const next = new URLSearchParams(params);
    if (value) {
      next.set(name, value);
    } else {
      next.delete(name);
    }
    // replace: the Back button leaves the page instead of undoing each filter.
    setParams(next, { replace: true });
  }

  return {
    filters,
    setFilter,
    clearFilters: () => setParams({}, { replace: true }),
    hasFilters: Object.values(filters).some((value) => value !== ''),
  };
}
