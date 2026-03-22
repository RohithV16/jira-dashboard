import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useToasts } from '../../hooks/useToasts';

describe('useToasts', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('should initialize with empty toasts array', () => {
    const { result } = renderHook(() => useToasts());
    expect(result.current.toasts).toEqual([]);
  });

  it('should add a toast with default type info', () => {
    const { result } = renderHook(() => useToasts());
    
    act(() => {
      result.current.addToast('Test message');
    });

    expect(result.current.toasts).toHaveLength(1);
    expect(result.current.toasts[0]).toMatchObject({
      message: 'Test message',
      type: 'info'
    });
  });

  it('should add a toast with custom type', () => {
    const { result } = renderHook(() => useToasts());
    
    act(() => {
      result.current.addToast('Success message', 'success');
    });

    expect(result.current.toasts[0]).toMatchObject({
      message: 'Success message',
      type: 'success'
    });
  });

  it('should add multiple toasts', () => {
    const { result } = renderHook(() => useToasts());
    
    act(() => {
      result.current.addToast('First message', 'info');
      result.current.addToast('Second message', 'error');
      result.current.addToast('Third message', 'success');
    });

    expect(result.current.toasts).toHaveLength(3);
  });

  it('should auto-remove toast after 4000ms', async () => {
    vi.useRealTimers();
    const { result } = renderHook(() => useToasts());
    
    act(() => {
      result.current.addToast('Auto-remove toast');
    });

    expect(result.current.toasts).toHaveLength(1);

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 4001));
    });

    expect(result.current.toasts).toHaveLength(0);
  });

  it('should manually remove a toast', async () => {
    vi.useRealTimers();
    const { result } = renderHook(() => useToasts());
    
    act(() => {
      result.current.addToast('Test toast');
    });

    expect(result.current.toasts).toHaveLength(1);
    
    const toastId = result.current.toasts[0].id;
    
    act(() => {
      result.current.removeToast(toastId);
    });

    expect(result.current.toasts).toHaveLength(0);
  });

  it('should handle all toast types', () => {
    const types = ['info', 'success', 'warning', 'error'];
    const { result } = renderHook(() => useToasts());

    types.forEach((type, index) => {
      act(() => {
        result.current.addToast(`Message ${index}`, type);
      });
    });

    expect(result.current.toasts).toHaveLength(4);
    types.forEach((type, index) => {
      expect(result.current.toasts[index].type).toBe(type);
    });
  });
});
