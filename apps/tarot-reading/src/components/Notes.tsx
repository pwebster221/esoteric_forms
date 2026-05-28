interface NotesProps {
  value: string;
  onChange: (next: string) => void;
}

export function Notes({ value, onChange }: NotesProps) {
  return (
    <section class="form-section">
      <h2>Notes <span class="muted">(optional)</span></h2>
      <textarea rows={3} value={value} onInput={(e) => onChange((e.target as HTMLTextAreaElement).value)} />
    </section>
  );
}
