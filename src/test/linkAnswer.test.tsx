import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Index from '@/pages/Index';
import { answerLabel, applyLinkAnswer, readLinkAnswer, withoutLinkAnswer } from '@/lib/linkAnswer';
import { generatePlan } from '@/lib/planGenerator';
import { loadProfile, saveProfile } from '@/lib/profileStore';
import { quizSteps, QuizAnswers } from '@/lib/quizData';

// These tests walk through several animated screens.
vi.setConfig({ testTimeout: 30_000 });

const blank: QuizAnswers = { lifeStage: '', weight: '', bodyCondition: 0, concern: '', activityLevel: '', environment: [] };
const saved: QuizAnswers = { lifeStage: 'adult', weight: '20-28', bodyCondition: 5, health: 'none', concern: 'diet', activityLevel: 'moderate', environment: ['house'] };

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))));
  vi.spyOn(console, 'error').mockImplementation(() => {});
  window.scrollTo = (() => {}) as typeof window.scrollTo;
});
afterEach(() => { localStorage.clear(); window.history.replaceState(null, '', '/'); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const openAt = async (address: string) => {
  window.history.replaceState(null, '', address);
  await act(async () => { render(<Index />); });
};
const press = async (name: string | RegExp) => {
  const button = await screen.findByRole('button', { name }, { timeout: 4000 });
  await act(async () => { fireEvent.click(button); });
};

describe('reading the link', () => {
  it('knows every single-tap answer of the quiz by its own name', () => {
    for (const question of ['lifeStage', 'concern', 'activityLevel', 'environment'] as const) {
      for (const { value, label } of quizSteps.find((s) => s.id === question)!.options) {
        const link = readLinkAnswer(`?${question}=${value}`);
        expect(link).toEqual({ question, value });
        expect(answerLabel(question, applyLinkAnswer(blank, link!))).toBe(label);
      }
    }
  });

  it('accepts ?worry= and the word weight for "Diet & Weight"', () => {
    expect(readLinkAnswer('?worry=breathing')).toEqual({ question: 'concern', value: 'breathing' });
    expect(readLinkAnswer('?worry=weight')).toEqual({ question: 'concern', value: 'diet' });
  });

  it('ignores what the quiz does not know, and never reads weight, age, health or an email', () => {
    for (const q of ['', '?worry=', '?worry=cancer', '?worry=%3Cscript%3E', '?concern=__proto__', '?weight=20-28', '?weightKg=12', '?ageWeeks=9', '?bodyCondition=9', '?health=medical', '?email=a%40b.c', '?constructor=x', '?utm_source=x']) {
      expect(readLinkAnswer(q), q).toBeNull();
    }
  });

  it('uses the first known answer only and keeps campaign tags in the address', () => {
    expect(readLinkAnswer('?worry=nonsense&lifeStage=puppy&worry=skin')).toEqual({ question: 'lifeStage', value: 'puppy' });
    expect(withoutLinkAnswer('?worry=skin&utm_source=frenchyfab&lifeStage=puppy')).toBe('?utm_source=frenchyfab');
    expect(withoutLinkAnswer('?worry=skin')).toBe('');
  });
});

describe('opening the app through a link', () => {
  it('opens the quiz with the answer chosen, skips that question, and lets the visitor change it', async () => {
    await openAt('/?worry=breathing&utm_source=x');
    expect(screen.getByText('Question 1 of 5')).toBeInTheDocument();
    expect(screen.getByText('Main worry: Breathing')).toBeInTheDocument();
    expect(window.location.search).toBe('?utm_source=x');

    await press(/Adult/);
    await press('Next');
    expect(await screen.findByText('Question 3 of 5')).toBeInTheDocument();

    await press('Change');
    expect(await screen.findByText('Question 2 of 5')).toBeInTheDocument();
    await press(/Leash Training/);
    await press('Done, go back');
    expect(await screen.findByText('Question 3 of 5')).toBeInTheDocument();
    expect(screen.getByText('Main worry: Leash Training')).toBeInTheDocument();
    expect(loadProfile().answers?.concern).toBe('pulling');
  });

  it('starts at the next question when the link answers the first one', async () => {
    await openAt('/?lifeStage=puppy');
    expect(screen.getByText('Question 2 of 5')).toBeInTheDocument();
    expect(screen.getByText('Life stage: Puppy')).toBeInTheDocument();
  });

  it('ticks a home answer but still asks the question, because more than one can fit', async () => {
    saveProfile({ answers: { ...saved, environment: [] }, plan: [], screen: 'quiz', step: 3 });
    await openAt('/?environment=hot');
    await press('Next');
    expect(await screen.findByText('Question 5 of 5')).toBeInTheDocument();
    expect(loadProfile().answers?.environment).toEqual(['hot']);
  });

  it('asks the weight again when a changed life stage cleared it, also through Back', async () => {
    saveProfile({ answers: { ...saved, environment: [] }, plan: [], screen: 'quiz', step: 4 });
    await openAt('/?lifeStage=adult');
    expect(screen.getByText('Question 5 of 5')).toBeInTheDocument();
    await press('Change');
    await press(/Senior/);
    await press('Back');
    expect(await screen.findByText('Question 3 of 5')).toBeInTheDocument();
  });

  it.each(['/', '/?worry=nonsense', '/?utm_source=x'])('shows the normal first page for %s', async (address) => {
    await openAt(address);
    expect(screen.queryByText(/Question 1 of 5/)).toBeNull();
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
  });
});

describe('a visitor who already has a plan', () => {
  const withPlan = () => saveProfile({ answers: saved, plan: generatePlan(saved), screen: 'results', step: 4 });

  it('changes nothing until the visitor says so', async () => {
    withPlan();
    await openAt('/?worry=breathing');
    expect(screen.getByText(/Your saved plan puts Diet & Weight first/)).toBeInTheDocument();
    expect(loadProfile().answers?.concern).toBe('diet');

    await press('Keep my plan');
    expect(screen.queryByText(/Your saved plan puts/)).toBeNull();
    expect(loadProfile().answers?.concern).toBe('diet');
  });

  it('puts the new worry first on request and keeps the other answers', async () => {
    withPlan();
    await openAt('/?worry=breathing');
    await press('Put Breathing first');
    expect(loadProfile().answers).toMatchObject({ ...saved, concern: 'breathing' });
  });

  it('asks a new quiz for another life stage', async () => {
    withPlan();
    await openAt('/?lifeStage=puppy');
    await press('Start a new plan: Puppy');
    expect(await screen.findByText('Question 2 of 5')).toBeInTheDocument();
    expect(loadProfile().answers).toMatchObject({ lifeStage: 'puppy', weight: '', concern: '' });
  });

  it('says nothing when the saved plan already has that answer', async () => {
    withPlan();
    await openAt('/?worry=weight');
    expect(screen.queryByText(/Your saved plan/)).toBeNull();
    expect(window.location.search).toBe('');
  });
});
