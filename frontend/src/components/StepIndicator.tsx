'use client';

import type { WizardStep } from '@/types';

/** Step metadata for the wizard indicator */
interface StepInfo {
  key: WizardStep;
  label: string;
  icon: React.ReactNode;
}

/** Props for StepIndicator */
interface StepIndicatorProps {
  /** The currently active step */
  currentStep: WizardStep;
  /** Array of steps that have been completed */
  completedSteps: WizardStep[];
}

const steps: StepInfo[] = [
  {
    key: 'upload',
    label: 'Upload',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="17 8 12 3 7 8" />
        <line x1="12" y1="3" x2="12" y2="15" />
      </svg>
    ),
  },
  {
    key: 'preview',
    label: 'Preview',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    ),
  },
  {
    key: 'processing',
    label: 'Processing',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
      </svg>
    ),
  },
  {
    key: 'results',
    label: 'Results',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
        <polyline points="22 4 12 14.01 9 11.01" />
      </svg>
    ),
  },
];

const CheckIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

/**
 * Horizontal step indicator for the 4-step wizard flow.
 * Shows current step with gradient highlight, completed steps with green checkmarks,
 * and upcoming steps as muted. Connected by animated lines.
 */
export default function StepIndicator({ currentStep, completedSteps }: StepIndicatorProps) {
  const currentIndex = steps.findIndex((s) => s.key === currentStep);

  const getStepState = (step: WizardStep): 'completed' | 'current' | 'upcoming' => {
    if (completedSteps.includes(step)) return 'completed';
    if (step === currentStep) return 'current';
    return 'upcoming';
  };

  return (
    <nav id="step-indicator" className="w-full" aria-label="Import wizard progress">
      <ol className="flex items-center justify-between gap-0">
        {steps.map((step, index) => {
          const state = getStepState(step.key);
          return (
            <li key={step.key} className="flex items-center flex-1 last:flex-none">
              {/* Step Circle + Label */}
              <div className="flex flex-col items-center gap-2">
                <div
                  id={`step-${step.key}`}
                  className={`
                    flex h-10 w-10 items-center justify-center rounded-full transition-all duration-500
                    ${state === 'completed'
                      ? 'bg-emerald-500/20 text-emerald-400 border-2 border-emerald-500/50'
                      : state === 'current'
                        ? 'bg-gradient-to-br from-indigo-500 to-violet-500 text-white shadow-lg shadow-indigo-500/30'
                        : 'bg-white/5 text-muted-foreground border border-white/10'
                    }
                  `}
                >
                  {state === 'completed' ? <CheckIcon /> : step.icon}
                </div>
                <span
                  className={`
                    text-xs font-medium transition-colors duration-300 hidden sm:block
                    ${state === 'completed'
                      ? 'text-emerald-400'
                      : state === 'current'
                        ? 'text-white'
                        : 'text-muted-foreground'
                    }
                  `}
                >
                  {step.label}
                </span>
              </div>

              {/* Connector Line */}
              {index < steps.length - 1 && (
                <div className="flex-1 mx-2 sm:mx-4 h-0.5 rounded-full bg-white/10 relative overflow-hidden">
                  <div
                    className="absolute inset-y-0 left-0 bg-gradient-to-r from-indigo-500 to-violet-500 rounded-full transition-all duration-700 ease-out"
                    style={{
                      width: index < currentIndex || completedSteps.includes(steps[index + 1]?.key) ? '100%' : '0%',
                    }}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
