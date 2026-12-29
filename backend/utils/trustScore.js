const { calculateCredibilityScore, getTrustScoreLevel } = require('./credibilityScore');

/**
 * Calculate Trust Score (0 - 100) using ONLY THREE factors:
 *   1. Profile Verification (30 pts)
 *   2. Work Performance (40 pts)
 *   3. Employer Feedback (30 pts)
 *
 * Returns the full breakdown object with score, level, breakdown, and tips.
 */
function calculateTrustScoreDetails({
  user = {},
  approvedSkillCards = [],
  hiredJobsCount = 0,
  ratings = [],
  skillVerifications = [],
  fieldVerifications = [],
  workEvidences = [],
  employerFeedbacks = [],
  passedQuizzesCount = 0
}) {
  return calculateCredibilityScore({
    user,
    approvedSkillCards,
    skillVerifications,
    fieldVerifications,
    workEvidences,
    completedJobsCount: hiredJobsCount,
    employerFeedbacks,
    ratings,
    passedQuizzesCount
  });
}

/**
 * Numeric wrapper for backward compatibility.
 */
function calculateTrustScore(params = {}) {
  return calculateTrustScoreDetails(params).score;
}

module.exports = {
  calculateTrustScore,
  calculateTrustScoreDetails,
  calculateCredibilityScore,
  getTrustScoreLevel
};
