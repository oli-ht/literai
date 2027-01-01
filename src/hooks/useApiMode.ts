import { useEffect, useState } from 'react';

export interface ApiMode {
  loading: boolean;
  demoMode: boolean;
  chat: 'demo' | 'openai' | 'unknown';
  passages: 'demo' | 'openai' | 'unknown';
}

export function useApiMode(): ApiMode {
  const [state, setState] = useState<ApiMode>({
    loading: true,
    demoMode: true,
    chat: 'unknown',
    passages: 'unknown',
  });

  useEffect(() => {
    let cancelled = false;
    fetch('/api/health')
      .then((response) => response.json())
      .then((data) => {
        if (cancelled) return;
        setState({
          loading: false,
          demoMode: Boolean(data.demoMode),
          chat: data.features?.chat || 'unknown',
          passages: data.features?.passages || 'unknown',
        });
      })
      .catch(() => {
        if (cancelled) return;
        setState({
          loading: false,
          demoMode: true,
          chat: 'demo',
          passages: 'demo',
        });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
