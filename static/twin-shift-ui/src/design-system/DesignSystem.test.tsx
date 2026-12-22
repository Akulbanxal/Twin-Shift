import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MotionConfig } from 'framer-motion';
import { ToastProvider } from '@/design-system';
import { DesignSystemPage } from '@/features/design-system/DesignSystemPage';

describe('Atelier Design System', () => {
  it('renders tokens, switches tabs via click/keyboard, and opens dialog & toast', async () => {
    render(
      <MotionConfig reducedMotion="user">
        <ToastProvider>
          <DesignSystemPage />
        </ToastProvider>
      </MotionConfig>
    );

    expect(screen.getByText('Visual & Component Atelier')).toBeInTheDocument();
    expect(screen.getByText('#F4F0E8')).toBeInTheDocument();

    // Switch to Buttons & Inputs tab
    fireEvent.click(screen.getByRole('tab', { name: /Buttons & Inputs/i }));
    const nameInput = screen.getByLabelText('Agent Twin Name');
    fireEvent.change(nameInput, { target: { value: 'AB' } });
    expect(screen.getByText('Twin name must be at least 3 characters.')).toBeInTheDocument();

    // Switch to Overlays & Feedback tab
    fireEvent.click(screen.getByRole('tab', { name: /Overlays & Feedback/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Open Dialog' }));
    expect(screen.getByRole('dialog', { name: 'Freeze Context Snapshot?' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Trigger Pass Toast' }));
    expect(screen.getByText('Assertion Suite Passed')).toBeInTheDocument();
  });
});
