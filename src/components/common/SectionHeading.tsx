import React from 'react';

interface SectionHeadingProps {
  subHeading: string;
  heading: string;
}

export default function SectionHeading({
  subHeading,
  heading,
}: SectionHeadingProps) {
  return (
    <div className="section-heading">
      <p className="section-heading-label">{subHeading}</p>
      <h2 className="section-heading-title">{heading}</h2>
    </div>
  );
}
