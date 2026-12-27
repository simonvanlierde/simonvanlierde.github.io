// The thin line from a pinned station down to the dock, in figure coordinates. The build draws it
// (systemRender.ts) and the script redraws it on a new pin, so both read it from here.

/** Its path and end, or null when the station already stands beside the dock. `XS` is the spine's x. */
export function connectorPath(XS: number, y: number, dockTop: number) {
  const top = dockTop + 2;
  return y > top - 10 ? null : { d: `M${XS - 16} ${y}H${XS - 60}V${top}`, x: XS - 60, top };
}
