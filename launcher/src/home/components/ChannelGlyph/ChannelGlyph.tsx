import { CalendarDays, CloudSun } from "lucide-preact";

import { Icon } from "../../../shared/icons/Icon/Icon";
import { ChristmasTreeIcon } from "../ChristmasTreeIcon/ChristmasTreeIcon";
import { EagleIcon } from "../EagleIcon/EagleIcon";
import { ScoutsTentIcon } from "../ScoutsTentIcon/ScoutsTentIcon";

// One decorative mark for a channel, shared by tiles and header pins.
export const ChannelGlyph = ({ id }: { id: string }) => {
  if (id === "eagles") {
    return <EagleIcon />;
  }
  if (id === "scouts") {
    return <ScoutsTentIcon />;
  }
  if (id === "christmas") {
    return <ChristmasTreeIcon />;
  }
  if (id === "weather") {
    return <Icon icon={CloudSun} />;
  }
  if (id === "calendar") {
    return <Icon icon={CalendarDays} />;
  }
  return null;
};
