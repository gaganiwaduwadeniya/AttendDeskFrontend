import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

export function Modal({ children, onDismiss, className, ...attributes }) {
  const container = useRef(null);
  const dismiss = useRef(onDismiss);
  useEffect(() => { dismiss.current = onDismiss; }, [onDismiss]);

  useEffect(() => {
    const node = container.current;
    const previous = document.activeElement;
    const app = document.getElementById('root');
    const oldOverflow = document.body.style.overflow;
    app.inert = true;
    document.body.style.overflow = 'hidden';
    const controls = () => [...node.querySelectorAll(
      'input:not(:disabled), button:not(:disabled), a[href], select:not(:disabled), textarea:not(:disabled)'
    )].filter(item => item.tabIndex >= 0 && !item.hidden);
    (node.querySelector('[data-initial-focus]') || controls()[0] || node).focus();

    function handleKey(event) {
      if (event.key === 'Escape' && dismiss.current) {
        event.preventDefault();
        dismiss.current();
      }
      if (event.key !== 'Tab') return;
      const items = controls();
      const start = items[0];
      const end = items.at(-1);
      if (!items.length || !node.contains(document.activeElement) ||
          document.activeElement === node || document.activeElement === (event.shiftKey ? start : end)) {
        event.preventDefault();
        ((event.shiftKey ? end : start) || node).focus();
      }
    }
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
      app.inert = false;
      document.body.style.overflow = oldOverflow;
      if (previous?.isConnected) previous.focus();
    };
  }, []);

  return createPortal(
    <div ref={container} role="dialog" aria-modal="true" tabIndex={-1}
      className={className} {...attributes}>{children}</div>,
    document.body
  );
}
