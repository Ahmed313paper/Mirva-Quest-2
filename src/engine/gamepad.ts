export interface GamepadPollResult {
  connected: boolean;
  justConnected: boolean;
  activeInput: boolean;
  left: boolean;
  right: boolean;
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  abilityJustPressed: boolean;
  switchCompanionJustPressed: boolean;
  pauseJustPressed: boolean;
}

export interface GamepadTrackerState {
  prevConnected: boolean;
  prevJump: boolean;
  prevAbility: boolean;
  prevSwitch: boolean;
  prevPause: boolean;
}

export function createGamepadTrackerState(): GamepadTrackerState {
  return {
    prevConnected: false,
    prevJump: false,
    prevAbility: false,
    prevSwitch: false,
    prevPause: false,
  };
}

const DEADZONE = 0.25;

export function pollGamepad(tracker: GamepadTrackerState): GamepadPollResult {
  const result: GamepadPollResult = {
    connected: false,
    justConnected: false,
    activeInput: false,
    left: false,
    right: false,
    jumpHeld: false,
    jumpJustPressed: false,
    abilityJustPressed: false,
    switchCompanionJustPressed: false,
    pauseJustPressed: false,
  };

  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
    return result;
  }

  let pads: (Gamepad | null)[] = [];
  try {
    pads = Array.from(navigator.getGamepads() ?? []);
  } catch {
    return result;
  }

  const gp = pads.find((p): p is Gamepad => Boolean(p && p.connected));
  if (!gp) {
    tracker.prevConnected = false;
    tracker.prevJump = false;
    tracker.prevAbility = false;
    tracker.prevSwitch = false;
    tracker.prevPause = false;
    return result;
  }

  result.connected = true;
  if (!tracker.prevConnected) {
    result.justConnected = true;
  }
  tracker.prevConnected = true;

  const axisX = gp.axes[0] ?? 0;
  const dpadLeft = Boolean(gp.buttons[14]?.pressed);
  const dpadRight = Boolean(gp.buttons[15]?.pressed);

  result.left = axisX < -DEADZONE || dpadLeft;
  result.right = axisX > DEADZONE || dpadRight;

  // A / Cross (0) or D-Pad Up (12)
  const jumpDown = Boolean(gp.buttons[0]?.pressed || gp.buttons[12]?.pressed);
  // B / Circle (1) or RB / R1 (5)
  const abilityDown = Boolean(gp.buttons[1]?.pressed || gp.buttons[5]?.pressed);
  // Y / Triangle (3) or LB / L1 (4)
  const switchDown = Boolean(gp.buttons[3]?.pressed || gp.buttons[4]?.pressed);
  // Start / Options (9)
  const pauseDown = Boolean(gp.buttons[9]?.pressed);

  result.jumpHeld = jumpDown;
  result.jumpJustPressed = jumpDown && !tracker.prevJump;
  result.abilityJustPressed = abilityDown && !tracker.prevAbility;
  result.switchCompanionJustPressed = switchDown && !tracker.prevSwitch;
  result.pauseJustPressed = pauseDown && !tracker.prevPause;

  tracker.prevJump = jumpDown;
  tracker.prevAbility = abilityDown;
  tracker.prevSwitch = switchDown;
  tracker.prevPause = pauseDown;

  result.activeInput =
    result.left ||
    result.right ||
    jumpDown ||
    abilityDown ||
    switchDown ||
    pauseDown;

  return result;
}
