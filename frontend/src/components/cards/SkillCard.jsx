import React from 'react';
import { VerifiedRibbon } from '../common/VerifiedRibbon';
import { ShieldCheck, MapPin, CheckCircle, Clock } from 'lucide-react';

export const SkillCard = ({ card }) => {
  const isApproved = card.status === 'approved';
  const isFieldVerified = card.fieldVerified || card.verifierCoSignId;

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm flex flex-col justify-between">
      {/* Proof Media Preview */}
      <div className="h-36 bg-slate-100 relative overflow-hidden">
        {card.proofUrl ? (
          <img
            src={card.proofUrl}
            alt={card.skill}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
            No Media Proof
          </div>
        )}

        <div className="absolute top-2 left-2 flex gap-1">
          <span className="bg-slate-900/80 backdrop-blur-sm text-white font-heading font-bold text-[10px] px-2 py-0.5 rounded-full">
            {card.skill}
          </span>
        </div>

        <div className="absolute top-2 right-2">
          {isFieldVerified ? (
            <VerifiedRibbon size="sm" text="Field Verified" variant="field" />
          ) : isApproved ? (
            <VerifiedRibbon size="sm" text="Verified" />
          ) : (
            <span className="bg-amber-100 text-amber-800 border border-amber-300 font-bold text-[10px] px-2 py-0.5 rounded-full flex items-center gap-1">
              <Clock className="w-3 h-3" />
              <span>Pending Review</span>
            </span>
          )}
        </div>
      </div>

      {/* Card Content */}
      <div className="p-3">
        <div className="flex items-center justify-between text-xs mb-1">
          <span className="font-heading font-bold text-slate-900">{card.skill} Card</span>
          <span className="flex items-center gap-0.5 text-slate-500 text-[11px]">
            <MapPin className="w-3 h-3 text-[#1D4ED8]" />
            <span>{card.area || 'Hubli'}</span>
          </span>
        </div>

        {isFieldVerified && (
          <div className="bg-emerald-50 text-emerald-700 text-[10px] p-1.5 rounded-md border border-emerald-200 mt-2 flex items-center gap-1 font-medium">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
            <span>Co-signed by ITI / NGO Field Inspector</span>
          </div>
        )}
      </div>
    </div>
  );
};
