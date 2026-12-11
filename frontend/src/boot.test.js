import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from '@testing-library/react';

test('React clears the boot splash out of #root on first render', () => {
  const container = document.createElement('div');
  container.id = 'root';
  container.innerHTML = '<div id="boot"><b>TicketTally</b><i></i></div>';
  document.body.appendChild(container);

  expect(container.querySelector('#boot')).not.toBeNull();

  const root = createRoot(container);
  act(() => {
    root.render(<p>app mounted</p>);
  });

  expect(container.querySelector('#boot')).toBeNull();
  expect(container.textContent).toBe('app mounted');

  act(() => {
    root.unmount();
  });
  document.body.removeChild(container);
});
