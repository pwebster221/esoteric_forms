interface ConfirmationProps {
  readingId: string;
  onSubmitAnother: () => void;
  mode?: 'create' | 'edit';
  changed?: boolean;
  oracleInvalidated?: number;
}

export function Confirmation({ readingId, onSubmitAnother, mode = 'create', changed = true, oracleInvalidated = 0 }: ConfirmationProps) {
  if (mode === 'edit') {
    return (
      <div class="confirmation">
        <h2>{changed ? 'Reading updated' : 'No changes to save'}</h2>
        <p>
          {changed ? 'Cards updated for ' : 'The cards already matched for '}<code>{readingId}</code>.
        </p>
        {changed && oracleInvalidated > 0 && (
          <p class="confirmation__note">
            The saved whole-spread Oracle insight for this reading was written for the previous card structure and is now marked stale in Arcanum.
          </p>
        )}
        <div class="confirmation-actions">
          <a class="primary" href="https://readings.pathsofreverence.com">View in Arcanum</a>
          <button class="primary primary--outline" onClick={onSubmitAnother}>Edit again</button>
        </div>
      </div>
    );
  }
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
