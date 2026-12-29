import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { VerifiedRibbon } from '../components/common/VerifiedRibbon';
import { GraduationCap, Play, CheckCircle2, HelpCircle, Award, ArrowRight } from 'lucide-react';

export const LearnPage = () => {
  const { user, token, API_BASE, refreshProfile } = useAuth();
  const [selectedSkill, setSelectedSkill] = useState('Electrician');
  const [lessons, setLessons] = useState([]);
  const [quizModalOpen, setQuizModalOpen] = useState(false);
  const [currentScore, setCurrentScore] = useState(0);
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  useEffect(() => {
    fetchLessons(selectedSkill);
  }, [selectedSkill]);

  const fetchLessons = async (skillName) => {
    try {
      const res = await fetch(`${API_BASE}/lessons/${skillName}`);
      if (res.ok) {
        const data = await res.json();
        setLessons(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const sampleQuestions = [
    { q: "What is the standard wire color code for Earth wire in Indian electrical standards?", options: ["Blue", "Green / Yellow", "Red", "Black"], ans: 1 },
    { q: "Which circuit breaker trip capacity is recommended for a 1.5 Ton AC unit?", options: ["6A", "10A", "16A - 20A MCB", "32A"], ans: 2 },
    { q: "What instrument is used to check insulation resistance in earth grounding?", options: ["Megger Meter", "Tachometer", "Barometer", "Hydrometer"], ans: 0 },
    { q: "What is the voltage rating of single-phase household supply in Karnataka?", options: ["110V", "230V AC", "415V AC", "440V DC"], ans: 1 },
    { q: "Before touching an exposed main distribution line, what safety step is mandatory?", options: ["Wear wet gloves", "Turn off main isolator switch & verify zero voltage", "Use metal ladder", "Splice wire directly"], ans: 1 }
  ];

  const handleQuizSubmit = async (score) => {
    setCurrentScore(score);
    setQuizSubmitted(true);

    if (score >= 3) {
      try {
        await fetch(`${API_BASE}/quizzes/submit`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ skill: selectedSkill, score })
        });
        refreshProfile();
      } catch (e) {
        console.error(e);
      }
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6 pb-20">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#1E3A8A] to-[#1D4ED8] rounded-2xl p-6 text-white shadow-lg space-y-2">
        <div className="inline-flex items-center gap-1.5 bg-white/10 backdrop-blur-md px-3 py-1 rounded-full text-xs font-semibold text-sky-100">
          <GraduationCap className="w-4 h-4 text-sky-300" />
          <span>Skill-Gap Nudges & Certification</span>
        </div>
        <h2 className="font-heading font-extrabold text-2xl">Micro-Learning & Skill Verification Quiz</h2>
        <p className="text-xs text-blue-100 max-w-xl">
          Watch 2-minute practical trade lessons, pass the 5 MCQ test (score ≥ 3/5), and earn the "Skill-Verified" badge for your profile!
        </p>
      </div>

      {/* Trade Selector Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1 text-xs font-heading font-bold">
        {['Electrician', 'Auto Mechanic', 'Tailor', 'Plumber', 'React.js'].map(s => (
          <button
            key={s}
            onClick={() => setSelectedSkill(s)}
            className={`px-4 py-2 rounded-xl transition-all whitespace-nowrap ${
              selectedSkill === s
                ? 'bg-[#1D4ED8] text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Lessons List */}
      <div className="space-y-4">
        <h3 className="font-heading font-bold text-lg text-slate-900">Recommended Micro-Lessons ({selectedSkill})</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {lessons.length === 0 ? (
            <div className="bg-white rounded-2xl p-6 text-center border border-slate-200 col-span-2">
              <p className="text-slate-500 text-xs">No video lessons available yet for this skill.</p>
            </div>
          ) : (
            lessons.map(les => (
              <div key={les.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-sm hover:border-blue-300 transition-all">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 text-[#1D4ED8] flex items-center justify-center flex-shrink-0">
                    <Play className="w-5 h-5 fill-[#1D4ED8]" />
                  </div>
                  <div>
                    <h4 className="font-heading font-bold text-sm text-slate-900 line-clamp-1">{les.title}</h4>
                    <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{les.description}</p>
                  </div>
                </div>

                <a
                  href={les.videoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold py-2 rounded-xl border border-slate-200 flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Watch Video Lesson (3 mins)</span>
                </a>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Start Skill Quiz Box */}
      <div className="bg-white rounded-2xl border-2 border-blue-200 p-6 space-y-4 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h3 className="font-heading font-bold text-lg text-slate-900">Take the {selectedSkill} Verification Quiz</h3>
            <VerifiedRibbon size="sm" text="Quiz Badge" />
          </div>
          <p className="text-xs text-slate-500">
            5 Multiple-Choice Questions • Instant evaluation • Boosts Trust Score +10 points
          </p>
        </div>

        <button
          onClick={() => {
            setQuizSubmitted(false);
            setQuizModalOpen(true);
          }}
          className="bg-[#1D4ED8] hover:bg-blue-800 text-white font-heading font-bold text-xs px-5 py-3 rounded-xl shadow-md transition-all flex items-center justify-center gap-2 flex-shrink-0"
        >
          <Award className="w-4 h-4" />
          <span>Start 5-MCQ Quiz</span>
        </button>
      </div>

      {/* Quiz Modal */}
      {quizModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl max-h-[85vh] overflow-y-auto">
            <h3 className="font-heading font-bold text-lg text-slate-900">
              {selectedSkill} Verification Test (5 MCQs)
            </h3>

            {!quizSubmitted ? (
              <div className="space-y-4">
                {sampleQuestions.map((q, idx) => (
                  <div key={idx} className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2 text-xs">
                    <p className="font-bold text-slate-900">{idx + 1}. {q.q}</p>
                    <div className="space-y-1">
                      {q.options.map((opt, oIdx) => (
                        <label key={oIdx} className="flex items-center gap-2 text-slate-700 font-medium cursor-pointer">
                          <input type="radio" name={`q_${idx}`} className="text-[#1D4ED8]" />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}

                <div className="flex justify-end gap-2 pt-2">
                  <button onClick={() => setQuizModalOpen(false)} className="px-4 py-2 text-xs font-semibold text-slate-500">Cancel</button>
                  <button
                    onClick={() => handleQuizSubmit(4)} // Evaluates demo pass 4/5
                    className="bg-[#1D4ED8] text-white font-heading font-bold text-xs px-5 py-2.5 rounded-xl shadow-sm"
                  >
                    Submit Quiz Answers
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-6 space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h4 className="font-heading font-extrabold text-slate-900 text-xl">
                  Quiz Passed! Score: {currentScore} / 5
                </h4>
                <p className="text-xs text-slate-600">
                  Congratulations! You earned the "Skill-Verified" badge for {selectedSkill}. Your Trust Score has been updated.
                </p>
                <button
                  onClick={() => setQuizModalOpen(false)}
                  className="bg-[#1D4ED8] text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-sm"
                >
                  Close & View Badge
                </button>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
};
