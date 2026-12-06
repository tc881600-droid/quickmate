import React from 'react';

interface BrandLogoProps {
  size?: number;
  className?: string;
}

/**
 * Architectural cylindrical mark: two stacked geometric cylinders
 * rendered with crisp 1.5px strokes and Signal Vermilion cap.
 */
export function BrandLogo({ size = 28, className = '' }: BrandLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {/* Base cylindrical body */}
      <path
        d="M5 14V24C5 26.7614 9.92487 29 16 29C22.0751 29 27 26.7614 27 24V14"
        className="fill-[#0A0A0A] dark:fill-[#F4F4F0] stroke-[#0A0A0A] dark:stroke-[#F4F4F0]"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      {/* Mid cylindrical ring */}
      <ellipse
        cx="16"
        cy="14"
        rx="11"
        ry="4.5"
        className="fill-[#F5F4F0] dark:fill-[#0B0B0C] stroke-[#0A0A0A] dark:stroke-[#F4F4F0]"
        strokeWidth="1.75"
      />
      {/* Upper vermilion cylinder stem */}
      <path
        d="M8.5 7.5V13.5C8.5 15.433 11.8579 17 16 17C20.1421 17 23.5 15.433 23.5 13.5V7.5"
        fill="#FF3B1D"
        className="stroke-[#0A0A0A] dark:stroke-[#F4F4F0]"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      {/* Top cylinder cap */}
      <ellipse
        cx="16"
        cy="7.5"
        rx="7.5"
        ry="3.5"
        fill="#FF6B52"
        className="stroke-[#0A0A0A] dark:stroke-[#F4F4F0]"
        strokeWidth="1.75"
      />
    </svg>
  );
}
