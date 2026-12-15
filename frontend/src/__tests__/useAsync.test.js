import { render, screen } from '@testing-library/react';
import React from 'react';
import useAsync from '../hooks/useAsync';

function Probe({ id }) {
  const { data, loading, error } = useAsync(
    () => new Promise((resolve) => setTimeout(() => resolve({ value: `data-${id}` }), id === 'a' ? 30 : 5)),
    [id],
  );
  if (loading || error) return <span>loading</span>;
  return <span>{data.value}</span>;
}

test('changing deps shows loading immediately instead of rendering stale null data', async () => {
  const { rerender } = render(<Probe id="a" />);
  expect(screen.getByText('loading')).toBeInTheDocument();
  expect(await screen.findByText('data-a')).toBeInTheDocument();
  rerender(<Probe id="b" />);
  expect(screen.getByText('loading')).toBeInTheDocument();
  expect(await screen.findByText('data-b')).toBeInTheDocument();
  await new Promise((r) => setTimeout(r, 40));   // let the slower previous request settle
  expect(screen.queryByText('data-a')).toBeNull();
  expect(screen.getByText('data-b')).toBeInTheDocument();
});
