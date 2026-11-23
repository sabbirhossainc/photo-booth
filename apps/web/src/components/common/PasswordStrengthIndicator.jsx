const LABELS = ["", "Weak", "Fair", "Good", "Strong", "Very strong"];
const COLORS = ["", "bg-danger", "bg-orange-500", "bg-yellow-500", "bg-green-500", "bg-green-600"];

/** Strength meter for a new password. `strength` is 0 to 5 (see helpers/getPasswordStrength). */
const PasswordStrengthIndicator = ({ strength }) => {
  if (!strength) return null;
  return (
    <div className="mt-2" aria-live="polite">
      <div className="flex h-1 gap-1" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((step) => (
          <div key={step} className={`password-strength flex-1 ${strength >= step ? COLORS[strength] : "bg-surface-2"}`} />
        ))}
      </div>
      <p className="mt-1 text-xs text-muted">Password strength: {LABELS[strength]}</p>
    </div>
  );
};

export default PasswordStrengthIndicator;
