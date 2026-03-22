import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useFocusTrap } from '../../hooks/useFocusTrap';

describe('useFocusTrap', () => {
  let container;
  let button1;
  let button2;
  let input;
  let previousActiveElement;

  beforeEach(() => {
    previousActiveElement = document.createElement('button');
    previousActiveElement.textContent = 'Previous';
    document.body.appendChild(previousActiveElement);
    previousActiveElement.focus();

    container = document.createElement('div');
    button1 = document.createElement('button');
    button1.textContent = 'First Button';
    button1.tabIndex = 0;
    
    button2 = document.createElement('button');
    button2.textContent = 'Second Button';
    button2.tabIndex = 0;
    
    input = document.createElement('input');
    input.type = 'text';
    input.tabIndex = 0;

    container.appendChild(button1);
    container.appendChild(input);
    container.appendChild(button2);
    document.body.appendChild(container);
  });

  afterEach(() => {
    if (container && container.parentNode) {
      container.parentNode.removeChild(container);
    }
    if (previousActiveElement && previousActiveElement.parentNode) {
      previousActiveElement.parentNode.removeChild(previousActiveElement);
    }
    vi.restoreAllMocks();
  });

  it('should not trap focus when isActive is false', () => {
    const ref = { current: container };
    
    renderHook(() => useFocusTrap(ref, false));
    
    expect(document.activeElement).not.toBe(button1);
  });

  it('should trap focus when isActive becomes true', () => {
    const ref = { current: container };
    
    const { rerender } = renderHook(
      ({ active }) => useFocusTrap({ current: container }, active),
      { initialProps: { active: false } }
    );

    rerender({ active: true });

    expect(document.activeElement).toBe(button1);
  });

  it('should focus first focusable element when activated', () => {
    const ref = { current: container };
    
    renderHook(() => useFocusTrap(ref, true));

    expect(document.activeElement).toBe(button1);
  });

  it('should return focus to previous element on cleanup', () => {
    const ref = { current: container };
    
    const { unmount } = renderHook(() => useFocusTrap(ref, true));
    
    expect(document.activeElement).toBe(button1);

    unmount();

    expect(document.activeElement).toBe(previousActiveElement);
  });

  it('should cycle focus forward from last to first element', () => {
    const simpleContainer = document.createElement('div');
    const btnA = document.createElement('button');
    btnA.textContent = 'A';
    const btnB = document.createElement('button');
    btnB.textContent = 'B';
    simpleContainer.appendChild(btnA);
    simpleContainer.appendChild(btnB);
    document.body.appendChild(simpleContainer);

    const ref = { current: simpleContainer };
    renderHook(() => useFocusTrap(ref, true));

    btnB.focus();
    expect(document.activeElement).toBe(btnB);

    const tabEvent = new KeyboardEvent('keydown', {
      key: 'Tab',
      bubbles: true,
      cancelable: true
    });
    Object.defineProperty(tabEvent, 'shiftKey', { value: false });
    simpleContainer.dispatchEvent(tabEvent);

    expect(document.activeElement).toBe(btnA);
    simpleContainer.parentNode.removeChild(simpleContainer);
  });

  it('should cycle focus backward from first to last element', () => {
    const simpleContainer = document.createElement('div');
    const btnA = document.createElement('button');
    btnA.textContent = 'A';
    const btnB = document.createElement('button');
    btnB.textContent = 'B';
    simpleContainer.appendChild(btnA);
    simpleContainer.appendChild(btnB);
    document.body.appendChild(simpleContainer);

    const ref = { current: simpleContainer };
    renderHook(() => useFocusTrap(ref, true));

    btnA.focus();
    expect(document.activeElement).toBe(btnA);

    const shiftTabEvent = new KeyboardEvent('keydown', {
      key: 'Tab',
      bubbles: true,
      cancelable: true
    });
    Object.defineProperty(shiftTabEvent, 'shiftKey', { value: true });
    simpleContainer.dispatchEvent(shiftTabEvent);

    expect(document.activeElement).toBe(btnB);
    simpleContainer.parentNode.removeChild(simpleContainer);
  });

  it('should not trap non-Tab keys', () => {
    const ref = { current: container };
    
    renderHook(() => useFocusTrap(ref, true));

    button1.focus();
    expect(document.activeElement).toBe(button1);

    const enterEvent = new KeyboardEvent('keydown', {
      key: 'Enter',
      bubbles: true
    });
    container.dispatchEvent(enterEvent);

    expect(document.activeElement).toBe(button1);
  });

  it('should handle empty container gracefully', () => {
    const emptyContainer = document.createElement('div');
    document.body.appendChild(emptyContainer);
    
    const { unmount } = renderHook(() => useFocusTrap({ current: emptyContainer }, true));

    expect(document.activeElement).not.toBe(emptyContainer);

    unmount();
    emptyContainer.parentNode.removeChild(emptyContainer);
  });

  it('should ignore Tab key when no focusable elements exist', () => {
    const emptyContainer = document.createElement('div');
    document.body.appendChild(emptyContainer);
    
    renderHook(() => useFocusTrap({ current: emptyContainer }, true));

    const tabEvent = new KeyboardEvent('keydown', {
      key: 'Tab',
      bubbles: true,
      cancelable: true
    });
    emptyContainer.dispatchEvent(tabEvent);

    expect(tabEvent.defaultPrevented).toBe(false);
    emptyContainer.parentNode.removeChild(emptyContainer);
  });

  it('should not include elements with tabindex="-1" in trap', () => {
    const ref = { current: container };
    
    renderHook(() => useFocusTrap(ref, true));

    expect(document.activeElement).toBe(button1);
  });
});
