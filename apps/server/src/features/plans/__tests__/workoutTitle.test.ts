import { describe, it, expect } from 'vitest';
import { displayWorkoutTitle } from '../workoutTitle';

describe('displayWorkoutTitle (workouts are never numbered — Dec 22)', () => {
  it('turns the old numbered / ordinal default names into the letter of their place', () => {
    expect(displayWorkoutTitle('אימון 1')).toBe('A');
    expect(displayWorkoutTitle('אימון 3')).toBe('C');
    expect(displayWorkoutTitle('Workout 2')).toBe('B');
    expect(displayWorkoutTitle('workout #4')).toBe('D');
    expect(displayWorkoutTitle('אימון ראשון')).toBe('A');
    expect(displayWorkoutTitle('אימון שני')).toBe('B');
    expect(displayWorkoutTitle('האימון השלישי')).toBe('C');
    expect(displayWorkoutTitle('First workout')).toBe('A');
  });

  it('keeps every real name as written', () => {
    for (const title of ['רגליים וישבן', 'Lower Body', 'פילאטיס בסטודיו', 'אימון רגליים', 'Workout A', 'A', 'Upper 2x']) {
      expect(displayWorkoutTitle(title)).toBe(title);
    }
  });
});
