import { useEffect } from 'react';

const apiHost =
  typeof window !== 'undefined' && window.location && window.location.hostname
    ? window.location.hostname
    : 'localhost';

export default function useGateStream(onEvent, enabled = true) {
  useEffect(() => {
    if (!enabled || typeof fetch !== 'function' || !window.ReadableStream) {
      return undefined;
    }
    let stopped = false;
    let controller;
    let retry;

    const connect = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        return;
      }
      controller = new AbortController();
      try {
        const res = await fetch(`http://${apiHost}:8082/api/gate/stream`, {
          headers: { Authorization: `Bearer ${token}`, Accept: 'text/event-stream' },
          signal: controller.signal,
        });
        if (!res.ok || !res.body) {
          throw new Error(`stream ${res.status}`);
        }
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        while (!stopped) {
          const { value, done } = await reader.read();
          if (done) {
            break;
          }
          buffer += decoder.decode(value, { stream: true });
          let idx;
          while ((idx = buffer.indexOf('\n\n')) !== -1) {
            const chunk = buffer.slice(0, idx);
            buffer = buffer.slice(idx + 2);
            let type = 'message';
            let data = '';
            chunk.split('\n').forEach((line) => {
              if (line.startsWith('event:')) {
                type = line.slice(6).trim();
              } else if (line.startsWith('data:')) {
                data += line.slice(5).trim();
              }
            });
            if (type !== 'ping' && type !== 'hello') {
              let payload = data;
              try {
                payload = JSON.parse(data);
              } catch (e) {
                /* plain text event */
              }
              onEvent(type, payload);
            }
          }
        }
      } catch (e) {
        /* fall through to retry */
      }
      if (!stopped) {
        retry = setTimeout(connect, 4000);
      }
    };

    connect();
    return () => {
      stopped = true;
      clearTimeout(retry);
      if (controller) {
        controller.abort();
      }
    };
  }, [onEvent, enabled]);
}
