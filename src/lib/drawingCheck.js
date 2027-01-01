const WORD_PROFILES = {
  cat: { kind: 'animal', hint: 'Draw a round head with two pointed ears.' },
  dog: { kind: 'animal', hint: 'Draw a body with a head and a tail or legs.' },
  sun: { kind: 'round-rays', hint: 'Draw a round sun, then add a few rays.' },
  hat: { kind: 'wide', hint: 'Draw a wide brim with a smaller top.' },
  fish: { kind: 'wide', hint: 'Draw a shape that is longer than it is tall, with a tail.' },
  book: { kind: 'box', hint: 'Draw a rectangle that looks like a closed or open book.' },
  ball: { kind: 'round', hint: 'Draw a round ball that is not just a tiny dot.' },
  tree: { kind: 'tall', hint: 'Draw a trunk at the bottom and leaves above it.' },
  house: { kind: 'box', hint: 'Draw a square or rectangle with a roof on top.' },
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
  return strokeLength(stroke) > 80 && Math.hypot(end.x - start.x, end.y - start.y) < 28;
}

export function extractDrawingFeatures(imageData, strokes = []) {
  const { data, width, height } = imageData;
  let ink = 0;
  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;
  const quadrants = [0, 0, 0, 0];
  const midX = width / 2;
  const midY = height / 2;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = (y * width + x) * 4;
      if (!isInk(data, index)) continue;
      ink += 1;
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
  const strokeCount = strokes.length;
  const totalStrokeLength = strokes.reduce((sum, stroke) => sum + strokeLength(stroke), 0);
  const closedStrokes = strokes.filter(isClosedStroke).length;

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
    leftInk: quadrants[0] + quadrants[2],
    rightInk: quadrants[1] + quadrants[3],
    quadrantsUsed: quadrants.filter((count) => count > ink * 0.08).length,
    lineLike: bboxW > 0 && (bboxW / Math.max(1, bboxH) > 3.2 || bboxH / Math.max(1, bboxW) > 3.2),
  };
}

function fail(reason, features) {
  return { pass: false, reason, features, local: true };
}

function pass(reason, features) {
  return { pass: true, reason, features, local: true };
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
  if (features.inkRatio > 0.5) {
    return fail('Too much of the page is filled in. Draw the outline of the word instead of covering the canvas.', features);
  }
  if (features.lineLike && profile.kind !== 'wide') {
    return fail('That looks like one straight line. Draw the shape of the word.', features);
  }

  if (profile.kind === 'round' || profile.kind === 'round-rays') {
    const roundBox = features.bboxRatio > 0.65 && features.bboxRatio < 1.5;
    if (!roundBox && features.closedStrokes === 0) {
      return fail(`${profile.hint} This drawing is not round enough yet.`, features);
    }
    if (profile.kind === 'round-rays' && features.strokeCount < 2 && features.closedStrokes === 0) {
      return fail('A sun needs a round middle. Add rays after the circle.', features);
    }
  }

  if (profile.kind === 'wide') {
    if (features.bboxRatio < 1.05 && features.strokeCount < 2) {
      return fail(`${profile.hint} This drawing is taller than it is wide.`, features);
    }
  }

  if (profile.kind === 'tall') {
    if (features.bboxH < features.bboxW * 0.9) {
      return fail(`${profile.hint} Make the drawing taller.`, features);
    }
    if (features.topInk < features.ink * 0.18 || features.bottomInk < features.ink * 0.12) {
      return fail(`${profile.hint} Put part of the drawing near the top and part near the bottom.`, features);
    }
  }

  if (profile.kind === 'box') {
    if (features.turns < 2 && features.strokeCount < 2) {
      return fail(`${profile.hint} Use clearer sides instead of one curve.`, features);
    }
  }

  if (profile.kind === 'star') {
    if (features.turns < 4 && features.strokeCount < 3) {
      return fail(`${profile.hint} Add more points or strokes.`, features);
    }
  }

  if (profile.kind === 'animal') {
    if (features.strokeCount < 2 && features.closedStrokes === 0) {
      return fail(`${profile.hint} One short line is not enough for this word.`, features);
    }
    if (features.quadrantsUsed < 2) {
      return fail(`${profile.hint} Spread the drawing across more of the canvas.`, features);
    }
  }

  return pass(`The drawing has enough ink and a shape that fits “${word}”.`, features);
}

export function getWordHint(targetWord) {
  return WORD_PROFILES[String(targetWord || '').toLowerCase()]?.hint || 'Draw the main shape of the word.';
}
