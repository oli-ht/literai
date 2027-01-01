const WORD_PROFILES = {
  cat: { kind: 'animal', hint: 'Draw a round head with two pointed ears.' },
  dog: { kind: 'animal', hint: 'Draw a body with a head and a tail or legs.' },
  sun: { kind: 'round-rays', hint: 'Draw a closed round sun, then add rays.' },
  hat: { kind: 'wide', hint: 'Draw a wide brim with a smaller top.' },
  fish: { kind: 'wide', hint: 'Draw a shape that is longer than it is tall, with a tail.' },
  book: { kind: 'box', hint: 'Draw a rectangle with four sides and corners.' },
  ball: { kind: 'round', hint: 'Draw a closed round ball.' },
  tree: { kind: 'tall', hint: 'Draw a trunk at the bottom and leaves above it.' },
  house: { kind: 'house', hint: 'Draw a box with a roof on top.' },
  star: { kind: 'star', hint: 'Draw a star with several points, not a single line.' },
  elephant: { kind: 'animal', hint: 'Draw a large body with a trunk or big ears.' },
  giraffe: { kind: 'tall', hint: 'Draw a tall animal with a long neck.' },
  kangaroo: { kind: 'animal', hint: 'Draw a body with strong back legs or a tail.' },
  watermelon: { kind: 'round', hint: 'Draw a large round or oval melon.' },
  butterfly: { kind: 'wide', hint: 'Draw two wings, one on each side.' },
  dinosaur: { kind: 'animal', hint: 'Draw a body with a head, legs, and a tail.' },
  rainbow: { kind: 'wide', hint: 'Draw a wide curve across the page.' },
  octopus: { kind: 'animal', hint: 'Draw a round head with several arms.' },
  penguin: { kind: 'tall', hint: 'Draw a standing bird shape that is taller than it is wide.' },
  squirrel: { kind: 'animal', hint: 'Draw a small body with a bushy tail.' },
};

function isInk(data, index) {
  return data[index] < 245 || data[index + 1] < 245 || data[index + 2] < 245;
}

function strokeLength(stroke) {
  let length = 0;
  for (let i = 1; i < stroke.points.length; i += 1) {
    const dx = stroke.points[i].x - stroke.points[i - 1].x;
    const dy = stroke.points[i].y - stroke.points[i - 1].y;
    length += Math.hypot(dx, dy);
  }
  return length;
}

function isClosedStroke(stroke) {
  if (!stroke?.points?.length) return false;
  const start = stroke.points[0];
  const end = stroke.points[stroke.points.length - 1];
  const length = strokeLength(stroke);
  return length > 80 && Math.hypot(end.x - start.x, end.y - start.y) < Math.max(36, length * 0.12);
}

function inkAt(imageData, x, y) {
  const { data, width, height } = imageData;
  const xx = Math.round(x);
  const yy = Math.round(y);
  if (xx < 0 || yy < 0 || xx >= width || yy >= height) return false;
  return isInk(data, (yy * width + xx) * 4);
}

function regionHasInk(imageData, x0, y0, x1, y1) {
  for (let y = Math.floor(y0); y <= Math.ceil(y1); y += 1) {
    for (let x = Math.floor(x0); x <= Math.ceil(x1); x += 1) {
      if (inkAt(imageData, x, y)) return true;
    }
  }
  return false;
}

function sideCoverage(imageData, bbox, side) {
  const { minX, minY, maxX, maxY, bboxW, bboxH } = bbox;
  const bandX = Math.max(3, Math.round(bboxW * 0.1));
  const bandY = Math.max(3, Math.round(bboxH * 0.1));
  let covered = 0;
  let total = 0;

  if (side === 'top' || side === 'bottom') {
    const y0 = side === 'top' ? minY : maxY - bandY;
    const y1 = side === 'top' ? minY + bandY : maxY;
    for (let x = minX; x <= maxX; x += 2) {
      total += 1;
      if (regionHasInk(imageData, x, y0, x + 1, y1)) covered += 1;
    }
  } else {
    const x0 = side === 'left' ? minX : maxX - bandX;
    const x1 = side === 'left' ? minX + bandX : maxX;
    for (let y = minY; y <= maxY; y += 2) {
      total += 1;
      if (regionHasInk(imageData, x0, y, x1, y + 1)) covered += 1;
    }
  }

  return total ? covered / total : 0;
}

export function extractDrawingFeatures(imageData, strokes = []) {
  const { data, width, height } = imageData;
  let ink = 0;
  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;
  let sumX = 0;
  let sumY = 0;
  const inkPoints = [];
  const quadrants = [0, 0, 0, 0];
  const midX = width / 2;
  const midY = height / 2;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = (y * width + x) * 4;
      if (!isInk(data, index)) continue;
      ink += 1;
      sumX += x;
      sumY += y;
      inkPoints.push([x, y]);
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
      const q = (x >= midX ? 1 : 0) + (y >= midY ? 2 : 0);
      quadrants[q] += 1;
    }
  }

  const area = Math.max(1, width * height);
  const bboxW = ink ? maxX - minX + 1 : 0;
  const bboxH = ink ? maxY - minY + 1 : 0;
  const bboxArea = Math.max(1, bboxW * bboxH);
  const bbox = { minX, minY, maxX, maxY, bboxW, bboxH };
  const strokeCount = strokes.length;
  const totalStrokeLength = strokes.reduce((sum, stroke) => sum + strokeLength(stroke), 0);
  const closedStrokes = strokes.filter(isClosedStroke).length;
  const centroidX = ink ? sumX / ink : width / 2;
  const centroidY = ink ? sumY / ink : height / 2;

  let radiusSum = 0;
  let radiusSq = 0;
  for (const [x, y] of inkPoints) {
    const radius = Math.hypot(x - centroidX, y - centroidY);
    radiusSum += radius;
    radiusSq += radius * radius;
  }
  const meanRadius = ink ? radiusSum / ink : 0;
  const radiusVariance = ink ? Math.max(0, radiusSq / ink - meanRadius * meanRadius) : 0;
  const radialCv = meanRadius ? Math.sqrt(radiusVariance) / meanRadius : 1;

  const cornerSizeX = Math.max(4, bboxW * 0.08);
  const cornerSizeY = Math.max(4, bboxH * 0.08);
  const corners = ink ? [
    regionHasInk(imageData, minX, minY, minX + cornerSizeX, minY + cornerSizeY),
    regionHasInk(imageData, maxX - cornerSizeX, minY, maxX, minY + cornerSizeY),
    regionHasInk(imageData, minX, maxY - cornerSizeY, minX + cornerSizeX, maxY),
    regionHasInk(imageData, maxX - cornerSizeX, maxY - cornerSizeY, maxX, maxY),
  ] : [false, false, false, false];

  let interiorInk = 0;
  if (ink && bboxW > 12 && bboxH > 12) {
    const insetX = bboxW * 0.22;
    const insetY = bboxH * 0.22;
    for (const [x, y] of inkPoints) {
      if (x > minX + insetX && x < maxX - insetX && y > minY + insetY && y < maxY - insetY) {
        interiorInk += 1;
      }
    }
  }

  const rayBuckets = new Set();
  if (meanRadius > 8) {
    for (const [x, y] of inkPoints) {
      const radius = Math.hypot(x - centroidX, y - centroidY);
      if (radius > meanRadius * 1.28) {
        const angle = Math.atan2(y - centroidY, x - centroidX);
        rayBuckets.add(Math.round(((angle + Math.PI) / (Math.PI * 2)) * 8) % 8);
      }
    }
  }

  let turns = 0;
  for (const stroke of strokes) {
    for (let i = 2; i < stroke.points.length; i += 1) {
      const a = stroke.points[i - 2];
      const b = stroke.points[i - 1];
      const c = stroke.points[i];
      const ang1 = Math.atan2(b.y - a.y, b.x - a.x);
      const ang2 = Math.atan2(c.y - b.y, c.x - b.x);
      let delta = Math.abs(ang2 - ang1);
      if (delta > Math.PI) delta = 2 * Math.PI - delta;
      if (delta > 0.7) turns += 1;
    }
  }

  return {
    width,
    height,
    ink,
    inkRatio: ink / area,
    bboxW,
    bboxH,
    bboxRatio: bboxW / Math.max(1, bboxH),
    coverage: ink / bboxArea,
    strokeCount,
    strokeLength: totalStrokeLength,
    turns,
    closedStrokes,
    topInk: quadrants[0] + quadrants[1],
    bottomInk: quadrants[2] + quadrants[3],
    quadrantsUsed: quadrants.filter((count) => count > ink * 0.08).length,
    lineLike: bboxW > 0 && (bboxW / Math.max(1, bboxH) > 3.2 || bboxH / Math.max(1, bboxW) > 3.2),
    radialCv,
    meanRadius,
    cornerCount: corners.filter(Boolean).length,
    sideTop: ink ? sideCoverage(imageData, bbox, 'top') : 0,
    sideBottom: ink ? sideCoverage(imageData, bbox, 'bottom') : 0,
    sideLeft: ink ? sideCoverage(imageData, bbox, 'left') : 0,
    sideRight: ink ? sideCoverage(imageData, bbox, 'right') : 0,
    interiorRatio: ink ? interiorInk / ink : 0,
    rayDirections: rayBuckets.size,
    bbox,
    centroidX,
    centroidY,
  };
}

function fail(reason, features) {
  return { pass: false, reason, features, local: true };
}

function pass(reason, features) {
  return { pass: true, reason, features, local: true };
}

function looksRound(features) {
  return features.bboxRatio > 0.72
    && features.bboxRatio < 1.38
    && features.radialCv < 0.18
    && features.cornerCount <= 1
    && features.closedStrokes >= 1;
}

function looksBox(features) {
  const sides = [features.sideTop, features.sideBottom, features.sideLeft, features.sideRight];
  const strongSides = sides.filter((value) => value >= 0.45).length;
  return features.cornerCount >= 3
    && strongSides >= 3
    && features.interiorRatio < 0.22
    && features.sideTop >= 0.45;
}

function looksHouse(features) {
  const bodySides = [features.sideBottom, features.sideLeft, features.sideRight].filter((value) => value >= 0.4).length;
  return features.cornerCount >= 2
    && bodySides >= 2
    && features.sideTop < 0.55
    && features.topInk > features.ink * 0.12
    && features.bboxH >= features.bboxW * 0.7
    && features.interiorRatio < 0.28;
}

export function judgeDrawing(imageData, strokes, targetWord) {
  const word = String(targetWord || '').toLowerCase();
  const profile = WORD_PROFILES[word] || { kind: 'animal', hint: 'Draw the main shape of the word so it fills more of the page.' };
  const features = extractDrawingFeatures(imageData, strokes);

  if (features.inkRatio < 0.003 || features.strokeCount === 0 || features.ink < 40) {
    return fail('The canvas is blank. Draw the word before you submit.', features);
  }
  if (features.bboxW < imageData.width * 0.14 || features.bboxH < imageData.height * 0.14 || features.inkRatio < 0.008) {
    return fail('The drawing is too small. Make a larger picture of the word.', features);
  }
  if (features.inkRatio > 0.28 || features.coverage > 0.5) {
    return fail('Too much of the page is filled in. Draw the outline of the word instead of covering the canvas.', features);
  }
  if (features.lineLike && profile.kind !== 'wide') {
    return fail('That looks like one straight line. Draw the shape of the word.', features);
  }

  if (profile.kind === 'box') {
    if (looksRound(features) || features.cornerCount < 3) {
      return fail(`This drawing does not look like a ${word}. Draw a box outline with corners, not a round animal shape.`, features);
    }
    if (!looksBox(features)) {
      return fail(`A ${word} needs four clearer sides and corners. Try a rectangle.`, features);
    }
  }

  if (profile.kind === 'house') {
    if (looksRound(features)) {
      return fail('This drawing looks round. A house needs a box with a roof.', features);
    }
    if (!looksHouse(features)) {
      return fail('A house needs a box shape with a roof on top.', features);
    }
  }

  if (profile.kind === 'round') {
    if (looksBox(features) || features.cornerCount >= 3) {
      return fail(`This drawing looks like a box. A ${word} should be a closed round shape.`, features);
    }
    if (!looksRound(features)) {
      return fail(`A ${word} needs a closed round outline.`, features);
    }
  }

  if (profile.kind === 'round-rays') {
    if (features.closedStrokes < 1 || features.radialCv > 0.28) {
      return fail('A sun needs a closed round middle before the rays.', features);
    }
    if (features.rayDirections < 3 || features.strokeCount < 3) {
      return fail('A sun needs rays around the circle. Add several short lines outside the round middle.', features);
    }
  }

  if (profile.kind === 'wide') {
    if (features.bboxRatio < 1.15) {
      return fail(`${profile.hint} This drawing is not wide enough.`, features);
    }
  }

  if (profile.kind === 'tall') {
    if (features.bboxH < features.bboxW * 0.95) {
      return fail(`${profile.hint} Make the drawing taller.`, features);
    }
    if (features.topInk < features.ink * 0.18 || features.bottomInk < features.ink * 0.12) {
      return fail(`${profile.hint} Put part of the drawing near the top and part near the bottom.`, features);
    }
  }

  if (profile.kind === 'star') {
    if (features.turns < 4 && features.strokeCount < 3) {
      return fail(`${profile.hint} Add more points or strokes.`, features);
    }
    if (looksBox(features)) {
      return fail('This drawing looks like a box. A star needs pointed tips.', features);
    }
  }

  if (profile.kind === 'animal') {
    if (features.strokeCount < 2 && features.closedStrokes === 0) {
      return fail(`${profile.hint} One short line is not enough for this word.`, features);
    }
    if (features.quadrantsUsed < 2) {
      return fail(`${profile.hint} Spread the drawing across more of the canvas.`, features);
    }
    if (looksBox(features) && word === 'cat') {
      return fail('This drawing looks like a box. A cat needs a head and ears.', features);
    }
  }

  return pass(`The drawing matches the ${word} shape check.`, features);
}

export function getWordHint(targetWord) {
  return WORD_PROFILES[String(targetWord || '').toLowerCase()]?.hint || 'Draw the main shape of the word.';
}
