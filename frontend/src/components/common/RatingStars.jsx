import { useState } from 'react';

export default function RatingStars({ value = 0, onChange, disabled = false, showNumber = true }) {
  const [hovered, setHovered] = useState(0);
  const interactive = typeof onChange === 'function' && !disabled;
  const displayValue = interactive && hovered > 0 ? hovered : Number(value || 0);

  return (
    <div className="stars-row">
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Math.round(displayValue);
        return (
          <button
            key={star}
            type="button"
            className={`star-btn ${filled ? 'filled' : ''} ${interactive ? 'interactive' : ''}`}
            disabled={!interactive}
            onMouseEnter={() => interactive && setHovered(star)}
            onMouseLeave={() => interactive && setHovered(0)}
            onClick={() => interactive && onChange(star)}
            aria-label={`Rate ${star} out of 5`}
          >
            ★
          </button>
        );
      })}
      {showNumber && (
        <span className="rating-value">
          {Number(value) > 0 ? Number(value).toFixed(1) : 'No ratings'}
        </span>
      )}
    </div>
  );
}
