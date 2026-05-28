interface ConfirmationProps {
  readingId: string;
  onSubmitAnother: () => void;
}

export function Confirmation({ readingId, onSubmitAnother }: ConfirmationProps) {
  return (
    <div class="confirmation">
      <h2>Reading recorded</h2>
      <p>Saved as <code>{readingId}</code>.</p>
      <div class="confirmation-actions">
        <a class="primary" href="https://readings.pathsofreverence.com">View in Arcanum</a>
        <button class="primary primary--outline" onClick={onSubmitAnother}>Submit another reading</button>
      </div>
    </div>
  );
}
