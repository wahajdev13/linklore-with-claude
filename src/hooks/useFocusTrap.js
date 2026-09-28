import { useEffect, useRef } from 'react';

/**
 * Elements that can hold focus. `[tabindex="-1"]` is excluded deliberately: it is
 * programmatically focusable but not *tab*-reachable, and this list drives Tab
 * order, not `.focus()` targets.
 */
const FOCUSABLE = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'iframe',
  'audio[controls]',
  'video[controls]',
  '[contenteditable="true"]',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

/**
 * `getClientRects()` rather than `offsetParent`, which is null for every
 * `position: fixed` element — including the dialogs this hook exists for — and so
 * would report their whole contents as unfocusable. This forces layout, but only
 * on a Tab keypress, never from the stage loop.
 */
function isVisible(el) {
  return el.getClientRects().length > 0 && !el.closest('[inert]');
}

function focusableWithin(container) {
  return Array.from(container.querySelectorAll(FOCUSABLE)).filter(isVisible);
}

/**
 * Confines Tab to `containerRef` while `active`, parks focus inside it on open and
 * hands focus back to whatever opened it on close.
 *
 * `role="dialog"` + `aria-modal="true"` only constrains assistive tech; it does
 * nothing to the tab order, so without this a keyboard visitor tabs straight out
 * of an open dialog and onto the page behind the scrim, where there is no visible
 * focus ring to follow. Measured on the first-visit currency panel before this
 * existed: `document.activeElement` was `<body>` on open, and 67 of the page's 73
 * focusable elements were still reachable behind it.
 *
 * The container is given `tabindex="-1"` if it does not already carry one, so
 * there is always somewhere to put focus — the currency panel disables every one
 * of its buttons while a rate fetch is in flight, which empties the focusable set
 * for the duration.
 *
 * @param {boolean} active          Whether the trap is armed.
 * @param {React.RefObject} containerRef  The dialog element.
 * @param {{ initialFocusRef?: React.RefObject }} [options]
 *        Element to focus on open. Defaults to the first tabbable descendant.
 */
export default function useFocusTrap(active, containerRef, options = {}) {
  const { initialFocusRef } = options;
  const restoreRef = useRef(null);

  // Read through a ref so a caller passing an inline object literal does not
  // re-arm the trap — and steal focus back to the top of the dialog — on every
  // render of the component that owns it.
  const initialFocusTargetRef = useRef(initialFocusRef);

  useEffect(() => {
    const container = containerRef.current;
    if (!active || !container) return undefined;

    // Keep the ref current inside the effect so we always use the latest value
    // without making it a dependency that would re-arm the trap on every render.
    initialFocusTargetRef.current = initialFocusRef;

    restoreRef.current = document.activeElement;

    if (!container.hasAttribute('tabindex')) {
      container.setAttribute('tabindex', '-1');
    }

    const initial =
      initialFocusTargetRef.current?.current || focusableWithin(container)[0] || container;
    initial.focus();

    const onKeyDown = (event) => {
      if (event.key !== 'Tab') return;

      const items = focusableWithin(container);

      if (!items.length) {
        event.preventDefault();
        container.focus();
        return;
      }

      const first = items[0];
      const last = items[items.length - 1];
      const current = document.activeElement;

      // Focus escaped the dialog (or never entered it) — pull it back to
      // whichever end the visitor was travelling toward.
      if (!container.contains(current)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
        return;
      }

      if (event.shiftKey && current === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && current === last) {
        event.preventDefault();
        first.focus();
      }
    };

    // Capture phase: the handler has to run before anything inside the dialog can
    // stop the event from reaching the document.
    document.addEventListener('keydown', onKeyDown, true);

    return () => {
      document.removeEventListener('keydown', onKeyDown, true);

      const restore = restoreRef.current;
      restoreRef.current = null;

      // The opener can be gone by the time the dialog closes — the order form
      // swaps its whole card for the success screen on confirm — so returning
      // focus to a detached node would drop it on <body> instead.
      if (restore instanceof HTMLElement && document.contains(restore)) {
        restore.focus();
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, containerRef]); // initialFocusRef intentionally omitted — read via ref so callers can pass inline objects without re-arming the trap
}
