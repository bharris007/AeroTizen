import { Check, Pin, Star } from "lucide-preact";
import { useLayoutEffect, useRef } from "preact/hooks";

import type { Translate } from "../../shared/i18n/createTranslations";
import { Icon } from "../../shared/icons/Icon/Icon";
import { type ChecklistModel, formatScoutDate, statusLabel } from "../progress";
import { ProgressRing } from "../ProgressRing/ProgressRing";
import { revealFocused } from "../revealFocused";

import styles from "./AdventureChecklist.module.css";

const done = (status: string) => status === "Completed" || status === "Approved";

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
    if (list.current && node instanceof HTMLElement) {
      const next = revealFocused(
        list.current.getBoundingClientRect(),
        node.getBoundingClientRect(),
        list.current.scrollTop,
        list.current.scrollLeft,
      );
      list.current.scrollTop = next.top;
      list.current.scrollLeft = next.left;
    }
  }, [selected]);
  const statusKey = model.status === "Started" ? "scouts.inProgress" : statusLabel(model.status);
  return (
    <div class={styles.wrap}>
      <section class={styles.hero}>
        <div class={styles.big}>
          <ProgressRing id={"check-" + model.adventureId} percent={model.percentCompleted} size={300} stroke={14} />
          <span class={styles.face}>
            {model.imageUrl ? <img src={model.imageUrl} alt="" /> : <span>{model.name.slice(0, 1)}</span>}
          </span>
          <span class={styles.percent}>{String(Math.round(model.percentCompleted * 100)) + "%"}</span>
        </div>
        <p class={styles.who}>
          {t(model.isRequired ? "scouts.whoseRequired" : "scouts.whoseElective", { name: model.firstName })}
        </p>
        <h2 class={styles.adventure}>{model.name}</h2>
        <div class={styles.chips}>
          <span class={styles.chip}>{t(statusKey)}</span>
          {model.pinned ? (
            <span class={styles.chip}>
              <Icon icon={Pin} />
              {t("scouts.pinnedTag")}
            </span>
          ) : null}
        </div>
        <div class={styles.legend}>
          <span>
            <span class={styles.swatchDone}>
              <Icon icon={Check} />
            </span>
            {t("scouts.done")}
          </span>
          <span>
            <span class={styles.swatchApproved}>
              <Icon icon={Star} />
            </span>
            {t("scouts.leaderApproved")}
          </span>
          <span>
            <span class={styles.swatchTodo} />
            {t("scouts.toDo")}
          </span>
        </div>
      </section>
      <section class={styles.listCard} aria-label={model.name}>
        <div class={styles.listHead}>
          <h2>{t("scouts.requirementsHeading")}</h2>
          <span class={styles.pill}>
            {t("scouts.requirementsDone", { done: model.doneCount, total: model.requirements.length })}
          </span>
        </div>
        {model.hidden ? <p class={styles.note}>{t("scouts.requirementsHidden")}</p> : null}
        {model.pending ? <p class={styles.note}>{t("scouts.requirementsPending")}</p> : null}
        <div class={styles.list} ref={list}>
          {model.requirements.map((item) => {
            const complete = done(item.status);
            const approved = item.status === "Approved";
            const focused = selected === item.key;
            const mark = approved ? styles.numberApproved : styles.numberDone;
            const label = approved ? "scouts.leaderApproved" : "scouts.completed";
            return (
              <div
                key={item.key}
                class={styles.row + (complete ? " " + styles.rowDone : "") + (focused ? " " + styles.rowFocused : "")}
                data-requirement={item.requirementNumber}
                data-focused={focused ? "true" : undefined}
                data-status={item.status}
              >
                <span class={complete ? mark : styles.number}>
                  {approved ? <Icon icon={Star} /> : null}
                  {!approved && complete ? <Icon icon={Check} /> : null}
                  {complete ? null : item.requirementNumber}
                </span>
                <p class={styles.text}>{item.requirementName}</p>
                <div class={styles.meta}>
                  <span>{complete ? t(label) : t("scouts.notStarted")}</span>
                  {item.dateCompleted ? (
                    <span class={styles.date}>{formatScoutDate(item.dateCompleted, language)}</span>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
