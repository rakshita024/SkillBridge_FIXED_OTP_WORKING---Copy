import React from 'react';
import { Sparkles, Building2, MessageSquare, ShieldAlert, ArrowRight, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { VerifiedRibbon } from '../common/VerifiedRibbon';

export const RightWidgets = ({ jobs = [] }) => {
  const topEmployers = [
    { id: 'usr-9', name: 'TechCorp Hubli Pvt Ltd', area: 'Gokul Road, Hubli', openCount: 2, verified: true },
    { id: 'usr-8', name: 'Hubli Homecare Contractors', area: 'Vidyanagar, Hubli', openCount: 3, verified: true }
  ];

  return (
    <div className="space-y-4">
      
      {/* Jobs Picked For You Widget */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-sm">
        <div className="flex items-center justify-between">
          <h3 className="font-heading font-bold text-sm text-slate-900 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#1D4ED8]" />
            <span>Jobs Picked For You</span>
          </h3>
          <Link to="/jobs" className="text-[11px] font-bold text-[#1D4ED8] hover:underline">
            View All
          </Link>
        </div>

        <div className="space-y-2">
          {jobs.slice(0, 3).map(job => (
            <Link
              key={job.id}
              to={`/jobs/${job.id}`}
              className="block p-2.5 rounded-xl hover:bg-slate-50 border border-slate-100 transition-all space-y-1"
            >
              <div className="font-heading font-bold text-xs text-slate-900 line-clamp-1">{job.title}</div>
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>{job.employerName}</span>
                <span className="font-mono-num font-bold text-[#16A34A]">
                  {job.jobType === 'informal' ? `₹${job.salaryMin}/day` : `₹${(job.ctcMin/100000).toFixed(1)}L`}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Top Companies Hiring in Hubli */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-sm">
        <h3 className="font-heading font-bold text-sm text-slate-900 flex items-center gap-1.5">
          <Building2 className="w-4 h-4 text-[#0EA5E9]" />
          <span>Top Companies Hiring in Hubli</span>
        </h3>

        <div className="space-y-2.5">
          {topEmployers.map(emp => (
            <div key={emp.id} className="flex items-center justify-between text-xs pb-2 border-b border-slate-100 last:border-none">
              <div>
                <Link to={`/company/${emp.id}`} className="font-heading font-bold text-slate-800 hover:text-[#1D4ED8]">
                  {emp.name}
                </Link>
                <div className="text-[10px] text-slate-400">{emp.area} • {emp.openCount} Openings</div>
              </div>
              <VerifiedRibbon size="sm" text="Verified" />
            </div>
          ))}
        </div>
      </div>

      {/* BridgeBot AI Assistant Widget */}
      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl p-4 space-y-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#1D4ED8] text-white flex items-center justify-center font-heading font-extrabold text-xs">
            BB
          </div>
          <div>
            <h4 className="font-heading font-bold text-xs text-slate-900">BridgeBot AI Assistant</h4>
            <p className="text-[10px] text-slate-500">Ask about Trust Scores & Verification</p>
          </div>
        </div>

        <Link
          to="/chatbot"
          className="w-full bg-[#1D4ED8] hover:bg-blue-800 text-white font-heading font-bold text-xs py-2 rounded-xl flex items-center justify-center gap-1 shadow-sm transition-colors"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Launch AI Chatbot</span>
        </Link>
      </div>

    </div>
  );
};
