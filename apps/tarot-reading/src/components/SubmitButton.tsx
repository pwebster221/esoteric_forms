interface SubmitButtonProps {
  disabled: boolean;
  submitting: boolean;
  onClick: () => void;
  error: string | null;
}

export function SubmitButton({ disabled, submitting, onClick, error }: SubmitButtonProps) {
  return (
    <section class="form-section">
      <button class="primary" disabled={disabled || submitting} onClick={onClick}>
        {submitting ? 'Submitting…' : 'Submit reading'}
      </button>
      {error && <p class="error" style="margin-top:0.5rem">{error}</p>}
    </section>
  );
}
