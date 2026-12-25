import { CHOC_ROYALE_BOT_HOLE, CHOC_ROYALE_LIP_THICKNESS, CHOC_ROYALE_PLATE_THICKNESS, CHOC_ROYALE_TOP_HOLE, chocRoyaleBounds, type ChocRoyaleParams } from '$lib/geometry/chocRoyale'
import { drawRectangle, Sketcher, type Solid } from 'replicad'

type Point2D = [number, number]

function extrudePolygon(points: Point2D[], zStart: number, extrudeDz: number): Solid {
  const sketcher = new Sketcher('XY', zStart).movePointerTo(points[0])
  for (const pt of points.slice(1)) sketcher.lineTo(pt)
  return sketcher.close().extrude(extrudeDz) as Solid
}

export function chocRoyaleSocket(params?: ChocRoyaleParams): Solid {
  const b = chocRoyaleBounds(params)
  const topLip = drawRectangle(b.width, b.length)
    .cut(drawRectangle(CHOC_ROYALE_TOP_HOLE, CHOC_ROYALE_TOP_HOLE))
    .sketchOnPlane('XY')
    .extrude(-CHOC_ROYALE_LIP_THICKNESS) as Solid
  const botUndercut = drawRectangle(b.width, b.length)
    .cut(drawRectangle(CHOC_ROYALE_BOT_HOLE, CHOC_ROYALE_BOT_HOLE))
    .sketchOnPlane('XY', -CHOC_ROYALE_LIP_THICKNESS)
    .extrude(-(CHOC_ROYALE_PLATE_THICKNESS - CHOC_ROYALE_LIP_THICKNESS)) as Solid

  let solid = topLip.fuse(botUndercut)

  if (b.cornerThickness > 0 && b.cornerHeight > 0) {
    const roots: Point2D[][] = [
      // Bottom-left root
      [
        [b.outerXMin, b.outerYMin],
        [b.rootLeftXEnd, b.outerYMin],
        [b.rootLeftXEnd, -b.rootAnchorY],
        [-b.rootAnchorX, -b.rootAnchorY],
        [-b.rootAnchorX, b.rootBotYEnd],
        [b.outerXMin, b.rootBotYEnd],
      ],
      // Top-left root
      [
        [b.outerXMin, b.outerYMax],
        [b.outerXMin, b.rootTopYStart],
        [-b.rootAnchorX, b.rootTopYStart],
        [-b.rootAnchorX, b.rootAnchorY],
        [b.rootLeftXEnd, b.rootAnchorY],
        [b.rootLeftXEnd, b.outerYMax],
      ],
      // Bottom-right root
      [
        [b.outerXMax, b.outerYMin],
        [b.outerXMax, b.rootBotYEnd],
        [b.rootAnchorX, b.rootBotYEnd],
        [b.rootAnchorX, -b.rootAnchorY],
        [b.rootRightXStart, -b.rootAnchorY],
        [b.rootRightXStart, b.outerYMin],
      ],
      // Top-right root
      [
        [b.outerXMax, b.outerYMax],
        [b.rootRightXStart, b.outerYMax],
        [b.rootRightXStart, b.rootAnchorY],
        [b.rootAnchorX, b.rootAnchorY],
        [b.rootAnchorX, b.rootTopYStart],
        [b.outerXMax, b.rootTopYStart],
      ],
    ]
    const rootDz = -(CHOC_ROYALE_PLATE_THICKNESS - CHOC_ROYALE_LIP_THICKNESS)
    for (const pts of roots) {
      solid = solid.fuse(extrudePolygon(pts, -CHOC_ROYALE_LIP_THICKNESS, rootDz))
    }

    const corners: Point2D[][] = [
      // Bottom-left
      [
        [b.outerXMin, b.outerYMin],
        [b.innerXMin + b.armX, b.outerYMin],
        [b.innerXMin + b.armX, b.innerYMin],
        [b.innerXMin, b.innerYMin],
        [b.innerXMin, b.innerYMin + b.armY],
        [b.outerXMin, b.innerYMin + b.armY],
      ],
      // Top-left
      [
        [b.outerXMin, b.outerYMax],
        [b.outerXMin, b.innerYMax - b.armY],
        [b.innerXMin, b.innerYMax - b.armY],
        [b.innerXMin, b.innerYMax],
        [b.innerXMin + b.armX, b.innerYMax],
        [b.innerXMin + b.armX, b.outerYMax],
      ],
      // Bottom-right
      [
        [b.outerXMax, b.outerYMin],
        [b.outerXMax, b.innerYMin + b.armY],
        [b.innerXMax, b.innerYMin + b.armY],
        [b.innerXMax, b.innerYMin],
        [b.innerXMax - b.armX, b.innerYMin],
        [b.innerXMax - b.armX, b.outerYMin],
      ],
      // Top-right
      [
        [b.outerXMax, b.outerYMax],
        [b.innerXMax - b.armX, b.outerYMax],
        [b.innerXMax - b.armX, b.innerYMax],
        [b.innerXMax, b.innerYMax],
        [b.innerXMax, b.innerYMax - b.armY],
        [b.outerXMax, b.innerYMax - b.armY],
      ],
    ]
    for (const pts of corners) {
      solid = solid.fuse(extrudePolygon(pts, -CHOC_ROYALE_PLATE_THICKNESS, -b.cornerHeight))
    }
  }

  return solid
}
