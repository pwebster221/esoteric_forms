interface ReaderHeaderProps {
  name: string;
  email: string;
}

export function ReaderHeader({ name, email }: ReaderHeaderProps) {
  return (
    <section class="form-section">
      <h2>Reader</h2>
      <div class="reader-header">
        <div><strong>Name:</strong> {name || <em>unknown</em>}</div>
        <div><strong>Email:</strong> {email || <em>unknown</em>}</div>
      </div>
    </section>
  );
}
