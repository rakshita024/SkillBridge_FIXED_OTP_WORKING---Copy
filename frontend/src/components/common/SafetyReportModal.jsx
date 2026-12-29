import React, { useState } from 'react';
import { ShieldAlert, X, AlertTriangle, CheckCircle } from 'lucide-react';

export const SafetyReportModal = ({ isOpen, onClose, token, API_BASE, targetType = 'job', targetId = '' }) => {
  const [reportType, setReportType] = useState('request_for_money');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!details.trim()) {
      return setError('Please provide specific details about the issue.');
    }
    setSubmitting(true);
    setError('');

    try {
      const res = await fetch(`${API_BASE}/safety/report`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          targetType,
          targetId,
          reportType,
          details: details.trim()
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to submit report.');

      setSubmitted(true);
      setTimeout(() => {
        setSubmitted(false);
        onClose();
      }, 1500);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl relative animate-in fade-in zoom-in duration-200">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 mb-1">
          <ShieldAlert className="w-6 h-6 text-amber-600" />
          <h3 className="font-heading font-bold text-lg text-slate-900">
            Report Safety & Scam Issue
          </h3>
        </div>
        <p className="text-xs text-slate-500 mb-4">
          SkillBridge maintains strict worker safety. Reports are sent directly to the Admin Compliance Team.
        </p>

        {submitted ? (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-xl text-center">
            <CheckCircle className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
            <h4 className="font-bold text-sm">Report Submitted Successfully</h4>
            <p className="text-xs text-emerald-700 mt-1">Our admin safety team will investigate this report immediately.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Reason for Report</label>
              <select
                value={reportType}
                onChange={(e) => setReportType(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-amber-500 focus:outline-none"
              >
                <option value="request_for_money">Employer asking for money/registration fee</option>
                <option value="fake_job">Fake or misleading job listing</option>
                <option value="otp_phishing">Asked for password / OTP</option>
                <option value="rating_abuse">Fake ratings / rating manipulation</option>
                <option value="fake_document">Fake documents or fraudulent work sample</option>
                <option value="unsafe_behavior">Unsafe working conditions / harassment</option>
                <option value="other">Other suspicious activity</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Detailed Description *</label>
              <textarea
                required
                rows={3}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Explain exactly what happened, including phone numbers or messages..."
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-amber-500 focus:outline-none"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="px-4 py-2 rounded-xl font-bold text-slate-600 hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="bg-amber-600 hover:bg-amber-700 text-white px-5 py-2 rounded-xl font-bold shadow-xs transition-colors"
              >
                {submitting ? 'Submitting...' : 'Send Confidential Report'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
