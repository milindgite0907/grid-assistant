import * as React from 'react';

/** The current step id from the URL hash (#/row-summary), so every step has a shareable link. */
export function useHashStep(fallback: string): [string, (id: string) => void] {
  const read = () => window.location.hash.replace(/^#\/?/, '') || fallback;
  const [id, setId] = React.useState(read);
  React.useEffect(() => {
    const onChange = () => setId(read());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return [
    id,
    (next: string) => {
      window.location.hash = `/${next}`;
    },
  ];
}
