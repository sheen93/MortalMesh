import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const originalResolve = require('module')._resolveFilename;

require('module')._resolveFilename = function patchedResolve(
  request,
  parent,
  ...rest
) {
  if (request.startsWith('@/')) {
    const resolved = path.join(process.cwd(), 'src', request.slice(2));
    return originalResolve.call(this, resolved, parent, ...rest);
  }
  return originalResolve.call(this, request, parent, ...rest);
};

require.extensions['.ts'] = function compileTs(moduleRef, filename) {
  const source = fs.readFileSync(filename, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  });
  return moduleRef._compile(transpiled.outputText, filename);
};

const { POSEABLE_BONE_NAMES } = require('@/types/anatomy');
const { getJointSpec, clampJointAngles } = require('@/data/jointLimits');
const { POSE_PRESETS } = require('@/data/poses');
const {
  HAND_GESTURES,
  buildHandGestureBones,
  getHandFingerBoneNames,
} = require('@/data/handGestures');
const {
  REDLINE_ROULETTE_POOL,
} = require('@/data/livingMachine/redlineRoulettePool');
const {
  ATELIER_SESSIONS,
  ATELIER_UNITS,
  buildAtelierStage3DConfig,
} = require('@/data/atelier/loomisAtelierCurriculum');

const EXPECTED_CATEGORY_COUNTS = {
  foundation: 5,
  classical: 10,
  action: 10,
  combat: 8,
  dance: 8,
  gesture: 9,
};

const poseableSet = new Set(POSEABLE_BONE_NAMES);
const seenIds = new Set();
const seenNames = new Set();
const categoryCounts = {
  foundation: 0,
  classical: 0,
  action: 0,
  combat: 0,
  dance: 0,
  gesture: 0,
};

const errors = [];

if (POSE_PRESETS.length !== 50) {
  errors.push(`Expected exactly 50 poses, found ${POSE_PRESETS.length}`);
}

for (const preset of POSE_PRESETS) {
  if (seenIds.has(preset.id)) {
    errors.push(`Duplicate pose id: "${preset.id}"`);
  }
  seenIds.add(preset.id);

  if (seenNames.has(preset.name)) {
    errors.push(`Duplicate pose name: "${preset.name}"`);
  }
  seenNames.add(preset.name);

  if (!(preset.category in categoryCounts)) {
    errors.push(`Unknown category "${preset.category}" on "${preset.id}"`);
  } else {
    categoryCounts[preset.category] += 1;
  }

  if (preset.groundSnap) {
    if (preset.elevationY !== 0) {
      errors.push(
        `Pose "${preset.id}" has groundSnap=true but elevationY=${preset.elevationY}`
      );
    }
  } else if (!(preset.elevationY > 0)) {
    errors.push(
      `Aerial pose "${preset.id}" has groundSnap=false but elevationY=${preset.elevationY}`
    );
  }

  for (const [boneName, angles] of Object.entries(preset.bones)) {
    if (!poseableSet.has(boneName)) {
      errors.push(`Pose "${preset.id}" references invalid bone "${boneName}"`);
      continue;
    }

    for (const axis of ['x', 'y', 'z']) {
      if (!Number.isFinite(angles[axis])) {
        errors.push(
          `Pose "${preset.id}" bone "${boneName}.${axis}" is not finite: ${angles[axis]}`
        );
      }
    }

    const spec = getJointSpec(boneName);
    const clamped = clampJointAngles(angles, spec, true);
    if (
      clamped.x !== angles.x ||
      clamped.y !== angles.y ||
      clamped.z !== angles.z
    ) {
      errors.push(
        `Pose "${preset.id}" bone "${boneName}" exceeds ROM or uses locked axis: raw=${JSON.stringify(angles)}, clamped=${JSON.stringify(clamped)}`
      );
    }
  }
}

for (const [cat, expected] of Object.entries(EXPECTED_CATEGORY_COUNTS)) {
  if (categoryCounts[cat] !== expected) {
    errors.push(
      `Category "${cat}" expected ${expected} poses, got ${categoryCounts[cat]}`
    );
  }
}

if (HAND_GESTURES.length !== 12) {
  errors.push(`Expected 12 hand gestures, found ${HAND_GESTURES.length}`);
}

const seenGestureIds = new Set();
for (const gesture of HAND_GESTURES) {
  if (seenGestureIds.has(gesture.id)) {
    errors.push(`Duplicate hand gesture id: "${gesture.id}"`);
  }
  seenGestureIds.add(gesture.id);

  for (const side of ['l', 'r']) {
    const bones = buildHandGestureBones(side, gesture.id);
    const expectedBones = getHandFingerBoneNames(side);
    for (const expectedName of expectedBones) {
      if (!(expectedName in bones)) {
        errors.push(
          `Hand gesture "${gesture.id}" (${side}) missing finger bone "${expectedName}"`
        );
      }
    }

    for (const [boneName, angles] of Object.entries(bones)) {
      if (!poseableSet.has(boneName)) {
        errors.push(
          `Hand gesture "${gesture.id}" (${side}) references invalid bone "${boneName}"`
        );
        continue;
      }
      const spec = getJointSpec(boneName);
      const clamped = clampJointAngles(angles, spec, true);
      if (
        clamped.x !== angles.x ||
        clamped.y !== angles.y ||
        clamped.z !== angles.z
      ) {
        errors.push(
          `Hand gesture "${gesture.id}" (${side}) bone "${boneName}" exceeds ROM: raw=${JSON.stringify(angles)}, clamped=${JSON.stringify(clamped)}`
        );
      }
    }
  }

  const leftBones = buildHandGestureBones('l', gesture.id);
  const rightBones = buildHandGestureBones('r', gesture.id);
  for (const seg of ['thumb_01', 'thumb_02', 'thumb_03']) {
    const l = leftBones[`${seg}_l`];
    const r = rightBones[`${seg}_r`];
    if (l.x !== r.x || l.y !== -r.y || l.z !== -r.z) {
      errors.push(
        `Hand gesture "${gesture.id}" thumb L/R asymmetry on ${seg}: L=${JSON.stringify(l)}, R=${JSON.stringify(r)}`
      );
    }
    if (seg !== 'thumb_01' && (l.y !== 0 || l.z !== 0 || r.y !== 0 || r.z !== 0)) {
      errors.push(
        `Hand gesture "${gesture.id}" ${seg} must flex strictly along X (locked Y/Z): L=${JSON.stringify(l)}, R=${JSON.stringify(r)}`
      );
    }
  }
}

if (REDLINE_ROULETTE_POOL.length !== 18) {
  errors.push(`Expected 18 Roulette traps, found ${REDLINE_ROULETTE_POOL.length}`);
}

const seenTrapIds = new Set();
for (const trap of REDLINE_ROULETTE_POOL) {
  if (seenTrapIds.has(trap.id)) {
    errors.push(`Duplicate Roulette trap id: "${trap.id}"`);
  }
  seenTrapIds.add(trap.id);

  if (!seenIds.has(trap.presetPoseId)) {
    errors.push(
      `Roulette trap "${trap.id}" references unknown presetPoseId "${trap.presetPoseId}"`
    );
  }
  if (!poseableSet.has(trap.targetBoneName)) {
    errors.push(
      `Roulette trap "${trap.id}" references invalid targetBoneName "${trap.targetBoneName}"`
    );
  }
  const wordCount = trap.guruRule.trim().split(/\s+/).filter(Boolean).length;
  if (wordCount > 12) {
    errors.push(
      `Roulette trap "${trap.id}" guruRule exceeds 12 words (${wordCount}): "${trap.guruRule}"`
    );
  }

  for (const [phase, angleMap] of [
    ['trapAngles', trap.trapAngles],
    ['fixAngles', trap.fixAngles],
  ]) {
    for (const [boneName, angles] of Object.entries(angleMap)) {
      if (!poseableSet.has(boneName)) {
        errors.push(
          `Roulette trap "${trap.id}" (${phase}) references invalid bone "${boneName}"`
        );
        continue;
      }
      for (const axis of ['x', 'y', 'z']) {
        if (!Number.isFinite(angles[axis])) {
          errors.push(
            `Roulette trap "${trap.id}" (${phase}) bone "${boneName}.${axis}" is not finite`
          );
        }
      }
      const spec = getJointSpec(boneName);
      const clamped = clampJointAngles(angles, spec, true);
      if (
        clamped.x !== angles.x ||
        clamped.y !== angles.y ||
        clamped.z !== angles.z
      ) {
        errors.push(
          `Roulette trap "${trap.id}" (${phase}) bone "${boneName}" exceeds ROM or uses locked axis: raw=${JSON.stringify(angles)}, clamped=${JSON.stringify(clamped)}`
        );
      }
    }
  }
}

const gestureIds = new Set(HAND_GESTURES.map((g) => g.id));
const validModelIds = new Set([
  'classic',
  'mannequin-2',
  'mannequin-3',
  'female',
  'skeleton',
  'z-anatomy',
]);

if (ATELIER_UNITS.length !== 6) {
  errors.push(`Expected 6 Atelier units, found ${ATELIER_UNITS.length}`);
}
if (ATELIER_SESSIONS.length !== 24) {
  errors.push(`Expected 24 Atelier sessions, found ${ATELIER_SESSIONS.length}`);
}

const seenAtelierIds = new Set();
let atelierStageConfigCount = 0;

ATELIER_SESSIONS.forEach((session, idx) => {
  if (seenAtelierIds.has(session.id)) {
    errors.push(`Duplicate Atelier session id: "${session.id}"`);
  }
  seenAtelierIds.add(session.id);

  if (session.number !== idx + 1) {
    errors.push(
      `Atelier session "${session.id}" expected number ${idx + 1}, got ${session.number}`
    );
  }
  if (!seenIds.has(session.poseId)) {
    errors.push(
      `Atelier session "${session.id}" references unknown poseId "${session.poseId}"`
    );
  }
  if (session.handGestureLeft && !gestureIds.has(session.handGestureLeft)) {
    errors.push(
      `Atelier session "${session.id}" references unknown handGestureLeft "${session.handGestureLeft}"`
    );
  }
  if (session.handGestureRight && !gestureIds.has(session.handGestureRight)) {
    errors.push(
      `Atelier session "${session.id}" references unknown handGestureRight "${session.handGestureRight}"`
    );
  }

  for (const stage of [1, 2, 3, 4, 5, 6, 7]) {
    const prompt = session.stagePrompts?.[stage];
    if (!prompt) {
      errors.push(
        `Atelier session "${session.id}" missing stagePrompts[${stage}]`
      );
      continue;
    }
    const wc = prompt.coachPrompt.trim().split(/\s+/).filter(Boolean).length;
    if (wc === 0 || wc > 14) {
      errors.push(
        `Atelier "${session.id}" stage ${stage} coachPrompt word count=${wc} (must be 1..14): "${prompt.coachPrompt}"`
      );
    }
    const cfg = buildAtelierStage3DConfig(session, stage);
    if (!validModelIds.has(cfg.primaryModelId)) {
      errors.push(
        `Atelier "${session.id}" stage ${stage} invalid primaryModelId "${cfg.primaryModelId}"`
      );
    }
    if (!seenIds.has(cfg.poseId)) {
      errors.push(
        `Atelier "${session.id}" stage ${stage} invalid poseId "${cfg.poseId}"`
      );
    }
    if (
      typeof cfg.primarySurfaceOpacity !== 'number' ||
      !Number.isFinite(cfg.primarySurfaceOpacity) ||
      cfg.primarySurfaceOpacity < 0 ||
      cfg.primarySurfaceOpacity > 1
    ) {
      errors.push(
        `Atelier "${session.id}" stage ${stage} invalid primarySurfaceOpacity=${cfg.primarySurfaceOpacity}`
      );
    }
    atelierStageConfigCount += 1;
  }
});

if (errors.length > 0) {
  console.error('Pose & gesture validation FAILED:\n' + errors.map((e) => ' - ' + e).join('\n'));
  process.exit(1);
}

console.log(
  `VALIDATED ${POSE_PRESETS.length} POSES (categories=${JSON.stringify(categoryCounts)}) + ${HAND_GESTURES.length}x2 HAND GESTURES + ${REDLINE_ROULETTE_POOL.length} ROULETTE TRAPS (${REDLINE_ROULETTE_POOL.length * 2} trap/fix poses) + ${ATELIER_SESSIONS.length} ATELIER SESSIONS (${atelierStageConfigCount} stage configs) (0 ROM/bone violations)`
);
