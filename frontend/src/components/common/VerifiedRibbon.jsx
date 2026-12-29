import React from 'react';
import { Award, CheckCircle2 } from 'lucide-react';

export const VerifiedRibbon = ({ text = "Verified", size = "sm", variant = "default" }) => {
  const isLarge = size === "lg";

  return (
    <span className={`inline-flex items-center gap-1 font-semibold rounded-full border transition-all ${
      variant === "field"
        ? "bg-emerald-50 text-emerald-700 border-emerald-300"
        : "bg-blue-50 text-[#1D4ED8] border-blue-200"
    } ${isLarge ? "px-3 py-1 text-xs" : "px-2 py-0.5 text-[11px]"}`}>
      <Award className={`${isLarge ? "w-3.5 h-3.5" : "w-3 h-3"} text-[#1D4ED8] fill-blue-100`} />
      <span className="tracking-wide uppercase font-heading">{text}</span>
      <CheckCircle2 className={`${isLarge ? "w-3.5 h-3.5" : "w-3 h-3"} text-[#1D4ED8]`} />
    </span>
  );
};
