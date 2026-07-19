import { useEffect, useState } from 'preact/hooks';
import { ReaderHeader } from './components/ReaderHeader';
import { SpreadSelector } from './components/SpreadSelector';
import { CardGrid } from './components/CardGrid';
import { InterpretationFields } from './components/InterpretationFields';
import { Notes } from './components/Notes';
import { SubmitButton } from './components/SubmitButton';
import { Confirmation } from './components/Confirmation';
import { emptySlotsFor, emptySlotsForDef, fetchSpreadDefs, SPREADS, type SpreadDef } from './lib/spreads';
import { fetchCards, submitReading } from './lib/api';
import type { FormState, SpreadSlug, CardItem } from './lib/types';

interface AppProps {
  readerName: string;
  readerEmail: string;
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function initialState(name: string, email: string): FormState {
  return {
    reader: name, recordEmail: email, readingDate: todayISO(),
    question: '', notes: '',
    spreadType: 'single_card', cardSlots: emptySlotsFor('single_card'),
    interpretations: { main: '' },
  };
}

function isComplete(state: FormState, def: SpreadDef | undefined): boolean {
  if (!def) return false;
  if (!state.reader.trim() || !state.recordEmail.trim()) return false;
  if (!state.question.trim()) return false;
  const expected = def.slots.length;
  const filled = state.cardSlots.filter((s) => s.card).length;
  if (filled !== expected) return false;
  for (const key of def.interpretationKeys) {
    if (!(state.interpretations[key] ?? '').trim()) return false;
  }
  return true;
}

export function App({ readerName, readerEmail }: AppProps) {
  const [state, setState] = useState<FormState>(() => initialState(readerName, readerEmail));
  const [spreadDefs, setSpreadDefs] = useState<Record<string, SpreadDef>>(SPREADS);
  const [cards, setCards] = useState<CardItem[]>([]);
  const [cardsError, setCardsError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  useEffect(() => {
    fetchCards().then(setCards).catch((e) => setCardsError(String(e)));
  }, []);

  useEffect(() => {
    fetchSpreadDefs().then(setSpreadDefs).catch(() => {});
  }, []);

  const currentDef = spreadDefs[state.spreadType] ?? SPREADS[state.spreadType];

  function onSpreadChange(next: SpreadSlug) {
    setState((s) => ({
      ...s,
      spreadType: next,
      cardSlots: emptySlotsForDef(spreadDefs[next] ?? SPREADS[next]),
      interpretations: Object.fromEntries(
        (spreadDefs[next] ?? SPREADS[next]).interpretationKeys.map((k) => [k, '']),
      ),
    }));
  }

  function onCardChange(order: number, name: string | null) {
    setState((s) => ({ ...s, cardSlots: s.cardSlots.map((slot) => slot.order === order ? { ...slot, card: name } : slot) }));
  }

  function onLabelChange(order: number, label: string) {
    setState((s) => ({ ...s, cardSlots: s.cardSlots.map((slot) => slot.order === order ? { ...slot, label } : slot) }));
  }

  function onInterpretationChange(key: string, value: string) {
    setState((s) => ({ ...s, interpretations: { ...s.interpretations, [key]: value } }));
  }

  async function onSubmit() {
    setSubmitError(null);
    setSubmitting(true);
    const result = await submitReading(state);
    setSubmitting(false);
    if (result.ok) {
      setSubmittedId(result.id);
    } else {
      const detail: any = (result as any).detail;
      const unmatched = detail?.detail?.unmatched ?? detail?.unmatched;
      if (Array.isArray(unmatched) && unmatched.length > 0) {
        setSubmitError(`Unrecognized cards: ${unmatched.join(', ')}`);
      } else {
        setSubmitError(`Submission failed (status ${result.status}). ${JSON.stringify(detail)}`);
      }
    }
  }

  function reset() {
    setState(initialState(readerName, readerEmail));
    setSubmittedId(null);
    setSubmitError(null);
  }

  if (submittedId) {
    return (
      <div class="tarot-reading">
        <Confirmation readingId={submittedId} onSubmitAnother={reset} />
      </div>
    );
  }

  return (
    <div class="tarot-reading">
      <h1>Tarot reading</h1>
      <ReaderHeader name={state.reader} email={state.recordEmail} />

      <section class="form-section">
        <h2>Reading date</h2>
        <input type="date" value={state.readingDate}
               onInput={(e) => setState((s) => ({ ...s, readingDate: (e.target as HTMLInputElement).value }))} />
      </section>

      <section class="form-section">
        <h2>Question / Intention</h2>
        <textarea rows={4} required value={state.question}
                  onInput={(e) => setState((s) => ({ ...s, question: (e.target as HTMLTextAreaElement).value }))} />
      </section>

      <SpreadSelector value={state.spreadType} onChange={onSpreadChange} spreads={Object.values(spreadDefs)} />

      <section class="form-section">
        <h2>Cards</h2>
        {cardsError && <p class="error">Could not load cards: {cardsError}</p>}
        {!cardsError && cards.length === 0 && <p>Loading cards…</p>}
        {cards.length > 0 && (
          <CardGrid
            slots={state.cardSlots}
            cards={cards.map((c) => ({ name: c.name, arcana: c.arcana, suit: c.suit }))}
            onCardChange={onCardChange}
            onLabelChange={onLabelChange}
          />
        )}
      </section>

      <InterpretationFields
        interpretationKeys={currentDef?.interpretationKeys ?? ['main']}
        values={state.interpretations}
        onChange={onInterpretationChange}
      />

      <Notes value={state.notes} onChange={(v) => setState((s) => ({ ...s, notes: v }))} />

      <SubmitButton
        disabled={!isComplete(state, currentDef) || cards.length === 0}
        submitting={submitting}
        onClick={onSubmit}
        error={submitError}
      />
    </div>
  );
}
