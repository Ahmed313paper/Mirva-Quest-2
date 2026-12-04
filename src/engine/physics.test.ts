import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyStageVictory,
  computeTotalStars,
  createDefaultProgress,
  DIFFICULTIES,
  getAbilityMaxCooldown,
  hasHardFinalCrown,
  isStageUnlocked,
  recordDiscoveredLore,
} from '../utils/storage';
import {
  aabbOverlap,
  GameSimulation,
  isStompCollision,
} from './physics';
import { getStage, getWorldStages, WORLDS_META } from '../levels/registry';
import { InputState } from '../types/game';

function idleInput(): InputState {
  return {
    left: false,
    right: false,
    jumpHeld: false,
    jumpJustPressed: false,
    abilityJustPressed: false,
    switchCompanionPressed: false,
  };
}

test('difficulty configurations match MIVRA Quest balance spec', () => {
  assert.equal(DIFFICULTIES.easy.hearts, 5);
  assert.equal(DIFFICULTIES.easy.enemySpeedScale, 0.78);
  assert.equal(DIFFICULTIES.easy.abilityCooldown, 8);
  assert.equal(DIFFICULTIES.normal.hearts, 3);
  assert.equal(DIFFICULTIES.normal.abilityCooldown, 12);
  assert.equal(DIFFICULTIES.hard.hearts, 2);
  assert.equal(DIFFICULTIES.hard.enemySpeedScale, 1.25);
  assert.equal(DIFFICULTIES.hard.abilityCooldown, 18);

  assert.equal(getAbilityMaxCooldown(DIFFICULTIES.easy, 'rewrite'), 4.5);
  assert.equal(getAbilityMaxCooldown(DIFFICULTIES.normal, 'rewrite'), 6);
  assert.equal(getAbilityMaxCooldown(DIFFICULTIES.hard, 'rewrite'), 9);
});

test('all 4 worlds have 8 stages each (32 total) and 96 total collectible stars', () => {
  assert.equal(WORLDS_META.length, 4);
  let totalStars = 0;
  for (let w = 1; w <= 4; w++) {
    assert.equal(WORLDS_META[w - 1].implemented, true);
    const stages = getWorldStages(w);
    assert.equal(stages.length, 8);
    assert.equal(getStage(w, 8)?.isBoss, true);
    for (const s of stages) {
      const starsInStage = s.pixels.filter((p) => p.kind === 'star').length;
      assert.equal(starsInStage, 3, `Stage ${w}-${s.stageNumber} must have 3 stars`);
      totalStars += starsInStage;
    }
  }
  assert.equal(totalStars, 96);
});

test('sequential stage and world unlocks across Worlds 1-4 and Hard Gold Crown', () => {
  let prog = createDefaultProgress();
  assert.equal(isStageUnlocked(prog, 1, 1), true);
  assert.equal(isStageUnlocked(prog, 2, 1), false);

  prog = applyStageVictory(prog, 1, 8, 3, true, 'miv');
  assert.equal(prog.unlockedWorld, 2);
  assert.equal(isStageUnlocked(prog, 2, 1), true);

  prog = applyStageVictory(prog, 2, 8, 2, false, 'rafif');
  assert.equal(prog.unlockedWorld, 3);
  assert.equal(isStageUnlocked(prog, 3, 1), true);

  prog = applyStageVictory(prog, 3, 8, 3, false, 'mero');
  assert.equal(prog.unlockedWorld, 4);
  assert.equal(isStageUnlocked(prog, 4, 1), true);
  assert.equal(hasHardFinalCrown(prog), false);

  prog = applyStageVictory(prog, 4, 8, 3, true, 'rewrite');
  assert.equal(hasHardFinalCrown(prog), true);
  assert.equal(prog.bossRushUnlocked, true);
  assert.equal(prog.purpleScarfUnlocked, true);
  assert.equal(computeTotalStars(prog), 11);
  assert.deepEqual(prog.rescuedCompanions, ['miv', 'rafif', 'mero', 'rewrite']);

  prog = recordDiscoveredLore(prog, 'w1_l1');
  prog = recordDiscoveredLore(prog, 'w1_l1');
  assert.deepEqual(prog.discoveredLore, ['w1_l1']);
});

test('Dot survives idle opening seconds across all 4 worlds and triggers Miv Shield', () => {
  for (let w = 1; w <= 4; w++) {
    const stage1 = getStage(w, 1)!;
    const sim = new GameSimulation(stage1, DIFFICULTIES.normal);
    const input = idleInput();
    for (let i = 0; i < 120; i++) {
      sim.stepSimulation(1 / 60, input);
    }
    assert.equal(sim.status, 'playing', `World ${w} Stage 1 idle survival`);
    assert.equal(sim.player.grounded, true, `World ${w} Stage 1 grounded`);
  }

  const sim = new GameSimulation(getStage(1, 1)!, DIFFICULTIES.normal);
  const input = idleInput();
  input.abilityJustPressed = true;
  sim.stepSimulation(1 / 60, input);
  input.abilityJustPressed = false;
  assert.ok(sim.player.shieldTimer > 2.5);
});

test('World 2 mechanics: collapsing paper bridge, Rafif 3s flight, and crate blocking crimson laser', () => {
  const stage21 = getStage(2, 1)!;
  const sim = new GameSimulation(stage21, DIFFICULTIES.normal);
  const bridge = sim.platforms.find((p) => p.kind === 'collapse')!;
  sim.player.x = bridge.x + 20;
  sim.player.y = bridge.y - sim.player.h - 2;
  sim.player.vy = 20;

  const input = idleInput();
  for (let i = 0; i < 5; i++) sim.stepSimulation(1 / 60, input);
  assert.ok(bridge.collapseTimer > 0, 'bridge starts collapsing once stepped on');

  for (let i = 0; i < 45; i++) sim.stepSimulation(1 / 60, input);
  assert.equal(bridge.broken, true, 'bridge collapses after ~0.65s');

  // Rafif 3s flight keeps Dot airborne
  input.abilityJustPressed = true;
  input.jumpHeld = true;
  sim.stepSimulation(1 / 60, input);
  input.abilityJustPressed = false;
  assert.ok(sim.player.flightTimer > 2.8);

  // World 2 Stage 3 crate blocking crimson laser
  const stage23 = getStage(2, 3)!;
  const simLaser = new GameSimulation(stage23, DIFFICULTIES.normal);
  const crate = simLaser.crates[0];
  const laser = simLaser.lasers[0];
  crate.x = laser.x - crate.size / 2;
  crate.y = 432;
  simLaser.stepSimulation(1 / 60, idleInput());
  assert.ok(laser.currentLength <= crate.y - laser.y + 1, 'crate shortens laser beam');
});

test('World 3 mechanics: Mero Super Leap + Shockwave shatters cracked walls and breaks Ink Monolith shield', () => {
  const stage31 = getStage(3, 1)!;
  const sim = new GameSimulation(stage31, DIFFICULTIES.normal);
  const cracked = sim.platforms.find((p) => p.kind === 'cracked')!;
  sim.player.x = cracked.x - 90;
  sim.player.y = 460 - sim.player.h;
  sim.player.grounded = true;

  const input = idleInput();
  input.abilityJustPressed = true;
  sim.stepSimulation(1 / 60, input);
  input.abilityJustPressed = false;
  assert.ok(sim.player.vy < -650, 'Mero executes super leap');

  // Step until landing triggers shockwave
  for (let i = 0; i < 90; i++) {
    sim.stepSimulation(1 / 60, idleInput());
  }
  assert.equal(cracked.broken, true, 'Mero landing shockwave shatters cracked barrier');

  // Ink Monolith Boss shield break
  const stage38 = getStage(3, 8)!;
  const bossSim = new GameSimulation(stage38, DIFFICULTIES.normal);
  const b = bossSim.boss!;
  assert.equal(b.shieldUp, true);
  bossSim.player.x = b.x - 60;
  bossSim.player.y = b.floorY - bossSim.player.h;
  bossSim.player.grounded = true;
  const inp = idleInput();
  inp.abilityJustPressed = true;
  bossSim.stepSimulation(1 / 60, inp);
  inp.abilityJustPressed = false;
  for (let i = 0; i < 90; i++) {
    bossSim.stepSimulation(1 / 60, idleInput());
  }
  assert.equal(b.shieldUp, false, 'Mero shockwave disables Ink Monolith shield');
});

test('World 4 mechanics: Quick Companion Switcher and King Null Awakening Pixel Rewrite', () => {
  const stage41 = getStage(4, 1)!;
  const sim = new GameSimulation(stage41, DIFFICULTIES.normal);
  assert.equal(sim.activeCompanion, 'miv');
  const input = idleInput();
  input.switchCompanionPressed = true;
  sim.stepSimulation(1 / 60, input);
  assert.equal(sim.activeCompanion, 'rafif');
  sim.stepSimulation(1 / 60, input);
  assert.equal(sim.activeCompanion, 'mero');
  sim.stepSimulation(1 / 60, input);
  assert.equal(sim.activeCompanion, 'miv');

  // Stage 4-8 King Null HP scaling (9 Easy / 10 Normal / 12 Hard) & Awakening at <= 60% HP
  const stage48 = getStage(4, 8)!;
  assert.equal(new GameSimulation(stage48, DIFFICULTIES.easy).boss!.maxHp, 9);
  assert.equal(new GameSimulation(stage48, DIFFICULTIES.hard).boss!.maxHp, 12);

  const bossSim = new GameSimulation(stage48, DIFFICULTIES.normal);
  const king = bossSim.boss!;
  assert.equal(king.bossKind, 'king_null');
  assert.equal(king.maxHp, 10);
  king.state = 'stunned';
  king.stateTimer = 2.0;

  // Stomp King Null 4 times (10 -> 6) to trigger <= 60% HP threshold
  for (let hit = 0; hit < 4; hit++) {
    king.state = 'stunned';
    king.stateTimer = 2.0;
    bossSim.player.x = king.x + 20;
    bossSim.player.y = king.y - bossSim.player.h + 4;
    bossSim.player.vy = 200;
    bossSim.stepSimulation(1 / 60, idleInput());
  }
  assert.equal(king.awakeningTriggered, true);
  assert.equal(king.state, 'awakening');

  // Advance through 2.8s awakening sequence (1.4s beam -> 1.4s absorption)
  for (let i = 0; i < 180; i++) {
    bossSim.stepSimulation(1 / 60, idleInput());
  }
  assert.equal(bossSim.player.awakened, true);
  assert.equal(bossSim.activeCompanion, 'rewrite');

  // Shatter a platform and spawn a Blood Weapon orb, then trigger Pixel Rewrite
  const shat = bossSim.platforms.find((p) => p.kind === 'shatterable')!;
  shat.broken = true;
  shat.respawnTimer = 8;
  bossSim.projectiles.push({
    id: 'test_orb',
    x: 400,
    y: 300,
    vx: -100,
    vy: 0,
    radius: 10,
    converted: false,
    alive: true,
  });

  const rwInput = idleInput();
  rwInput.abilityJustPressed = true;
  bossSim.stepSimulation(1 / 60, rwInput);
  assert.equal(shat.broken, false, 'Pixel Rewrite rebuilds shattered arena floor');
  assert.equal(bossSim.projectiles[0].converted, true, 'Pixel Rewrite converts Blood Weapon orbs to homing Purity Pixels');
});

test('AABB overlap, stomp detection, and crate pressure plate gate opening', () => {
  assert.equal(aabbOverlap(0, 0, 20, 20, 10, 10, 20, 20), true);
  assert.equal(aabbOverlap(0, 0, 10, 10, 20, 20, 10, 10), false);
  assert.equal(isStompCollision(108, 200, 100, 36), true);
  assert.equal(isStompCollision(130, 200, 100, 36), false);

  const stage2 = getStage(1, 2)!;
  const sim = new GameSimulation(stage2, DIFFICULTIES.normal);
  const plate = sim.plates[0];
  const crate = sim.crates[1];
  crate.x = plate.x + 8;
  crate.y = plate.y - crate.size;

  const input = idleInput();
  for (let i = 0; i < 30; i++) {
    sim.stepSimulation(1 / 60, input);
  }
  const gate = sim.platforms.find((p) => p.kind === 'gate');
  assert.equal(plate.pressed, true);
  assert.equal(gate?.isOpen, true);
});

test('Mini-Boss 1 (Thorned Charger), Mini-Boss 2 (Crimson Shears), and Mini-Boss 3 (Ink Stalker) encounters', () => {
  // 1. Stage 1-4 Thorned Charger: Miv Shield deflects charge -> stun -> defeat unlocks portal
  const stage14 = getStage(1, 4)!;
  const sim1 = new GameSimulation(stage14, DIFFICULTIES.normal);
  const mb1 = sim1.boss!;
  assert.equal(mb1.bossKind, 'thorned_charger');
  assert.equal(mb1.isMiniBoss, true);
  assert.equal(mb1.maxHp, 3);
  assert.equal(mb1.activated, false);

  // Portal should be blocked while mini-boss is alive
  sim1.player.x = stage14.portal.x - 10;
  sim1.player.y = stage14.portal.y - sim1.player.h;
  sim1.stepSimulation(1 / 60, idleInput());
  assert.equal(mb1.activated, true);
  assert.equal(sim1.status, 'playing', 'Portal locked while Thorned Charger is alive');

  // Miv Shield deflects charge into 2.2s stun
  mb1.state = 'charging';
  mb1.stateTimer = 1.0;
  mb1.dir = 1;
  sim1.player.x = mb1.x + mb1.w - 4;
  sim1.player.y = mb1.y + 8;
  sim1.player.shieldTimer = 2.0;
  sim1.stepSimulation(1 / 60, idleInput());
  assert.equal(mb1.state, 'stunned', 'Miv shield deflects Thorned Charger into stunned state');

  // Stomp remaining HP and verify portal unlocks
  mb1.hp = 1;
  mb1.state = 'stunned';
  mb1.stateTimer = 2.0;
  sim1.player.x = mb1.x + 12;
  sim1.player.y = mb1.y - sim1.player.h + 4;
  sim1.player.vy = 200;
  sim1.stepSimulation(1 / 60, idleInput());
  assert.equal(mb1.state, 'defeated');

  sim1.player.x = stage14.portal.x - 8;
  sim1.player.y = stage14.portal.y - sim1.player.h;
  sim1.stepSimulation(1 / 60, idleInput());
  assert.equal(sim1.status, 'victory', 'Portal opens once Thorned Charger is defeated');

  // 2. Stage 2-4 Crimson Shears slices elevated collapsing paper bridge and plunges into stun
  const stage24 = getStage(2, 4)!;
  const sim2 = new GameSimulation(stage24, DIFFICULTIES.normal);
  const mb2 = sim2.boss!;
  assert.equal(mb2.bossKind, 'crimson_shears');
  assert.equal(mb2.isMiniBoss, true);
  const arenaBridge = sim2.platforms.find((p) => p.id === 'col_mb1')!;
  sim2.player.x = arenaBridge.x;
  sim2.player.y = mb2.floorY - sim2.player.h;
  mb2.activated = true;
  mb2.x = arenaBridge.x + 10;
  mb2.y = arenaBridge.y - mb2.h + 10;
  mb2.state = 'idle';
  mb2.stateTimer = 1.0;
  sim2.stepSimulation(1 / 60, idleInput());
  assert.ok(arenaBridge.collapseTimer > 0, 'Crimson Shears snips elevated paper bridge');

  mb2.state = 'slamming';
  mb2.vy = 720;
  mb2.y = mb2.floorY - mb2.h - 2;
  sim2.stepSimulation(1 / 60, idleInput());
  assert.equal(mb2.state, 'stunned', 'Crimson Shears enters stunned state upon floor plunge');

  // 3. Stage 3-4 Ink Stalker submerged telegraph + Mero Shockwave flip
  const stage34 = getStage(3, 4)!;
  const sim3 = new GameSimulation(stage34, DIFFICULTIES.normal);
  const mb3 = sim3.boss!;
  assert.equal(mb3.bossKind, 'ink_stalker');
  assert.equal(mb3.isMiniBoss, true);
  mb3.activated = true;
  mb3.state = 'idle';
  mb3.stateTimer = 0.01;
  sim3.stepSimulation(1 / 60, idleInput());
  assert.equal(mb3.submerged, true, 'Ink Stalker dives below ink during telegraph');

  // Mero shockwave flips Ink Stalker onto its back (stunned)
  sim3.player.x = mb3.x - 40;
  sim3.player.y = mb3.floorY - sim3.player.h;
  sim3.player.grounded = true;
  const inp = idleInput();
  inp.abilityJustPressed = true;
  sim3.stepSimulation(1 / 60, inp);
  for (let i = 0; i < 90; i++) {
    sim3.stepSimulation(1 / 60, idleInput());
  }
  assert.equal(mb3.state, 'stunned', 'Mero shockwave flips Ink Stalker into stunned state');
  assert.ok((mb3.flippedTimer ?? 0) > 0);
});

test('Mini-Boss 4 (Null Sentinel), Secret Glitch Walls, Lore Stones, and Living Spirit reactions', () => {
  // 1. Mini-Boss 4: Null Sentinel (Stage 4-4)
  const stage44 = getStage(4, 4)!;
  const sim4 = new GameSimulation(stage44, DIFFICULTIES.normal);
  const mb4 = sim4.boss!;
  assert.equal(mb4.bossKind, 'null_sentinel');
  assert.equal(mb4.isMiniBoss, true);
  assert.equal(mb4.maxHp, 4);

  mb4.activated = true;
  mb4.state = 'charging';
  mb4.stateTimer = 0.8;
  mb4.dir = 1;
  sim4.player.x = mb4.x + mb4.w - 4;
  sim4.player.y = mb4.y + 8;
  sim4.player.shieldTimer = 2.0;
  sim4.stepSimulation(1 / 60, idleInput());
  assert.equal(mb4.state, 'stunned', 'Miv shield deflects Null Sentinel sprint');
  assert.equal(sim4.spiritMood, 'boss_tension', 'Spirit trembles in boss_tension during active boss');

  mb4.hp = 1;
  mb4.state = 'stunned';
  mb4.stateTimer = 2.0;
  sim4.player.x = mb4.x + 12;
  sim4.player.y = mb4.y - sim4.player.h + 4;
  sim4.player.vy = 200;
  sim4.stepSimulation(1 / 60, idleInput());
  assert.equal(mb4.state, 'defeated');

  sim4.player.x = stage44.portal.x - 10;
  sim4.player.y = stage44.portal.y - sim4.player.h;
  sim4.stepSimulation(1 / 60, idleInput());
  assert.equal(sim4.spiritMood, 'victory_joy', 'Spirit celebrates near unlocked portal');

  // 2. Lore Stones & Secret Glitch Walls + Spirit secret_sense
  const stage11 = getStage(1, 1)!;
  const sim11 = new GameSimulation(stage11, DIFFICULTIES.normal, true);
  assert.equal(sim11.purpleScarfUnlocked, true);
  const stone = stage11.loreStones![0];
  sim11.player.x = stone.x - sim11.player.w / 2;
  sim11.player.y = stone.y - sim11.player.h;
  sim11.stepSimulation(1 / 60, idleInput());
  assert.equal(sim11.activeLore?.id, stone.loreId);
  assert.equal(sim11.newlyDiscoveredLoreId, stone.loreId);

  const stage12 = getStage(1, 2)!;
  const sim12 = new GameSimulation(stage12, DIFFICULTIES.normal);
  const secWall = sim12.platforms.find((p) => p.kind === 'secret_wall')!;
  assert.equal(secWall.broken, false);
  sim12.player.x = secWall.x - 70;
  sim12.player.y = secWall.y + secWall.h - sim12.player.h;
  sim12.player.grounded = true;
  sim12.stepSimulation(1 / 60, idleInput());
  assert.equal(sim12.spiritMood, 'secret_sense', 'Spirit detects nearby secret glitch wall');

  const abilityInp = idleInput();
  abilityInp.abilityJustPressed = true;
  sim12.stepSimulation(1 / 60, abilityInp);
  assert.equal(secWall.broken, true, 'Companion ability pulse shatters nearby secret glitch wall');

  // Verify 16 Lore Stones (4 per world) exist across campaign
  let loreCount = 0;
  for (let w = 1; w <= 4; w++) {
    let worldLore = 0;
    for (const st of getWorldStages(w)) {
      worldLore += st.loreStones?.length ?? 0;
    }
    assert.equal(worldLore, 4, `World ${w} must contain 4 Lore Stones`);
    loreCount += worldLore;
  }
  assert.equal(loreCount, 16);
});

import {
  BOSS_RUSH_GAUNTLET,
  evaluateStageMedals,
  getStageParTime,
  isCloakUnlocked,
} from './cloaks';
import {
  applyBossRushResult,
  computeMedalCounts,
  encodeSaveBase64,
  exportSavePayload,
  importSaveData,
} from '../utils/storage';

test('Pass 3 combat polish: 1.2s i-frames, boss intro banner, arena camera lock, and bestiary kills', () => {
  const stage18 = getStage(1, 8)!;
  const sim = new GameSimulation(stage18, DIFFICULTIES.normal);
  assert.equal(sim.player.invulnTimer, 0);

  // Taking damage grants 1.2s invincibility frames and blocks immediate second hit
  sim.damagePlayer(1, false);
  assert.equal(sim.hearts, 2);
  assert.equal(sim.player.invulnTimer, 1.2);
  sim.damagePlayer(1, false);
  assert.equal(sim.hearts, 2, 'i-frames prevent multi-hit drain in one instant');

  // Main boss (Stage 1-8) triggers 1.6s boss intro banner on spawn and smoothly locks camera
  const b = sim.boss!;
  assert.equal(b.activated, true);
  assert.ok(sim.bossIntroBanner, 'Boss intro banner appears on main boss entry');
  assert.equal(sim.bossIntroBanner?.nameAr, 'حارس المكعبات');
  assert.equal(sim.bossIntroTimer, 1.6);

  // Camera converges toward arena center while boss fight is active
  const expectedCamX = Math.max(
    0,
    Math.min(stage18.width - 1280, (b.arenaMinX + b.arenaMaxX) * 0.5 - 640)
  );
  for (let i = 0; i < 60; i++) {
    sim.stepFrame(1 / 60, idleInput(), 1280, 720);
  }
  assert.ok(Math.abs(sim.cameraX - expectedCamX) < 12, 'Camera locks smoothly to boss arena');

  // Advance past 1.6s total -> intro banner clears
  for (let i = 0; i < 50; i++) {
    sim.stepFrame(1 / 60, idleInput(), 1280, 720);
  }
  assert.equal(sim.bossIntroBanner, null, 'Boss intro banner disappears after 1.6s');

  // Defeating boss increments defeatedEntities bestiary counter
  b.hp = 1;
  b.state = 'stunned';
  b.stateTimer = 2.0;
  sim.player.x = b.x + 12;
  sim.player.y = b.y - sim.player.h + 4;
  sim.player.vy = 200;
  sim.stepSimulation(1 / 60, idleInput());
  assert.equal(b.state, 'defeated');
  assert.equal(sim.defeatedEntities['cube_warden'], 1);

  // Mini-boss (Stage 1-4) activates banner upon entering arena
  const miniSim = new GameSimulation(getStage(1, 4)!, DIFFICULTIES.normal);
  assert.equal(miniSim.boss!.activated, false);
  assert.equal(miniSim.bossIntroBanner, null);
  miniSim.player.x = miniSim.boss!.arenaMinX + 40;
  miniSim.player.y = miniSim.boss!.floorY - miniSim.player.h;
  miniSim.stepFrame(1 / 60, idleInput(), 1280, 720);
  assert.equal(miniSim.boss!.activated, true);
  assert.equal(miniSim.getHudSnapshot().bossIntroBanner?.nameAr, 'المُدرّع الشائك');
});

test('Pass 3 mastery medals, 5 cloak unlocks, Boss Rush gauntlet, and save backup import/export', () => {
  const par11 = getStageParTime(1, 1);
  assert.deepEqual(evaluateStageMedals(1, 1, par11 - 5, 0), {
    noDamage: true,
    speedrun: true,
    parTime: par11,
  });
  assert.deepEqual(evaluateStageMedals(1, 1, par11 + 10, 1), {
    noDamage: false,
    speedrun: false,
    parTime: par11,
  });

  let prog = createDefaultProgress();
  assert.equal(isCloakUnlocked(prog, 'emerald'), true);
  assert.equal(isCloakUnlocked(prog, 'crimson'), false);
  assert.equal(isCloakUnlocked(prog, 'ink_blue'), false);
  assert.equal(isCloakUnlocked(prog, 'purple_particle'), false);
  assert.equal(isCloakUnlocked(prog, 'solar_prism'), false);

  prog = applyStageVictory(prog, 1, 1, 3, false, undefined, {
    elapsedTime: 22.4,
    damageTaken: 0,
    defeatedEntities: { glitch_cube: 2 },
  });
  assert.equal(prog.noDamageMedals?.['1-1'], true);
  assert.equal(prog.speedMedals?.['1-1'], true);
  assert.equal(prog.bestStageTimes?.['1-1'], 22.4);
  assert.equal(prog.defeatedBestiary?.['glitch_cube'], 2);
  assert.deepEqual(computeMedalCounts(prog), { noDamage: 1, speedrun: 1 });

  // World unlocks for crimson, ink_blue, purple_particle, solar_prism
  prog = applyStageVictory(prog, 2, 8, 3, false, 'rafif');
  assert.equal(isCloakUnlocked(prog, 'crimson'), true);
  prog = applyStageVictory(prog, 3, 8, 3, false, 'mero');
  assert.equal(isCloakUnlocked(prog, 'ink_blue'), true);
  prog = applyStageVictory(prog, 4, 8, 3, true, 'rewrite');
  assert.equal(isCloakUnlocked(prog, 'purple_particle'), true);
  assert.equal(isCloakUnlocked(prog, 'solar_prism'), true);

  // Boss Rush gauntlet & 4-spirit awakened cycling
  assert.equal(BOSS_RUSH_GAUNTLET.length, 8);
  const rushSim = new GameSimulation(getStage(1, 4)!, DIFFICULTIES.normal, {
    isBossRush: true,
    startAwakened: true,
    equippedCloak: 'solar_prism',
    performanceMode: 'balanced',
  });
  assert.equal(rushSim.activeCompanion, 'rewrite');
  assert.equal(rushSim.allowCompanionSwitch, true);
  const sw = idleInput();
  sw.switchCompanionPressed = true;
  rushSim.stepSimulation(1 / 60, sw);
  assert.equal(rushSim.activeCompanion, 'miv');
  rushSim.stepSimulation(1 / 60, sw);
  assert.equal(rushSim.activeCompanion, 'rafif');
  rushSim.stepSimulation(1 / 60, sw);
  assert.equal(rushSim.activeCompanion, 'mero');
  rushSim.stepSimulation(1 / 60, sw);
  assert.equal(rushSim.activeCompanion, 'rewrite');

  prog = applyBossRushResult(prog, true, 8, 145.67, { king_null: 1 });
  assert.equal(prog.bossRushBestTime, 145.67);
  assert.equal(prog.bossRushHighest, 8);
  assert.equal(prog.defeatedBestiary?.['king_null'], 1);

  // Backup Export & Import (both JSON & Base64) plus invalid input rejection
  const jsonBackup = exportSavePayload(prog);
  const resJson = importSaveData(jsonBackup);
  assert.equal(resJson.ok, true);
  if (resJson.ok) {
    assert.equal(resJson.progress.bossRushBestTime, 145.67);
    assert.equal(resJson.progress.noDamageMedals?.['1-1'], true);
  }

  const b64Backup = encodeSaveBase64(prog);
  const resB64 = importSaveData(b64Backup);
  assert.equal(resB64.ok, true);
  if (resB64.ok) {
    assert.equal(resB64.progress.clearedStages['4-8'], true);
  }

  assert.equal(importSaveData('not-valid-save-!@#').ok, false);
  assert.equal(importSaveData('{"app":"other-game"}').ok, false);
});

