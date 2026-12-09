import React from "react";

interface StarRatingProps {
  value: number;
  onChange?: (rating: number) => void;
  size?: number;
  readOnly?: boolean;
}

export function StarRating({ value, onChange, size = 18, readOnly = false }: StarRatingProps) {
  return (
    <div className="inline-flex items-center gap-1" role="group" aria-label={`Đánh giá ${value} trên 5 sao`}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= value;
        if (readOnly) {
          return (
            <svg key={star} width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="m12 2.5 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.5Z"
                fill={filled ? "#F59E0B" : "#E2E8F0"}
                stroke={filled ? "#D97706" : "#CBD5E1"}
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
          );
        }
        return (
          <button
            key={star}
            type="button"
            onClick={() => onChange?.(star)}
            aria-label={`Chấm ${star} sao`}
            className="cursor-pointer transition-transform hover:scale-110"
          >
            <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="m12 2.5 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.5Z"
                fill={filled ? "#F59E0B" : "#F1F5F9"}
                stroke={filled ? "#D97706" : "#CBD5E1"}
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        );
      })}
    </div>
  );
}
