"use client";

import React from "react";

interface BrandLogoProps {
  className?: string;
  alt?: string;
}

export function BrandLogo({
  className = "h-20 sm:h-24 w-auto",
  alt = "شعار مدارس الإبداع في التطوير",
}: BrandLogoProps) {
  return (
    <img
      src="/logo.png"
      alt={alt}
      className={`${className} object-contain`}
    />
  );
}
