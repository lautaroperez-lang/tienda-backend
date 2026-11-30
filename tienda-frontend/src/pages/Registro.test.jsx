import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import Registro from './Registro';

describe('Página de Registro', () => {
  it('verifica que el checkbox de consentimiento arranque sin marcar, el botón de crear cuenta arranque deshabilitado y se habilite al marcarlo', async () => {
    const user = userEvent.setup();
    render(
      <BrowserRouter>
        <Registro />
      </BrowserRouter>
    );

    // 1. El checkbox de consentimiento arranca sin marcar
    const checkbox = screen.getByRole('checkbox');
    expect(checkbox).not.toBeChecked();

    // 2. El botón de crear cuenta arranca deshabilitado
    const botonCrearCuenta = screen.getByRole('button', { name: /crear cuenta/i });
    expect(botonCrearCuenta).toBeDisabled();

    // 3. Se habilita al marcar el checkbox
    await user.click(checkbox);
    expect(checkbox).toBeChecked();
    expect(botonCrearCuenta).toBeEnabled();
  });
});
