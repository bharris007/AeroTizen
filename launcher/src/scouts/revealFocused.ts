// Room for a 4px focus ring plus the rounded corner, inside a scrolling box.
export const FOCUS_RING_CLEARANCE_PX = 12;

interface Box {
  readonly bottom: number;
  readonly left: number;
  readonly right: number;
  readonly top: number;
}

export const revealFocused = (frame: Box, item: Box, scrollTop: number, scrollLeft: number) => {
  const clearance = FOCUS_RING_CLEARANCE_PX;
  let top = scrollTop;
  let left = scrollLeft;
  if (item.top < frame.top + clearance) {
    top -= frame.top + clearance - item.top;
  } else if (item.bottom > frame.bottom - clearance) {
    top += item.bottom - (frame.bottom - clearance);
  }
  if (item.left < frame.left + clearance) {
    left -= frame.left + clearance - item.left;
  } else if (item.right > frame.right - clearance) {
    left += item.right - (frame.right - clearance);
  }
  return { left, top };
};
