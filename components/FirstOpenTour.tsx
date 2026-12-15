import { useCallback, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { Compass, X } from 'lucide-react';
import { TOURS, TOUR_VERSION, type TourId } from '../lib/tours';
import './first-open-tour.css';

type TourPreferences = Record<string, string>;

// If browser storage is blocked, don't repeat the welcome on every navigation.
const memoryPreferences: TourPreferences = {};
const SAMPLE_KEY = 'pt_tour_sample';

function readRecord(key: string): TourPreferences {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(key) || '{}');
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};

    const result: TourPreferences = {};
    for (const [name, value] of Object.entries(raw)) {
      if (typeof value === 'string') result[name] = value;
    }
    return result;
  } catch {
    return {};
  }
}

function readPreferences(): TourPreferences {
  const current = {
    ...memoryPreferences,
    ...readRecord(TOUR_VERSION),
  };

  // Updating the copy is not permission to turn someone's prompts back on.
  if (current.prompts === undefined) {
    const previous = readRecord('pt_walkthrough_v1');
    if (previous.prompts === 'off') current.prompts = 'off';
  }

  return current;
}

function rememberTour(id: TourId, status: string) {
  const next = { ...readPreferences(), [id]: status };
  memoryPreferences[id] = status;

  try {
    localStorage.setItem(TOUR_VERSION, JSON.stringify(next));
  } catch {
    // The in-memory preference still applies until the page is reloaded.
  }
}

function sampleRequested(search: string): boolean {
  if (new URLSearchParams(search).get('tour') === 'sample') return true;
  try {
    return sessionStorage.getItem(SAMPLE_KEY) === 'yes';
  } catch {
    return false;
  }
}

function clearSampleRequest() {
  try {
    sessionStorage.removeItem(SAMPLE_KEY);
  } catch {
    // A URL-based replay also works when session storage is unavailable.
  }
}

function tourFor(pathname: string, search: string): TourId {
  if (pathname.includes('/subject/')) return 'course';
  if (pathname.includes('/resources')) return 'library';
  if (pathname.includes('/tasks')) return 'tasks';
  if (pathname.includes('/settings')) return 'settings';
  if (pathname.includes('/revise')) {
    return new URLSearchParams(search).get('tab') === 'plan'
      ? 'plan'
      : 'review';
  }
  return 'home';
}

function anotherDialogIsVisible(own: HTMLDialogElement): boolean {
  const candidates = document.querySelectorAll<HTMLElement>(
    'dialog[open], [role="dialog"], [aria-label="Cookie consent"]'
  );

  return Array.from(candidates).some(
    (el) =>
      el !== own &&
      el.getClientRects().length > 0 &&
      getComputedStyle(el).visibility !== 'hidden'
  );
}

function ScreenHelp({ id }: { id: TourId }) {
  const location = useLocation();
  const navigate = useNavigate();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const replayRef = useRef<HTMLButtonElement>(null);
  const dismissRef = useRef<HTMLButtonElement>(null);
  const tour = TOURS[id];

  const show = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open || anotherDialogIsVisible(dialog)) return false;

    // A native modal keeps keyboard focus inside and supports Escape.
    // Don't show a fake modal on browsers without native dialog support.
    if (typeof dialog.showModal !== 'function') return false;

    dialog.returnValue = '';
    dialog.showModal();
    dismissRef.current?.focus({ preventScroll: true });

    // Opening counts as seeing it, even if the student navigates away.
    rememberTour(id, 'seen');
    clearSampleRequest();
    return true;
  }, [id]);

  useEffect(() => {
    const explicit = sampleRequested(location.search);
    const isHome = id === 'home' && /^\/app\/?$/.test(location.pathname);
    const prefs = readPreferences();

    if (!explicit && (!isHome || prefs.home || prefs.prompts === 'off')) {
      return;
    }

    // Give the app shell time to mount its consent banner. If it's present,
    // wait for dismissal rather than putting a second dialog on top.
    let observer: MutationObserver | undefined;
    const attempt = () => {
      const dialog = dialogRef.current;
      if (!dialog) return;

      if (!explicit) {
        const latest = readPreferences();
        if (latest.home || latest.prompts === 'off') {
          observer?.disconnect();
          return;
        }
      }

      if (dialog.open || !anotherDialogIsVisible(dialog)) {
        observer?.disconnect();
        if (!dialog.open) show();
        return;
      }

      if (!observer) {
        observer = new MutationObserver(attempt);
        observer.observe(document.body, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['open', 'hidden', 'class', 'style', 'aria-label', 'role'],
        });
      }
    };

    const timer = window.setTimeout(attempt, 350);
    return () => {
      window.clearTimeout(timer);
      observer?.disconnect();
    };
  }, [id, location.pathname, location.search, location.key, show]);

  useEffect(() => {
    const replay = (event: Event) => {
      const requested = (event as CustomEvent<unknown>).detail;
      if (!requested || requested === id) show();
    };

    window.addEventListener('pt-replay-tour', replay);
    return () => window.removeEventListener('pt-replay-tour', replay);
  }, [id, show]);

  const handleClose = () => {
    rememberTour(id, dialogRef.current?.returnValue === 'done' ? 'done' : 'skipped');
    clearSampleRequest();

    // Remove only the replay flag. In particular, keep ?tab=plan intact.
    const params = new URLSearchParams(location.search);
    if (params.get('tour') === 'sample') {
      params.delete('tour');
      const search = params.toString();
      navigate(
        {
          pathname: location.pathname,
          search: search ? `?${search}` : '',
          hash: location.hash,
        },
        { replace: true, state: location.state }
      );
    }

    // When opened automatically there may be no focused invoker to return to.
    if (document.activeElement === document.body) {
      replayRef.current?.focus({ preventScroll: true });
    }
  };

  return (
    <>
      <button
        ref={replayRef}
        type="button"
        className="pt-tour-replay"
        style={{ minHeight: 44, fontSize: 12 }}
        aria-label={`Replay ${tour.name} walkthrough`}
        aria-haspopup="dialog"
        onClick={show}
      >
        <Compass size={16} aria-hidden="true" />
        <span>Quick guide</span>
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <dialog
            ref={dialogRef}
            onClose={handleClose}
            aria-labelledby="pt-guide-title"
            aria-describedby="pt-guide-intro"
            className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md max-h-[85dvh] overflow-y-auto overscroll-contain rounded-3xl border border-white/15 bg-[#141418] p-0 text-white shadow-2xl backdrop:bg-black/75"
            style={{ width: 'min(28rem, calc(100vw - 2rem))' }}
          >
            <div className="p-5 sm:p-7">
              <header className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-[#CFE7B0]">
                    {tour.name} guide
                  </p>
                  <h2
                    id="pt-guide-title"
                    className="mt-2 font-display text-3xl font-bold tracking-tight"
                  >
                    {id === 'home' ? 'Start here' : `Using ${tour.name}`}
                  </h2>
                </div>

                <button
                  type="button"
                  aria-label="Close guide"
                  onClick={() => dialogRef.current?.close('skipped')}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 text-slate-300 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#CFE7B0]"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </header>

              <p id="pt-guide-intro" className="mt-2 text-sm text-slate-300">
                {tour.intro}
              </p>

              <ol className="my-5 list-none divide-y divide-white/10">
                {tour.steps.map((tip, index) => (
                  <li key={tip.title} className="flex gap-3 py-3">
                    <span
                      aria-hidden="true"
                      className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 font-mono text-xs text-[#CFE7B0]"
                    >
                      {index + 1}
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-white">
                        {tip.title}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-slate-300">
                        {tip.body}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>

              <button
                ref={dismissRef}
                type="button"
                onClick={() => dialogRef.current?.close('done')}
                className="min-h-11 w-full rounded-full bg-[#CFE7B0] px-5 text-sm font-bold text-[#17171c] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#CFE7B0]"
              >
                Got it
              </button>
            </div>
          </dialog>,
          document.body
        )}
    </>
  );
}

export default function FirstOpenTour() {
  const { pathname, search } = useLocation();
  const id = tourFor(pathname, search);

  // Navigating away closes the old screen's guide, including Review → Plan.
  return <ScreenHelp key={`${pathname}:${id}`} id={id} />;
}
