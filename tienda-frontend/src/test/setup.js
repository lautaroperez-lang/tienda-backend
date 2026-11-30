import React from 'react';
import { afterEach, vi, expect } from 'vitest';
import { cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

globalThis.React = React;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});
