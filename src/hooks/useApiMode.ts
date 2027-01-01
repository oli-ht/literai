import { useEffect, useState } from 'react';

export interface ApiMode {
  loading: boolean;
  demoMode: boolean;
  chat: 'local' | 'openai' | 'unknown';
  passages: 'local' | 'openai' | 'demo' | 'unknown';
  drawing: 'local' | 'unknown';
}

export function useApiMode(): ApiMode {
  const [state, setState] = useState<ApiMode>({
    loading: true,
    demoMode: true,
    chat: 'unknown',
    passages: 'unknown',
    drawing: 'unknown',
  });

  useEffect(() => {
    let cancelled = false;
    fetch('/api/health')
      .then(async (response) => {
        const type = response.headers.get('content-type') || '';
        if (!response.ok || !type.includes('application/json')) {
          throw new Error('Health endpoint unavailable');
        }
        return response.json();
      })
      .then((data) => {
        if (cancelled) return;
        const chat = data.features?.chat === 'openai' ? 'openai' : 'local';
        setState({
          loading: false,
          demoMode: chat !== 'openai',
          chat,
          passages: data.features?.passages === 'openai' ? 'openai' : 'local',
          drawing: 'local',
        });
      })
      .catch(() => {
        if (cancelled) return;
        setState({
          loading: false,
          demoMode: true,
          chat: 'local',
          passages: 'local',
          drawing: 'local',
        });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
