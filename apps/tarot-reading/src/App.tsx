import { useEffect, useState } from 'preact/hooks';
import { ReaderHeader } from './components/ReaderHeader';
import { SpreadSelector } from './components/SpreadSelector';
import { CardGrid } from './components/CardGrid';
import { InterpretationFields } from './components/InterpretationFields';
import { Notes } from './components/Notes';
import { SubmitButton } from './components/SubmitButton';
import { Confirmation } from './components/Confirmation';
import { emptySlotsFor, emptySlotsForDef, fetchSpreadDefs, slotsForReading, SPREADS, type SpreadDef } from './lib/spreads';
import { fetchCards, fetchReading, submitReading, updateReadingCards } from './lib/api';
import type { FormState, SpreadSlug, CardItem, LockedSlotViolation, ReadingDetail } from './lib/types';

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

/** Edit mode is entered with ?edit=<reading id>. Only cards and their positions
 *  are editable; everything else is shown read-only for context. */
function editIdFromLocation(): string | null {
  try {
    return new URLSearchParams(window.location.search).get('edit');
  } catch {
    return null;
  }
}

interface EditContext {
  reading: ReadingDetail;
  result: { changed: boolean; oracleInvalidated: number } | null;
}

function allSlotsFilled(state: FormState): boolean {
  return state.cardSlots.length > 0 && state.cardSlots.every((s) => !!s.card);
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
  const [editId] = useState<string | null>(() => editIdFromLocation());
  const [edit, setEdit] = useState<EditContext | null>(null);
  const [editError, setEditError] = useState<string | null>(null);

  useEffect(() => {
    fetchCards().then(setCards).catch((e) => setCardsError(String(e)));
  }, []);

  useEffect(() => {
    fetchSpreadDefs().then(setSpreadDefs).catch(() => {});
  }, []);

  // Edit mode: load the reading once the spread definitions are known, then
  // seed the form from it. Locked slots come from the webhook's lock state.
  useEffect(() => {
    if (!editId) return;
    let cancelled = false;
    (async () => {
      try {
        const [reading, defs] = await Promise.all([fetchReading(editId), fetchSpreadDefs()]);
        if (cancelled) return;
        const def = defs[reading.spread_type] ?? SPREADS[reading.spread_type];
        setState((s) => ({
          ...s,
          readingDate: reading.reading_date,
          question: reading.question ?? '',
          notes: reading.notes ?? '',
          spreadType: reading.spread_type,
          cardSlots: slotsForReading(reading, def),
        }));
        setEdit({ reading, result: null });
      } catch (e) {
        if (!cancelled) setEditError(String((e as Error)?.message ?? e));
      }
    })();
    return () => { cancelled = true; };
  }, [editId]);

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
    if (edit) {
      const result = await updateReadingCards(edit.reading.id, state.cardSlots);
      setSubmitting(false);
      if (result.ok) {
        setEdit({ ...edit, result: { changed: result.changed, oracleInvalidated: result.oracleInvalidated } });
        setSubmittedId(result.id);
        return;
      }
      const detail: any = (result as any).detail;
      const locked: LockedSlotViolation[] | undefined = detail?.detail?.locked ?? detail?.locked;
      if (result.status === 409 && Array.isArray(locked)) {
        // Re-mark the offending slots as locked so the user sees which ones.
        const orders = new Set(locked.map((v) => v.order));
        setState((s) => ({ ...s, cardSlots: s.cardSlots.map((sl) => orders.has(sl.order) ? { ...sl, locked: true } : sl) }));
        setSubmitError(`These cards already have saved interpretations and cannot change: ${locked.map((v) => `${v.name} (${v.position_name})`).join(', ')}.`);
      } else {
        const unmatched = detail?.detail?.unmatched ?? detail?.unmatched;
        if (Array.isArray(unmatched) && unmatched.length > 0) setSubmitError(`Unrecognized cards: ${unmatched.join(', ')}`);
        else setSubmitError(`Update failed (status ${result.status}). ${JSON.stringify(detail)}`);
      }
      return;
    }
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
    if (edit) {
      // Reload the reading so lock state reflects what was just saved.
      window.location.reload();
      return;
    }
    setState(initialState(readerName, readerEmail));
    setSubmittedId(null);
    setSubmitError(null);
  }

  if (submittedId) {
    return (
      <div class="tarot-reading">
        <Confirmation
          readingId={submittedId}
          onSubmitAnother={reset}
          mode={edit ? 'edit' : 'create'}
          changed={edit?.result?.changed ?? true}
          oracleInvalidated={edit?.result?.oracleInvalidated ?? 0}
        />
      </div>
    );
  }

  if (editId) {
    if (editError) {
      return (
        <div class="tarot-reading">
          <h1>Edit reading</h1>
          <p class="error">{editError}</p>
          <p><a href="/tarot-reading">Start a new reading instead</a></p>
        </div>
      );
    }
    if (!edit) {
      return (
        <div class="tarot-reading">
          <h1>Edit reading</h1>
          <p>Loading reading…</p>
        </div>
      );
    }
    const r = edit.reading;
    const lockedCount = state.cardSlots.filter((s) => s.locked).length;
    return (
      <div class="tarot-reading">
        <h1>Edit reading — cards</h1>
        <ReaderHeader name={state.reader} email={state.recordEmail} />

        <section class="edit-context">
          <dl>
            <dt>Reading</dt><dd><code>{r.id}</code></dd>
            <dt>Spread</dt><dd>{currentDef?.label ?? r.spread_type}</dd>
            <dt>Date</dt><dd>{r.reading_date}</dd>
            <dt>Question</dt><dd>{r.question || '—'}</dd>
          </dl>
          <p class="edit-context__hint">
            Only the cards and their positions can be changed here.
            {lockedCount > 0
              ? ` ${lockedCount} of ${state.cardSlots.length} slots are locked because an interpretation has been saved for them in Arcanum.`
              : ' No interpretations have been saved yet, so every slot is editable.'}
            {r.oracle_saved && !r.oracle_stale && ' Changing the cards will mark the saved Oracle insight for this reading as stale.'}
          </p>
        </section>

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

        <SubmitButton
          disabled={!allSlotsFilled(state) || cards.length === 0}
          submitting={submitting}
          onClick={onSubmit}
          error={submitError}
        />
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
