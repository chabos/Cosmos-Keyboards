export const DEFAULT_CHOC_ROYALE_CORNER_THICKNESS = 2
export const DEFAULT_CHOC_ROYALE_CORNER_EXTRA_HEIGHT = 0.5
export const DEFAULT_CHOC_ROYALE_PCB_CLEARANCE = 0.1
export const CHOC_ROYALE_PCB_THICKNESS = 1.6
export const CHOC_ROYALE_HOTSWAP_THICKNESS = 1.8
export const CHOC_ROYALE_PLATE_THICKNESS = 2.2
export const CHOC_ROYALE_LIP_THICKNESS = 1.3
export const CHOC_ROYALE_TOP_HOLE = 13.85
export const CHOC_ROYALE_BOT_HOLE = 14.5
export const CHOC_ROYALE_MIN_WIDTH = 17.5
export const CHOC_ROYALE_MIN_LENGTH = 16.5
export const CHOC_ROYALE_CORNER_ARM = 2.5
export const CHOC_ROYALE_ROOT_ANCHOR_X = 8.0
export const CHOC_ROYALE_ROOT_ANCHOR_Y = 7.75

export interface ChocRoyaleParams {
  led?: 'North LED' | 'South LED'
  cornerThickness?: number
  cornerExtraHeight?: number
  pcbClearance?: number
}

export interface AxisBox {
  xMin: number
  xMax: number
  yMin: number
  yMax: number
  zMin: number
  zMax: number
}

export function resolveChocRoyaleParams(p?: ChocRoyaleParams) {
  return {
    led: p?.led ?? 'North LED',
    cornerThickness: Math.max(0, p?.cornerThickness ?? DEFAULT_CHOC_ROYALE_CORNER_THICKNESS),
    cornerExtraHeight: p?.cornerExtraHeight ?? DEFAULT_CHOC_ROYALE_CORNER_EXTRA_HEIGHT,
    pcbClearance: Math.max(0, p?.pcbClearance ?? DEFAULT_CHOC_ROYALE_PCB_CLEARANCE),
  }
}

export function chocRoyaleBounds(p?: ChocRoyaleParams) {
  const r = resolveChocRoyaleParams(p)
  const south = r.led === 'South LED'
  // MX Choc Royale PCB is asymmetric around the switch stem center (17.4mm x 16.6mm)
  // so flipping across Y aligns its Choc hotswap holes at (0, -5.9) and (-5.0, -3.7).
  const pcbXMin = south ? -8.3 : -9.1
  const pcbXMax = south ? 9.1 : 8.3
  const pcbYMin = -8.3
  const pcbYMax = 8.3

  const innerXMin = pcbXMin - r.pcbClearance
  const innerXMax = pcbXMax + r.pcbClearance
  const innerYMin = pcbYMin - r.pcbClearance
  const innerYMax = pcbYMax + r.pcbClearance

  const outerXMin = innerXMin - r.cornerThickness
  const outerXMax = innerXMax + r.cornerThickness
  const outerYMin = innerYMin - r.cornerThickness
  const outerYMax = innerYMax + r.cornerThickness

  const halfW = CHOC_ROYALE_MIN_WIDTH / 2
  const halfL = CHOC_ROYALE_MIN_LENGTH / 2

  const width = 2 * halfW
  const length = 2 * halfL
  const cornerHeight = Math.max(0, CHOC_ROYALE_PCB_THICKNESS + r.cornerExtraHeight)
  const armX = Math.min(CHOC_ROYALE_CORNER_ARM, (innerXMax - innerXMin) / 2 - 0.5)
  const armY = Math.min(CHOC_ROYALE_CORNER_ARM, (innerYMax - innerYMin) / 2 - 0.5)

  const rootLeftXEnd = Math.max(-CHOC_ROYALE_ROOT_ANCHOR_X + 0.5, innerXMin + armX)
  const rootRightXStart = Math.min(CHOC_ROYALE_ROOT_ANCHOR_X - 0.5, innerXMax - armX)
  const rootBotYEnd = Math.max(-CHOC_ROYALE_ROOT_ANCHOR_Y + 0.5, innerYMin + armY)
  const rootTopYStart = Math.min(CHOC_ROYALE_ROOT_ANCHOR_Y - 0.5, innerYMax - armY)

  return {
    ...r,
    pcbXMin,
    pcbXMax,
    pcbYMin,
    pcbYMax,
    innerXMin,
    innerXMax,
    innerYMin,
    innerYMax,
    outerXMin,
    outerXMax,
    outerYMin,
    outerYMax,
    halfW,
    halfL,
    width,
    length,
    plateThickness: CHOC_ROYALE_PLATE_THICKNESS,
    cornerHeight,
    armX,
    armY,
    rootAnchorX: CHOC_ROYALE_ROOT_ANCHOR_X,
    rootAnchorY: CHOC_ROYALE_ROOT_ANCHOR_Y,
    rootLeftXEnd,
    rootRightXStart,
    rootBotYEnd,
    rootTopYStart,
  }
}

function frameBoxes(halfW: number, halfL: number, hole: number, zMin: number, zMax: number): AxisBox[] {
  const h = hole / 2
  return [
    { xMin: -halfW, xMax: halfW, yMin: h, yMax: halfL, zMin, zMax },
    { xMin: -halfW, xMax: halfW, yMin: -halfL, yMax: -h, zMin, zMax },
    { xMin: -halfW, xMax: -h, yMin: -h, yMax: h, zMin, zMax },
    { xMin: h, xMax: halfW, yMin: -h, yMax: h, zMin, zMax },
  ]
}

export function chocRoyalePlateBoxes(p?: ChocRoyaleParams): AxisBox[] {
  const b = chocRoyaleBounds(p)
  return [
    ...frameBoxes(b.halfW, b.halfL, CHOC_ROYALE_TOP_HOLE, -CHOC_ROYALE_LIP_THICKNESS, 0),
    ...frameBoxes(b.halfW, b.halfL, CHOC_ROYALE_BOT_HOLE, -CHOC_ROYALE_PLATE_THICKNESS, -CHOC_ROYALE_LIP_THICKNESS),
  ]
}

export function chocRoyaleRootBoxes(p?: ChocRoyaleParams): AxisBox[] {
  const b = chocRoyaleBounds(p)
  if (b.cornerThickness <= 0 || b.cornerHeight <= 0) return []
  const zMin = -CHOC_ROYALE_PLATE_THICKNESS
  const zMax = -CHOC_ROYALE_LIP_THICKNESS
  const ax = CHOC_ROYALE_ROOT_ANCHOR_X
  const ay = CHOC_ROYALE_ROOT_ANCHOR_Y
  return [
    // Bottom-left root
    { xMin: b.outerXMin, xMax: -ax, yMin: b.outerYMin, yMax: b.rootBotYEnd, zMin, zMax },
    { xMin: -ax, xMax: b.rootLeftXEnd, yMin: b.outerYMin, yMax: -ay, zMin, zMax },
    // Top-left root
    { xMin: b.outerXMin, xMax: -ax, yMin: b.rootTopYStart, yMax: b.outerYMax, zMin, zMax },
    { xMin: -ax, xMax: b.rootLeftXEnd, yMin: ay, yMax: b.outerYMax, zMin, zMax },
    // Bottom-right root
    { xMin: ax, xMax: b.outerXMax, yMin: b.outerYMin, yMax: b.rootBotYEnd, zMin, zMax },
    { xMin: b.rootRightXStart, xMax: ax, yMin: b.outerYMin, yMax: -ay, zMin, zMax },
    // Top-right root
    { xMin: ax, xMax: b.outerXMax, yMin: b.rootTopYStart, yMax: b.outerYMax, zMin, zMax },
    { xMin: b.rootRightXStart, xMax: ax, yMin: ay, yMax: b.outerYMax, zMin, zMax },
  ]
}

export function chocRoyaleCornerBoxes(p?: ChocRoyaleParams): AxisBox[] {
  const b = chocRoyaleBounds(p)
  if (b.cornerThickness <= 0 || b.cornerHeight <= 0) return []
  const zMax = -CHOC_ROYALE_PLATE_THICKNESS
  const zMin = zMax - b.cornerHeight
  return [
    // Bottom-left
    { xMin: b.outerXMin, xMax: b.innerXMin, yMin: b.outerYMin, yMax: b.innerYMin + b.armY, zMin, zMax },
    { xMin: b.innerXMin, xMax: b.innerXMin + b.armX, yMin: b.outerYMin, yMax: b.innerYMin, zMin, zMax },
    // Top-left
    { xMin: b.outerXMin, xMax: b.innerXMin, yMin: b.innerYMax - b.armY, yMax: b.outerYMax, zMin, zMax },
    { xMin: b.innerXMin, xMax: b.innerXMin + b.armX, yMin: b.innerYMax, yMax: b.outerYMax, zMin, zMax },
    // Bottom-right
    { xMin: b.innerXMax, xMax: b.outerXMax, yMin: b.outerYMin, yMax: b.innerYMin + b.armY, zMin, zMax },
    { xMin: b.innerXMax - b.armX, xMax: b.innerXMax, yMin: b.outerYMin, yMax: b.innerYMin, zMin, zMax },
    // Top-right
    { xMin: b.innerXMax, xMax: b.outerXMax, yMin: b.innerYMax - b.armY, yMax: b.outerYMax, zMin, zMax },
    { xMin: b.innerXMax - b.armX, xMax: b.innerXMax, yMin: b.innerYMax, yMax: b.outerYMax, zMin, zMax },
  ]
}

export function chocRoyaleAllBoxes(p?: ChocRoyaleParams): AxisBox[] {
  return [...chocRoyalePlateBoxes(p), ...chocRoyaleRootBoxes(p), ...chocRoyaleCornerBoxes(p)]
}

export function chocRoyaleWallOverhang(p?: ChocRoyaleParams) {
  const b = chocRoyaleBounds(p)
  if (b.cornerThickness <= 0 || b.cornerHeight <= 0) {
    return { xNeg: 0, xPos: 0, yNeg: 0, yPos: 0 }
  }
  return {
    xNeg: Math.max(0, -b.outerXMin - b.halfW),
    xPos: Math.max(0, b.outerXMax - b.halfW),
    yNeg: Math.max(0, -b.outerYMin - b.halfL),
    yPos: Math.max(0, b.outerYMax - b.halfL),
  }
}

export function chocRoyaleCacheSuffix(p?: ChocRoyaleParams): string {
  const r = resolveChocRoyaleParams(p)
  return `-${r.cornerThickness}x${r.cornerExtraHeight}x${r.pcbClearance}`
}
