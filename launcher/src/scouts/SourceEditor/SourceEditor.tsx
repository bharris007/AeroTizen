import { useLayoutEffect, useRef } from "preact/hooks";

import type { Translate } from "../../shared/i18n/createTranslations";
import { SOURCE_ADDRESS_KEY, SOURCE_TOKEN_KEY } from "../navigation";

import styles from "./SourceEditor.module.css";

export const SourceEditor = ({
  address,
  onAddress,
  onToken,
  selected,
  t,
  token,
}: {
  address: string;
  onAddress(value: string): void;
  onToken(value: string): void;
  selected: string;
  t: Translate;
  token: string;
}) => {
  const addressField = useRef<HTMLInputElement>(null);
  const tokenField = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    const node = selected === SOURCE_TOKEN_KEY ? tokenField.current : addressField.current;
    node?.focus();
  }, [selected]);
  return (
    <section class={styles.editor} aria-label={t("scouts.source")}>
      <h2 class={styles.title}>{t("scouts.source")}</h2>
      <label class={styles.field} data-focused={selected === SOURCE_ADDRESS_KEY ? "true" : undefined}>
        <span>{t("scouts.apiAddress")}</span>
        <input
          ref={addressField}
          id="scouts-api-address"
          value={address}
          maxLength={200}
          autoComplete="off"
          aria-label={t("scouts.apiAddress")}
          onInput={(event) => onAddress(event.currentTarget.value)}
        />
      </label>
      <label class={styles.field} data-focused={selected === SOURCE_TOKEN_KEY ? "true" : undefined}>
        <span>{t("scouts.pinsToken")}</span>
        <input
          ref={tokenField}
          id="scouts-pins-token"
          value={token}
          maxLength={200}
          autoComplete="off"
          aria-label={t("scouts.pinsToken")}
          onInput={(event) => onToken(event.currentTarget.value)}
        />
      </label>
    </section>
  );
};
