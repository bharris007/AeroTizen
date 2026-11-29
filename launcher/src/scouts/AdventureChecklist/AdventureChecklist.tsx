import { useLayoutEffect, useRef } from "preact/hooks";

import type { Translate } from "../../shared/i18n/createTranslations";
import { type ChecklistModel, formatScoutDate, statusLabel } from "../progress";

import styles from "./AdventureChecklist.module.css";

export const AdventureChecklist = ({
  language,
  model,
  selected,
  t,
}: {
  language: string;
  model: ChecklistModel;
  selected: string;
  t: Translate;
}) => {
  const list = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = list.current?.querySelector('[data-focused="true"]');
    if (node && "scrollIntoView" in node) {
      node.scrollIntoView({ block: "nearest" });
    }
  }, [selected]);
  return (
    <section class={styles.checklist} aria-label={model.name}>
      <div class={styles.summary}>
        <div class={styles.art} aria-hidden="true">
          {model.imageUrl ? <img src={model.imageUrl} alt="" /> : <span>{model.name.slice(0, 1)}</span>}
        </div>
        <div class={styles.summaryText}>
          <h2 class={styles.name}>{model.name}</h2>
          <p class={styles.status}>
            <span>{String(Math.round(model.percentCompleted * 100)) + "%"}</span>
            <span class={styles.dot} aria-hidden="true" />
            <span>{t(statusLabel(model.status))}</span>
          </p>
          <p class={styles.viewOnly}>{t("scouts.viewOnly")}</p>
        </div>
        <div class={styles.track} aria-hidden="true">
          <div class={styles.fill} style={{ width: String(Math.round(model.percentCompleted * 100)) + "%" }} />
        </div>
      </div>
      {model.hidden ? <p class={styles.note}>{t("scouts.requirementsHidden")}</p> : null}
      {model.pending ? <p class={styles.note}>{t("scouts.requirementsPending")}</p> : null}
      <div class={styles.list} ref={list}>
        {model.requirements.map((item) => (
          <div
            class={styles.requirement}
            key={item.key}
            data-requirement={item.requirementNumber}
            data-focused={selected === item.key ? "true" : undefined}
            data-status={item.status}
          >
            <span class={styles.number}>{item.requirementNumber}</span>
            <p class={styles.text}>{item.requirementName}</p>
            <div class={styles.meta}>
              <span>{t(statusLabel(item.status))}</span>
              {item.dateCompleted ? <span>{formatScoutDate(item.dateCompleted, language)}</span> : null}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
