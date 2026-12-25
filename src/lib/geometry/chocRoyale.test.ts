import { describe, expect, test } from 'bun:test'
import {
  chocRoyaleAllBoxes,
  chocRoyaleBounds,
  chocRoyaleCacheSuffix,
  chocRoyaleCornerBoxes,
  chocRoyalePlateBoxes,
  chocRoyaleRootBoxes,
  chocRoyaleWallOverhang,
  DEFAULT_CHOC_ROYALE_CORNER_EXTRA_HEIGHT,
  DEFAULT_CHOC_ROYALE_CORNER_THICKNESS,
  DEFAULT_CHOC_ROYALE_PCB_CLEARANCE,
} from './chocRoyale'
import { partBottom, socketSize } from './socketsParts'

describe('Choc Royale geometry', () => {
  test('uses expected defaults and asymmetric PCB pocket for North and South LED', () => {
    const north = chocRoyaleBounds({ led: 'North LED' })
    expect(north.cornerThickness).toBe(DEFAULT_CHOC_ROYALE_CORNER_THICKNESS)
    expect(north.cornerExtraHeight).toBe(DEFAULT_CHOC_ROYALE_CORNER_EXTRA_HEIGHT)
    expect(north.pcbClearance).toBe(DEFAULT_CHOC_ROYALE_PCB_CLEARANCE)
    expect(north.plateThickness).toBeCloseTo(2.2, 6)
    expect(north.cornerHeight).toBeCloseTo(2.1, 6)
    expect(north.width).toBeCloseTo(17.5, 6)
    expect(north.length).toBeCloseTo(16.5, 6)
    expect(north.innerXMin).toBeCloseTo(-9.2, 6)
    expect(north.innerXMax).toBeCloseTo(8.4, 6)
    expect(north.innerYMin).toBeCloseTo(-8.4, 6)
    expect(north.innerYMax).toBeCloseTo(8.4, 6)
    expect(north.outerXMin).toBeCloseTo(-11.2, 6)
    expect(north.outerXMax).toBeCloseTo(10.4, 6)
    expect(north.outerYMin).toBeCloseTo(-10.4, 6)
    expect(north.outerYMax).toBeCloseTo(10.4, 6)

    // A 17.4 x 16.6mm PCB centered in the North LED pocket sits at [-9.1, 8.3] x [-8.3, 8.3]
    // so flipped Gerber holes (0, -5.9) and (+5.0, -3.7) land at (0, -5.9) and (-5.0, -3.7).
    const pcbCenterXNorth = (north.innerXMin + north.innerXMax) / 2
    const pcbCenterYNorth = (north.innerYMin + north.innerYMax) / 2
    expect(pcbCenterXNorth).toBeCloseTo(-0.4, 6)
    expect(pcbCenterYNorth).toBeCloseTo(0, 6)
    expect(pcbCenterXNorth + 0.4 - 0).toBeCloseTo(0, 6)
    expect(pcbCenterXNorth + 0.4 - 5.0).toBeCloseTo(-5.0, 6)

    const south = chocRoyaleBounds({ led: 'South LED' })
    expect(south.width).toBeCloseTo(17.5, 6)
    expect(south.length).toBeCloseTo(16.5, 6)
    expect(south.innerXMin).toBeCloseTo(-8.4, 6)
    expect(south.innerXMax).toBeCloseTo(9.2, 6)
    expect(south.innerYMin).toBeCloseTo(-8.4, 6)
    expect(south.innerYMax).toBeCloseTo(8.4, 6)
    expect(south.outerXMin).toBeCloseTo(-10.4, 6)
    expect(south.outerXMax).toBeCloseTo(11.2, 6)
    const pcbCenterXSouth = (south.innerXMin + south.innerXMax) / 2
    expect(pcbCenterXSouth).toBeCloseTo(0.4, 6)
    expect(pcbCenterXSouth - 0.4 + 0).toBeCloseTo(0, 6)
    expect(pcbCenterXSouth - 0.4 + 5.0).toBeCloseTo(5.0, 6)
  })

  test('produces 4 roots + 4 corners below plate and keeps socketSize compact', () => {
    const plateBoxes = chocRoyalePlateBoxes()
    expect(plateBoxes).toHaveLength(8)

    const roots = chocRoyaleRootBoxes()
    expect(roots).toHaveLength(8)
    for (const r of roots) {
      expect(r.zMin).toBeCloseTo(-2.2, 6)
      expect(r.zMax).toBeCloseTo(-1.3, 6)
      expect(r.xMax).toBeGreaterThan(r.xMin)
      expect(r.yMax).toBeGreaterThan(r.yMin)
      const clearsHole = r.xMax <= -7.25 || r.xMin >= 7.25 || r.yMax <= -7.25 || r.yMin >= 7.25
      expect(clearsHole).toBe(true)
    }

    const corners = chocRoyaleCornerBoxes()
    expect(corners).toHaveLength(8)
    for (const c of corners) {
      expect(c.zMax).toBeCloseTo(-2.2, 6)
      expect(c.zMin).toBeCloseTo(-4.3, 6)
      expect(c.xMax).toBeGreaterThan(c.xMin)
      expect(c.yMax).toBeGreaterThan(c.yMin)
    }
    expect(chocRoyaleAllBoxes()).toHaveLength(24)

    const key = {
      type: 'choc-royale',
      variant: { led: 'North LED' },
      aspect: 1,
      cluster: 'fingers',
      cornerThickness: 1.5,
      cornerExtraHeight: 1.0,
      pcbClearance: 0.25,
    } as any
    expect(socketSize(key)).toEqual([17.5, 16.5, 2.2])
    const bottom = partBottom(key)
    expect(bottom[2][0][0]).toBeCloseTo(-(9.1 + 0.25 + 1.5), 6)
    expect(bottom[2][0][2]).toBeCloseTo(-(2.2 + 1.6 + 1.0), 6)
    expect(chocRoyaleCacheSuffix(key)).toBe('-1.5x1x0.25')
  })

  test('handles zero thickness, zero clearance, and zero/negative extra height without degenerate boxes', () => {
    const noWall = chocRoyaleCornerBoxes({ cornerThickness: 0 })
    expect(noWall).toHaveLength(0)
    expect(chocRoyaleRootBoxes({ cornerThickness: 0 })).toHaveLength(0)
    expect(chocRoyaleAllBoxes({ cornerThickness: 0 })).toHaveLength(8)

    const noHeight = chocRoyaleCornerBoxes({ cornerExtraHeight: -2 })
    expect(noHeight).toHaveLength(0)
    expect(chocRoyaleRootBoxes({ cornerExtraHeight: -2 })).toHaveLength(0)
    expect(chocRoyaleAllBoxes({ cornerExtraHeight: -2 })).toHaveLength(8)

    const tight = chocRoyaleBounds({ pcbClearance: 0, cornerExtraHeight: 0 })
    expect(tight.innerXMin).toBeCloseTo(-9.1, 6)
    expect(tight.innerXMax).toBeCloseTo(8.3, 6)
    expect(tight.cornerHeight).toBeCloseTo(1.6, 6)

    const zeroCorners = chocRoyaleCornerBoxes({ pcbClearance: 0, cornerExtraHeight: 0 })
    expect(zeroCorners).toHaveLength(8)
    for (const c of zeroCorners) {
      expect(c.zMax).toBeCloseTo(-2.2, 6)
      expect(c.zMin).toBeCloseTo(-3.8, 6)
    }
  })

  test('computes per-side outer wall overhang for North and South LED', () => {
    const north = chocRoyaleWallOverhang({ led: 'North LED' })
    expect(north.xNeg).toBeCloseTo(2.45, 6)
    expect(north.xPos).toBeCloseTo(1.65, 6)
    expect(north.yNeg).toBeCloseTo(2.15, 6)
    expect(north.yPos).toBeCloseTo(2.15, 6)

    const south = chocRoyaleWallOverhang({ led: 'South LED' })
    expect(south.xNeg).toBeCloseTo(1.65, 6)
    expect(south.xPos).toBeCloseTo(2.45, 6)
    expect(south.yNeg).toBeCloseTo(2.15, 6)
    expect(south.yPos).toBeCloseTo(2.15, 6)

    expect(chocRoyaleWallOverhang({ cornerThickness: 0 })).toEqual({ xNeg: 0, xPos: 0, yNeg: 0, yPos: 0 })
    expect(chocRoyaleWallOverhang({ cornerExtraHeight: -2 })).toEqual({ xNeg: 0, xPos: 0, yNeg: 0, yPos: 0 })
  })
})
