import { House, Pin } from "lucide-preact";
import { useLayoutEffect, useRef, useState } from "preact/hooks";

import { isHomeEligible, resolvePinnedHomeIds } from "../../../services/channels/channelRegistry";
import { useStore, useStoreSelector } from "../../../shared/hooks/useStore";
import type { MessageKey } from "../../../shared/i18n/catalogues";
import { useTranslation } from "../../../shared/i18n/useTranslation";
import { Icon } from "../../../shared/icons/Icon/Icon";
import type { HomeEnvironment } from "../../types";

import styles from "./PinActionsMenu.module.css";
import { usePinActionsMenuInput } from "./usePinActionsMenuInput";

const MENU_ITEM_STEP_PX = 64;

export const PinActionsMenu = ({ env }: { env: HomeEnvironment }) => {
  const { t } = useTranslation();
  const menu = useStoreSelector(env.state, (state) => state.pinMenu);
  const settings = useStore(env.settings);
  const panel = useRef<HTMLDivElement>(null);
  const id = menu?.id || "";
  const headerPinned = Array.isArray(settings.pinnedHeaderIds) && settings.pinnedHeaderIds.includes(id);
  const homePinned = resolvePinnedHomeIds(settings.pinnedHomeIds, settings.pinnedHomeInitialized).includes(id);
  const choices: readonly { action: "header" | "home"; icon: typeof Pin; label: MessageKey }[] = [
    {
      action: "home",
      icon: House,
      label: homePinned ? "channels.unpinHome" : "channels.pinHome",
    },
    {
      action: "header",
      icon: Pin,
      label: headerPinned ? "channels.unpinHeader" : "channels.pinHeader",
    },
  ];
  const shown = menu && isHomeEligible(id) ? choices : [];
  const selected = usePinActionsMenuInput(env, menu, panel, shown.length);
  const [position, setPosition] = useState({ left: "0px", top: "0px" });
  useLayoutEffect(() => {
    const origin = menu && (env.nodes.get("channel:" + menu.id) || env.nodes.get("app:" + menu.id));
    const element = panel.current;
    if (!origin || !element) {
      return;
    }
    const rect = origin.getBoundingClientRect();
    const width = Math.min(520, window.innerWidth - 48);
    const left = rect.right + 20 + width > window.innerWidth - 24 ? rect.left - width - 20 : rect.right + 20;
    setPosition({
      left: Math.max(24, Math.min(window.innerWidth - width - 24, left)) + "px",
      top: Math.max(24, Math.min(window.innerHeight - element.offsetHeight - 24, rect.top + 10)) + "px",
    });
  }, [env, menu, headerPinned, homePinned]);
  if (!shown.length) {
    return null;
  }
  return (
    <>
      <div class={styles.backdrop} data-pin-actions-backdrop aria-hidden="true" onClick={env.dismissPin} />
      <div
        ref={panel}
        style={position}
        class={styles.menu}
        role="menu"
        aria-label={t("channels.pinMenu")}
        tabIndex={-1}
        data-pin-menu
        aria-activedescendant={"pin-menu:" + shown[selected].action}
      >
        <div
          class={styles.focus}
          data-pin-actions-focus
          aria-hidden="true"
          style={{ transform: "translate3d(0," + selected * MENU_ITEM_STEP_PX + "px,0)" }}
        />
        {shown.map((choice, index) => (
          <div
            key={choice.action}
            class={styles.option}
            role="menuitem"
            id={"pin-menu:" + choice.action}
            aria-selected={selected === index}
            onClick={() => env.choosePin(choice.action)}
          >
            <span class={styles.icon} aria-hidden="true">
              <Icon icon={choice.icon} />
            </span>
            <span class={styles.label}>{t(choice.label)}</span>
          </div>
        ))}
      </div>
    </>
  );
};
