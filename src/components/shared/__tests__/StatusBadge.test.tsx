import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { StatusBadge } from '../StatusBadge';

describe('StatusBadge', () => {
  it('renders success status correctly', () => {
    render(<StatusBadge status="succeeded" />);

    const badge = screen.getByText('Succeeded');
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveClass('bg-success-100');
  });

  it('renders error status correctly', () => {
    render(<StatusBadge status="failed" />);

    const badge = screen.getByText('Failed');
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveClass('bg-error-100');
  });

  it('renders running status with animation', () => {
    const { container } = render(<StatusBadge status="running" animated />);

    const badge = screen.getByText('Running');
    expect(badge).toBeInTheDocument();

    // Find the span element that contains our badge
    const badgeSpan = container.querySelector('span');
    expect(badgeSpan).toHaveClass('inline-flex');
    expect(badgeSpan).toHaveClass('items-center');

    // Check for animation dot
    const animationDot = container.querySelector('span.h-1\\.5');
    expect(animationDot).toBeInTheDocument();
  });

  it('renders small size variant', () => {
    render(<StatusBadge status="queued" size="sm" />);

    const badge = screen.getByText('Queued');
    expect(badge).toHaveClass('text-xs', 'px-2', 'py-0.5');
  });

  it('renders large size variant', () => {
    render(<StatusBadge status="queued" size="lg" />);

    const badge = screen.getByText('Queued');
    expect(badge).toHaveClass('text-sm', 'px-3', 'py-1');
  });
});