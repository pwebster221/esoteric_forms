import { render } from 'preact';
import { App } from './App';
import './styles.css';

const root = document.getElementById('tarot-reading-root');
if (root) {
  const readerName = root.dataset.readerName ?? '';
  const readerEmail = root.dataset.readerEmail ?? '';
  render(<App readerName={readerName} readerEmail={readerEmail} />, root);
}
