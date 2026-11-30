import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CarritoProvider, useCarrito } from './CarritoContext';

function TestCarritoConsumer() {
  const { items, agregar, total } = useCarrito();

  return (
    <div>
      <div data-testid="total">{total}</div>
      <div data-testid="items-count">{items.length}</div>
      <ul>
        {items.map((item) => (
          <li key={item.id} data-testid={`item-${item.id}`}>
            {item.nombre} - Cantidad: {item.cantidad}
          </li>
        ))}
      </ul>
      <button
        onClick={() =>
          agregar({
            id: 1,
            producto_id: 1,
            nombre: 'Jugo Detox Verde',
            precio_final: 1700,
          })
        }
      >
        Agregar Detox
      </button>
      <button
        onClick={() =>
          agregar({
            id: 2,
            producto_id: 2,
            nombre: 'Jugo de Naranja',
            precio_final: 1500,
          })
        }
      >
        Agregar Naranja
      </button>
    </div>
  );
}

describe('Contexto del Carrito (CarritoContext)', () => {
  it('agregar dos veces el mismo producto suma cantidad en una sola fila', async () => {
    const user = userEvent.setup();
    render(
      <CarritoProvider>
        <TestCarritoConsumer />
      </CarritoProvider>
    );

    const btnDetox = screen.getByRole('button', { name: /agregar detox/i });
    await user.click(btnDetox);
    await user.click(btnDetox);

    // 1 sola fila con cantidad 2
    expect(screen.getByTestId('items-count')).toHaveTextContent('1');
    expect(screen.getByTestId('item-1')).toHaveTextContent('Cantidad: 2');
    expect(screen.getByTestId('total')).toHaveTextContent('3400');
  });

  it('calcula bien el total con dos productos distintos', async () => {
    const user = userEvent.setup();
    render(
      <CarritoProvider>
        <TestCarritoConsumer />
      </CarritoProvider>
    );

    const btnDetox = screen.getByRole('button', { name: /agregar detox/i });
    const btnNaranja = screen.getByRole('button', { name: /agregar naranja/i });

    await user.click(btnDetox);
    await user.click(btnNaranja);

    // 2 filas, total = 1700 + 1500 = 3200
    expect(screen.getByTestId('items-count')).toHaveTextContent('2');
    expect(screen.getByTestId('total')).toHaveTextContent('3200');
  });

  it('persiste al desmontar y volver a montar (recarga con localStorage)', async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <CarritoProvider>
        <TestCarritoConsumer />
      </CarritoProvider>
    );

    const btnDetox = screen.getByRole('button', { name: /agregar detox/i });
    await user.click(btnDetox);

    // Verificar en localStorage
    const enStorage = JSON.parse(localStorage.getItem('carrito'));
    expect(enStorage).toHaveLength(1);
    expect(enStorage[0].nombre).toBe('Jugo Detox Verde');

    // Desmontar componente
    unmount();

    // Volver a montar simulando recarga
    render(
      <CarritoProvider>
        <TestCarritoConsumer />
      </CarritoProvider>
    );

    expect(screen.getByTestId('items-count')).toHaveTextContent('1');
    expect(screen.getByTestId('item-1')).toHaveTextContent('Cantidad: 1');
    expect(screen.getByTestId('total')).toHaveTextContent('1700');
  });
});
