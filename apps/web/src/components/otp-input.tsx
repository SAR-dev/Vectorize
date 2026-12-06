"use client";

import { useTranslations } from "next-intl";
import { useRef } from "react";
import "./otp-input.css";

export function OtpInput({
  value,
  onChange,
  onComplete,
  length = 6,
  disabled = false,
  label,
  idPrefix = "otp",
}: {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  length?: number;
  disabled?: boolean;
  label: string;
  idPrefix?: string;
}) {
  const t = useTranslations("common");
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length }, (_, index) => value[index] ?? "");

  function commit(next: string, focusIndex?: number) {
    onChange(next);
    if (next.length === length && digits.join("") !== next) {
      onComplete?.(next);
    }
    if (focusIndex !== undefined) {
      refs.current[focusIndex]?.focus();
    }
  }

  function setDigit(index: number, input: string) {
    const raw = input.replace(/\D/g, "");
    if (!raw) {
      const next = digits.map((digit, position) => (position === index ? "" : digit)).join("");
      commit(next);
      return;
    }

    const nextDigits = [...digits];
    let cursor = index;
    for (const character of raw) {
      if (cursor >= length) {
        break;
      }
      nextDigits[cursor] = character;
      cursor += 1;
    }
    const next = nextDigits.join("").slice(0, length);
    commit(next, Math.min(cursor, length - 1));
  }

  function onKeyDown(index: number, event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace") {
      event.preventDefault();
      const nextDigits = [...digits];
      if (nextDigits[index]) {
        nextDigits[index] = "";
        commit(nextDigits.join(""));
        return;
      }
      if (index > 0) {
        nextDigits[index - 1] = "";
        commit(nextDigits.join(""), index - 1);
      }
      return;
    }

    if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      refs.current[index - 1]?.focus();
    } else if (event.key === "ArrowRight" && index < length - 1) {
      event.preventDefault();
      refs.current[index + 1]?.focus();
    }
  }

  function onPaste(event: React.ClipboardEvent<HTMLFieldSetElement>) {
    const raw = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    if (!raw) {
      return;
    }
    event.preventDefault();
    const next = raw.padEnd(length, " ").slice(0, length).trimEnd();
    commit(next, Math.min(raw.length, length - 1));
  }

  return (
    <fieldset aria-label={label} className="otp" onPaste={onPaste}>
      {digits.map((digit, index) => (
        <input
          aria-label={t("otpDigit", { index: index + 1, length })}
          autoComplete={index === 0 ? "one-time-code" : "off"}
          className="otp-input font-[family-name:var(--font-mono)]"
          disabled={disabled}
          id={`${idPrefix}-${index}`}
          inputMode="numeric"
          // biome-ignore lint/suspicious/noArrayIndexKey: six fixed digit positions never reorder
          key={`${idPrefix}-${index}`}
          maxLength={1}
          onChange={(event) => setDigit(index, event.target.value)}
          onFocus={(event) => event.target.select()}
          onKeyDown={(event) => onKeyDown(index, event)}
          pattern="[0-9]"
          ref={(node) => {
            refs.current[index] = node;
          }}
          type="text"
          value={digit}
        />
      ))}
    </fieldset>
  );
}
