import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useConectado } from './useConectado';

describe('useConectado', () => {
  it('arranca conectado por defecto', () => {
    const { result } = renderHook(() => useConectado());
    expect(result.current).toBe(true);
  });

  it('reacciona a eventos offline y online', () => {
    const { result } = renderHook(() => useConectado());

    act(() => {
      window.dispatchEvent(new Event('offline'));
    });
    expect(result.current).toBe(false);

    act(() => {
      window.dispatchEvent(new Event('online'));
    });
    expect(result.current).toBe(true);
  });
});
