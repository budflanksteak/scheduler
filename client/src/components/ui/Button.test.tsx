import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';

describe('Example React Test', () => {
  it('renders a button element', () => {
    render(<button>Click me</button>);
    expect(screen.getByRole('button')).toHaveTextContent('Click me');
  });
});
