import '../styles/PartStepper.css';

interface PartStepperProps {
  ownedCount: number;
  requiredCount: number;
  onChange: (nextQuantity: number) => void;
}

export function PartStepper({
  ownedCount,
  requiredCount,
  onChange,
}: PartStepperProps) {
  return (
    <div className="part-stepper">
      <button
        type="button"
        className="stepper-btn"
        disabled={ownedCount <= 0}
        onClick={() => onChange(ownedCount - 1)}
      >
        −
      </button>
      <span className="stepper-count">
        {ownedCount}/{requiredCount}
      </span>
      <button
        type="button"
        className="stepper-btn"
        disabled={ownedCount >= requiredCount}
        onClick={() => onChange(ownedCount + 1)}
      >
        +
      </button>
    </div>
  );
}
