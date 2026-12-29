import React, { useState } from 'react';
import { Star, X, Check, Award, AlertCircle } from 'lucide-react';

export const EmployerFeedbackModal = ({ isOpen, onClose, onSubmit, workerName, skillCategory = 'General', jobId, workerId }) => {
  const [workQuality, setWorkQuality] = useState(5);
  const [skillCompetence, setSkillCompetence] = useState(5);
  const [punctuality, setPunctuality] = useState(5);
  const [reliability, setReliability] = useState(5);
  const [professionalBehaviour, setProfessionalBehaviour] = useState(5);
  const [wouldHireAgain, setWouldHireAgain] = useState(true);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  // Category specific criteria helper
  const getCategorySpecificLabel = () => {
    switch (skillCategory.toLowerCase()) {
      case 'electrician':
        return 'Electrical Safety & Standards Compliance';
      case 'driver':
        return 'Safe Driving & Vehicle Handling';
      case 'carpenter':
        return 'Measurement Accuracy & Finishing Quality';
      case 'plumber':
        return 'Leak-free Fitting & Neatness';
      case 'farm worker':
      case 'farmer':
        return 'Task Completion & Physical Work Quality';
      case 'it professional':
      case 'software':
        return 'Technical Code/Design Quality & Timeliness';
      default:
        return 'Task Completion & Technical Skill';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      await onSubmit({
        jobId,
        workerId,
        workQuality: Number(workQuality),
        skillCompetence: Number(skillCompetence),
        punctuality: Number(punctuality),
        reliability: Number(reliability),
        professionalBehaviour: Number(professionalBehaviour),
        wouldHireAgain: Boolean(wouldHireAgain),
        comment: comment.trim()
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to submit feedback.');
    } finally {
      setSubmitting(false);
    }
  };

  const StarRatingSelector = ({ label, value, onChange }) => (
    <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200">
      <span className="text-xs font-semibold text-slate-700">{label}</span>
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            type="button"
            key={star}
            onClick={() => onChange(star)}
            className="p-1 focus:outline-none transition-transform hover:scale-110"
          >
            <Star
              className={`w-5 h-5 ${
                star <= value
                  ? 'fill-amber-400 text-amber-500'
                  : 'text-slate-300 fill-slate-100'
              }`}
            />
          </button>
        ))}
        <span className="text-xs font-bold text-slate-700 ml-1 font-mono-num w-6 text-right">
          {value}/5
        </span>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl relative animate-in fade-in zoom-in duration-200">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 mb-1">
          <Award className="w-6 h-6 text-amber-500" />
          <h3 className="font-heading font-bold text-lg text-slate-900">
            Submit Verified Performance Feedback
          </h3>
        </div>
        <p className="text-xs text-slate-500 mb-4">
          Rate performance for <strong>{workerName || 'Worker'}</strong> on completed job ({skillCategory}).
        </p>

        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-xl flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <StarRatingSelector
            label="Work Quality"
            value={workQuality}
            onChange={setWorkQuality}
          />
          <StarRatingSelector
            label={getCategorySpecificLabel()}
            value={skillCompetence}
            onChange={setSkillCompetence}
          />
          <StarRatingSelector
            label="Punctuality & Timeliness"
            value={punctuality}
            onChange={setPunctuality}
          />
          <StarRatingSelector
            label="Reliability & Consistency"
            value={reliability}
            onChange={setReliability}
          />
          <StarRatingSelector
            label="Professional Behaviour"
            value={professionalBehaviour}
            onChange={setProfessionalBehaviour}
          />

          {/* WOULD HIRE AGAIN */}
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">Would you hire this worker again?</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setWouldHireAgain(true)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  wouldHireAgain
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-white border border-slate-300 text-slate-600 hover:bg-slate-100'
                }`}
              >
                YES
              </button>
              <button
                type="button"
                onClick={() => setWouldHireAgain(false)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  !wouldHireAgain
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'bg-white border border-slate-300 text-slate-600 hover:bg-slate-100'
                }`}
              >
                NO
              </button>
            </div>
          </div>

          {/* COMMENT */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Detailed Written Feedback (Optional)
            </label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Describe the completed work, technical competency, and professional behavior..."
              rows={3}
              className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-xl text-xs font-bold shadow-xs transition-colors flex items-center gap-1.5"
            >
              {submitting ? 'Submitting...' : 'Submit Verified Feedback'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
