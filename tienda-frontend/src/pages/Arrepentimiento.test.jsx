import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import Arrepentimiento from './Arrepentimiento';
import { AuthProvider } from '../context/AuthContext';

describe('Página de Arrepentimiento', () => {
  it('envía el formulario sin sesión sin header Authorization y muestra el código con role="status"', async () => {
    const user = userEvent.setup();

    // 1. Simular fetch con vi.spyOn
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        codigo: 'ARR-20261130-A1B2C3',
        mensaje: 'Solicitud de revocación recibida exitosamente',
      }),
    });

    render(
      <BrowserRouter>
        <AuthProvider>
          <Arrepentimiento />
        </AuthProvider>
      </BrowserRouter>
    );

    // 2. Completar y enviar formulario público sin sesión
    const inputPedido = screen.getByLabelText(/número de pedido/i);
    const inputEmail = screen.getByLabelText(/correo electrónico/i);
    const botonEnviar = screen.getByRole('button', { name: /solicitar arrepentimiento/i });

    await user.type(inputPedido, '104');
    await user.type(inputEmail, 'consumidor@frutimix.com');
    await user.click(botonEnviar);

    // 3. Verificar que la petición no incluya header Authorization
    expect(fetchSpy).toHaveBeenCalled();
    const [, options] = fetchSpy.mock.calls[0];
    expect(options.method).toBe('POST');
    const headers = options.headers || {};
    expect(headers['Authorization']).toBeUndefined();

    // 4. Verificar que se muestre el código en un elemento con role="status"
    const statusMsg = await screen.findByRole('status');
    expect(statusMsg).toBeInTheDocument();
    expect(statusMsg).toHaveTextContent('ARR-20261130-A1B2C3');
  });
});
