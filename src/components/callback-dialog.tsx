"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { requestCallbackAction, type CallbackState } from "@/actions/store";
import { darkClass, inputClass } from "@/components/styles";

export function CallbackButton({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return (
    <>
      <button
        type="button"
        className="btn inline-flex h-11 w-11 items-center justify-center rounded-full border border-line text-ink lg:hidden"
        aria-label="Заказать звонок"
        onClick={() => setOpen(true)}
      >
        <PhoneGlyph />
      </button>
      <button
        type="button"
        className={
          className ??
          "btn hidden items-center justify-center gap-2 bg-deep px-4 py-2.5 text-sm font-semibold text-white hover:bg-black lg:inline-flex"
        }
        onClick={() => setOpen(true)}
      >
        Заказать звонок
      </button>
      {mounted && open ? createPortal(<CallbackDialog onClose={() => setOpen(false)} />, document.body) : null}
    </>
  );
}

function PhoneGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden>
      <path
        d="M8.5 4.5h2.2l1.2 3-1.6 1a11 11 0 0 0 5.2 5.2l1-1.6 3 1.2v2.2a1.8 1.8 0 0 1-1.8 1.8A13.2 13.2 0 0 1 4.7 6.3a1.8 1.8 0 0 1 1.8-1.8Z"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CallbackDialog({ onClose }: { onClose: () => void }) {
  const titleId = useId();
  const [state, action, pending] = useActionState(requestCallbackAction, null as CallbackState);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [comment, setComment] = useState("");
  const [consent, setConsent] = useState(false);
  const consentRef = useRef(false);
  const submittedConsent = useRef(false);
  const consentBox = useRef<HTMLInputElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!state?.error) return;
    const keep = submittedConsent.current;
    const timer = window.setTimeout(() => {
      setConsent(keep);
      if (consentBox.current) consentBox.current.checked = keep;
    }, 0);
    return () => window.clearTimeout(timer);
  }, [state]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center lg:items-center lg:p-3">
      <button type="button" className="absolute inset-0 bg-deep/40" aria-label="Закрыть" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex max-h-[min(92dvh,100%)] w-full flex-col overflow-y-auto rounded-t-3xl bg-white px-5 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(50,55,70,0.12)] motion-safe:animate-[sheet-up_200ms_ease-out] lg:max-w-md lg:animate-none lg:rounded-3xl lg:p-5 lg:shadow-xl"
      >
        <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-line lg:hidden" aria-hidden="true" />
        <div className="flex items-start justify-between gap-3">
          <h2 id={titleId} className="text-xl font-extrabold tracking-tight text-deep">
            Заказать звонок
          </h2>
          <button
            ref={closeRef}
            type="button"
            aria-label="Закрыть"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-foam hover:text-deep"
            onClick={onClose}
          >
            ×
          </button>
        </div>
        {state?.ok ? (
          <p className="mt-4 text-sm text-ink" role="status">
            Заявка отправлена. Перезвоним в рабочее время.
          </p>
        ) : (
          <form
            action={action}
            className="relative mt-4 grid gap-3"
            onSubmit={() => {
              submittedConsent.current = consentRef.current;
            }}
          >
            <label className="pointer-events-none absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
              Сайт
              <input name="website" tabIndex={-1} autoComplete="off" />
            </label>
            <label className="text-sm font-semibold text-deep">
              Имя
              <input name="name" required autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} className={inputClass} />
            </label>
            <label className="text-sm font-semibold text-deep">
              Телефон
              <input name="phone" required type="tel" autoComplete="tel" inputMode="tel" value={phone} onChange={(event) => setPhone(event.target.value)} className={inputClass} />
            </label>
            <label className="text-sm font-semibold text-deep">
              Комментарий
              <textarea name="comment" rows={3} value={comment} onChange={(event) => setComment(event.target.value)} className={`${inputClass} resize-y`} />
            </label>
            <label className="flex items-start gap-2 text-sm text-ink">
              <input
                ref={consentBox}
                name="consent"
                type="checkbox"
                value="yes"
                required
                checked={consent}
                onChange={(event) => {
                  consentRef.current = event.target.checked;
                  setConsent(event.target.checked);
                }}
                className="mt-1 h-4 w-4 accent-navy"
              />
              <span>
                Соглашаюсь на обработку персональных данных по{" "}
                <Link href="/privacy" target="_blank" className="font-semibold text-navy hover:underline">
                  политике
                </Link>
              </span>
            </label>
            {state?.error ? (
              <p className="text-sm text-red-700" role="alert">
                {state.error}
              </p>
            ) : null}
            <button type="submit" className={darkClass} disabled={pending}>
              {pending ? "Отправляем…" : "Отправить"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
