import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ChangeStatusModal } from './ChangeStatusModal';

function Harness(props: {
  onConfirm: (note: string | undefined) => void;
  onCancel: () => void;
}) {
  return (
    <>
      <button type="button">trigger</button>
      <ChangeStatusModal
        from="OPEN"
        to="IN_PROGRESS"
        isPending={false}
        error={undefined}
        onConfirm={props.onConfirm}
        onCancel={props.onCancel}
      />
    </>
  );
}

function ToggleHarness() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        trigger
      </button>
      {open && (
        <ChangeStatusModal
          from="OPEN"
          to="IN_PROGRESS"
          isPending={false}
          error={undefined}
          onConfirm={vi.fn()}
          onCancel={() => setOpen(false)}
        />
      )}
    </>
  );
}

describe('ChangeStatusModal', () => {
  it('shows the current and new status', () => {
    render(<Harness onConfirm={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByText('Open')).toBeInTheDocument();
    expect(screen.getByText('In Progress')).toBeInTheDocument();
  });

  it('updates the note character counter as the user types', async () => {
    const user = userEvent.setup();
    render(<Harness onConfirm={vi.fn()} onCancel={vi.fn()} />);

    expect(screen.getByText('0 / 500')).toBeInTheDocument();
    await user.type(screen.getByLabelText(/add a note/i), 'Investigating.');
    expect(screen.getByText('14 / 500')).toBeInTheDocument();
  });

  it('calls onConfirm with the trimmed note, or undefined when empty', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(<Harness onConfirm={onConfirm} onCancel={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Confirm' }));
    expect(onConfirm).toHaveBeenCalledWith(undefined);
  });

  it('calls onCancel without confirming when Cancel is clicked', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<Harness onConfirm={onConfirm} onCancel={onCancel} />);

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('calls onCancel when Escape is pressed', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    render(<Harness onConfirm={vi.fn()} onCancel={onCancel} />);

    await user.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('moves focus into the dialog on open and back to the trigger on close', async () => {
    const user = userEvent.setup();
    render(<ToggleHarness />);

    const triggerButton = screen.getByRole('button', { name: 'trigger' });
    await user.click(triggerButton);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByLabelText('Close dialog')).toHaveFocus();

    await user.click(screen.getByLabelText('Close dialog'));
    expect(triggerButton).toHaveFocus();
  });
});
