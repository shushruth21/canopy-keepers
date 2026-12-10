import { useEffect, useRef, useState } from 'react';
import {
  RAPID_RANGER_QUESTIONS,
  RECOVERY_QUESTIONS,
  WOODLAND_ZONES_BY_ID,
} from '../../preview/guardianPreviewData';
import { useGuardianPreviewStore } from '../../preview/guardianPreviewStore';
import { useDialogAccessibility } from '../hooks/useDialogAccessibility';

/**
 * 3-Question Rapid Ranger Challenge:
 * - Score >= 2/3: protects asset, awards +50 Treelings, logs defense in Discoveries.
 * - Score < 2/3: creates a recoverable stolen-animal or stolen-tree case (zero permanent loss).
 */
export function RapidRangerChallengeModal({
  isOpen,
  onClose,
}: {
  readonly isOpen: boolean;
  readonly onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);

  const activeAlert = useGuardianPreviewStore((s) => s.activeAlert);
  const resolveRangerChallenge = useGuardianPreviewStore((s) => s.resolveRangerChallenge);

  useEffect(() => {
    if (isOpen) {
      setQuestionIndex(0);
      setSelectedChoice(null);
      setCorrectCount(0);
    }
  }, [isOpen]);

  useDialogAccessibility(isOpen, dialogRef, closeRef, onClose);
  if (!isOpen) return null;

  const current = RAPID_RANGER_QUESTIONS[questionIndex];
  if (!current) return null;

  const isAnswered = selectedChoice !== null;
  const isCorrect = selectedChoice === current.correctIndex;
  const isLast = questionIndex >= RAPID_RANGER_QUESTIONS.length - 1;
  const zoneName = activeAlert
    ? WOODLAND_ZONES_BY_ID[activeAlert.zoneId].name
    : 'Whispering Woods';
  const threatLabel =
    activeAlert?.threatKind === 'illegal_logger' ? 'Illegal Logger' : 'Poacher';

  const handleChoose = (idx: number) => {
    if (isAnswered) return;
    setSelectedChoice(idx);
    if (idx === current.correctIndex) {
      setCorrectCount((prev) => prev + 1);
    }
  };

  const handleNext = () => {
    if (!isAnswered) return;
    if (!isLast) {
      setQuestionIndex((prev) => prev + 1);
      setSelectedChoice(null);
      return;
    }
    resolveRangerChallenge(correctCount);
  };

  return (
    <div className="modal-backdrop gp-modal-backdrop">
      <div
        ref={dialogRef}
        className="modal-card gp-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gp-ranger-title"
        data-testid="gp-ranger-modal"
      >
        <div className="modal-header">
          <div>
            <span className="phase-badge">
              Ranger Alert • {threatLabel} in {zoneName} ({questionIndex + 1}/3)
            </span>
            <h2 id="gp-ranger-title" className="modal-title">
              Protect {activeAlert?.targetName ?? 'Whispering Woods'}!
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
          >
            Pause
          </button>
        </div>

        <div className="modal-summary-strip tabular-nums">
          <span>
            Goal: <strong>Score 2 / 3 or higher</strong>
          </span>
          <span>
            Score: <strong>{correctCount} correct</strong> • Reward: <strong>+50T</strong>
          </span>
        </div>

        <h3 className="trivia-prompt">{current.prompt}</h3>

        <div className="trivia-choices">
          {current.choices.map((choice, idx) => {
            let stateClass = '';
            let marker = '';
            if (isAnswered) {
              if (idx === current.correctIndex) {
                stateClass = 'trivia-choice-correct';
                marker = '✓ Correct';
              } else if (idx === selectedChoice) {
                stateClass = 'trivia-choice-incorrect';
                marker = '✕ Your choice';
              }
            }

            return (
              <button
                key={choice}
                type="button"
                disabled={isAnswered}
                className={`btn trivia-choice-btn ${stateClass}`}
                data-testid={`gp-ranger-choice-${idx}`}
                onClick={() => handleChoose(idx)}
              >
                <span className="choice-letter">{idx + 1}</span>
                <span className="choice-text">{choice}</span>
                {marker && <span className="choice-marker">{marker}</span>}
              </button>
            );
          })}
        </div>

        {isAnswered && (
          <div
            className={`trivia-explanation-card ${
              isCorrect ? 'explanation-correct' : 'explanation-incorrect'
            }`}
            role="status"
            aria-live="polite"
          >
            <p className="explanation-verdict">
              {isCorrect ? '✓ Smart ranger thinking!' : '✕ Helpful conservation tip!'}
            </p>
            <p className="explanation-body">{current.explanation}</p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleNext}
              data-testid="gp-ranger-next-btn"
            >
              {isLast ? 'Finish Rapid Ranger Challenge' : 'Next Question'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * 5-Question Recovery Challenge:
 * - Score >= 3/5: safely returns the stolen animal or special tree to Whispering Woods.
 * - Score < 3/5: encouraging retry anytime; player progress is never permanently lost.
 */
export function RecoveryChallengeModal({
  isOpen,
  onClose,
}: {
  readonly isOpen: boolean;
  readonly onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);

  const stolenCases = useGuardianPreviewStore((s) => s.stolenCases);
  const activeRecoveryCaseId = useGuardianPreviewStore((s) => s.activeRecoveryCaseId);
  const resolveRecoveryChallenge = useGuardianPreviewStore(
    (s) => s.resolveRecoveryChallenge,
  );

  useEffect(() => {
    if (isOpen) {
      setQuestionIndex(0);
      setSelectedChoice(null);
      setCorrectCount(0);
    }
  }, [isOpen, activeRecoveryCaseId]);

  useDialogAccessibility(isOpen, dialogRef, closeRef, onClose);
  if (!isOpen) return null;

  const activeCase =
    stolenCases.find((c) => c.id === activeRecoveryCaseId && c.status === 'open') ??
    stolenCases.find((c) => c.status === 'open');
  if (!activeCase) return null;

  const current = RECOVERY_QUESTIONS[questionIndex];
  if (!current) return null;

  const isAnswered = selectedChoice !== null;
  const isCorrect = selectedChoice === current.correctIndex;
  const isLast = questionIndex >= RECOVERY_QUESTIONS.length - 1;
  const zoneName = WOODLAND_ZONES_BY_ID[activeCase.zoneId].name;

  const handleChoose = (idx: number) => {
    if (isAnswered) return;
    setSelectedChoice(idx);
    if (idx === current.correctIndex) {
      setCorrectCount((prev) => prev + 1);
    }
  };

  const handleNext = () => {
    if (!isAnswered) return;
    if (!isLast) {
      setQuestionIndex((prev) => prev + 1);
      setSelectedChoice(null);
      return;
    }
    resolveRecoveryChallenge(activeCase.id, correctCount);
  };

  return (
    <div
      className="modal-backdrop gp-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="modal-card gp-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gp-recovery-title"
        data-testid="gp-recovery-modal"
      >
        <div className="modal-header">
          <div>
            <span className="phase-badge">
              Recovery Challenge ({questionIndex + 1}/5) • {zoneName}
            </span>
            <h2 id="gp-recovery-title" className="modal-title">
              Bring {activeCase.assetName} Safely Home
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
          >
            Close
          </button>
        </div>

        <div className="modal-summary-strip tabular-nums">
          <span>
            Goal: <strong>Score 3 / 5 or higher</strong> (No progress is ever lost)
          </span>
          <span>
            Current Score:{' '}
            <strong>
              {correctCount} / {questionIndex + (isAnswered ? 1 : 0)}
            </strong>
          </span>
        </div>

        <h3 className="trivia-prompt">{current.prompt}</h3>

        <div className="trivia-choices">
          {current.choices.map((choice, idx) => {
            let stateClass = '';
            let marker = '';
            if (isAnswered) {
              if (idx === current.correctIndex) {
                stateClass = 'trivia-choice-correct';
                marker = '✓ Correct';
              } else if (idx === selectedChoice) {
                stateClass = 'trivia-choice-incorrect';
                marker = '✕ Your choice';
              }
            }

            return (
              <button
                key={choice}
                type="button"
                disabled={isAnswered}
                className={`btn trivia-choice-btn ${stateClass}`}
                data-testid={`gp-recovery-choice-${idx}`}
                onClick={() => handleChoose(idx)}
              >
                <span className="choice-letter">{idx + 1}</span>
                <span className="choice-text">{choice}</span>
                {marker && <span className="choice-marker">{marker}</span>}
              </button>
            );
          })}
        </div>

        {isAnswered && (
          <div
            className={`trivia-explanation-card ${
              isCorrect ? 'explanation-correct' : 'explanation-incorrect'
            }`}
            role="status"
            aria-live="polite"
          >
            <p className="explanation-verdict">
              {isCorrect
                ? '✓ Trail clue solved!'
                : '✕ Good conservation clue to remember!'}
            </p>
            <p className="explanation-body">{current.explanation}</p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleNext}
              data-testid="gp-recovery-next-btn"
            >
              {isLast ? 'Complete 5-Question Recovery' : 'Next Recovery Question'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
