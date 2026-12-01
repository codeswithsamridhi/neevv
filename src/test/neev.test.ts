import { describe, it, expect, beforeEach } from 'vitest';
import { useNeevStore } from '@/store/useNeevStore';

describe('Neev Store & Road Timeline Stage Gating', () => {
  beforeEach(() => {
    useNeevStore.getState().logout();
  });

  it('starts at login checkpoint with ₹599 hardcoded unlock fee', () => {
    const state = useNeevStore.getState();
    expect(state.activeStep).toBe('login');
    expect(state.unlockFeeInr).toBe(599);
    expect(state.canAccessStep('phase1')).toBe(false);
    expect(state.canAccessStep('phase2')).toBe(false);
  });

  it('unlocks phase1 upon login and requires ticking phase1 before ₹599 unlock', () => {
    useNeevStore.getState().setUser({
      id: 'u1',
      email: 'a@neev.in',
      name: 'Founder',
      isPro: false,
      token: 'tok',
    });
    const afterLogin = useNeevStore.getState();
    expect(afterLogin.activeStep).toBe('phase1');
    expect(afterLogin.canAccessStep('phase1')).toBe(true);
    expect(afterLogin.canAccessStep('unlock')).toBe(false);

    afterLogin.tickStep('phase1', true);
    expect(useNeevStore.getState().canAccessStep('unlock')).toBe(true);
  });

  it('unlocks phases 2+ sequentially after ₹599 pass is activated', () => {
    useNeevStore.getState().setUser({
      id: 'u1',
      email: 'a@neev.in',
      name: 'Founder',
      isPro: false,
      token: 'tok',
    });
    useNeevStore.getState().tickStep('phase1', true);
    useNeevStore.getState().unlockProLifetime();

    const state = useNeevStore.getState();
    expect(state.tickedSteps.unlock).toBe(true);
    expect(state.activeStep).toBe('founder');
    expect(state.founderTab).toBe('dashboard');
    expect(state.canAccessStep('founder')).toBe(true);
    expect(state.canAccessStep('phase2')).toBe(true);
    expect(state.canAccessStep('phase3')).toBe(true);
  });
});
