/**
 * SkillBridge Three-Factor Trust / Credibility Score Engine
 *
 * Calculates an evidence-based score (0 - 100) using ONLY THREE factors:
 *   1. Profile Verification – max 30 points
 *      - Identity / Email verification (up to 12 pts)
 *      - Phone verification (up to 10 pts)
 *      - Required profile completion (up to 8 pts)
 *   2. Work Performance – max 40 points
 *      - Successfully completed jobs (5 pts each, max 20 pts)
 *      - Genuine verified work evidence (5 pts each, max 10 pts)
 *      - Verified work experience / field & skill verification (5 pts each, max 10 pts)
 *   3. Employer Feedback – max 30 points
 *      - Genuine employer rating average (up to 20 pts)
 *      - Positive feedback / employer satisfaction (5 pts per positive review, max 10 pts)
 *
 * Does NOT count:
 *   - Profile views
 *   - Login or availability streaks
 *   - Referrals
 *   - Unverified endorsements
 *   - Self-ratings or duplicate ratings
 */

function getTrustScoreLevel(score) {
  if (score >= 95) return 'Excellent Trust';
  if (score >= 85) return 'Highly Trusted';
  if (score >= 70) return 'Trusted Member';
  if (score >= 50) return 'Developing Trust';
  if (score >= 30) return 'Building Trust';
  return 'Getting Started';
}

function getPhoneDigits(phone) {
  return String(phone || '').replace(/\D/g, '');
}

function deduplicateFeedbacks(feedbacks = [], userId = '') {
  const seen = new Set();
  const genuine = [];

  for (const fb of feedbacks) {
    if (!fb) continue;
    const authorId = fb.employerId || fb.fromId || '';
    // Block self-ratings
    if (userId && authorId && authorId === userId) continue;

    const jobKey = fb.jobId || fb.applicationId || fb.id || '';
    const dedupeKey = `${authorId || 'anon'}::${jobKey}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const rawRating = Number(fb.overallRating ?? fb.score ?? fb.rating ?? fb.general?.quality ?? 0);
    if (!Number.isFinite(rawRating) || rawRating <= 0) continue;

    const clampedRating = Math.min(5, Math.max(1, rawRating));
    const isPositive = clampedRating >= 4 || fb.general?.wouldHireAgain === true;

    genuine.push({
      rating: clampedRating,
      isPositive,
      jobId: fb.jobId || ''
    });
  }

  return genuine;
}

function calculateCredibilityScore({
  user = {},
  skillVerifications = [],
  fieldVerifications = [],
  workEvidences = [],
  approvedSkillCards = [],
  completedJobsCount = 0,
  employerFeedbacks = [],
  ratings = [],
  passedQuizzesCount = 0
}) {
  // -----------------------------------------------------------
  // Factor 1: Profile Verification (Max 30 points)
  // -----------------------------------------------------------
  const isIdentityVerified = Boolean(user.isIdentityVerified || user.verifiedEmployer);
  const isEmailVerified = Boolean(user.isEmailVerified);
  const isPhoneVerified = Boolean(user.isPhoneVerified || getPhoneDigits(user.phone).length >= 10);

  const hasName = Boolean(user.name && String(user.name).trim().length >= 2);
  const hasLocation = Boolean((user.area && String(user.area).trim()) || (user.companyAddress && String(user.companyAddress).trim()));
  const hasRoleDetails = Boolean(
    user.primarySkill ||
    (Array.isArray(user.skills) && user.skills.length > 0) ||
    (Array.isArray(user.professionalSkills) && user.professionalSkills.length > 0) ||
    user.professionalTitle ||
    (user.role === 'employer' && user.companyLicenseUrl)
  );
  const isProfileComplete = hasName && hasLocation && hasRoleDetails;

  let identityPts = 0;
  if (isIdentityVerified) identityPts = 12;
  else if (isEmailVerified) identityPts = 10;

  const phonePts = isPhoneVerified ? 10 : 0;
  const profileCompletePts = isProfileComplete ? 8 : 0;

  const profileVerificationScore = Math.min(30, identityPts + phonePts + profileCompletePts);

  // -----------------------------------------------------------
  // Factor 2: Work Performance (Max 40 points)
  // -----------------------------------------------------------
  const completedCount = Math.max(0, Number(completedJobsCount) || 0);
  const completedJobsPts = Math.min(20, completedCount * 5);

  const verifiedEvidenceIds = new Set();
  for (const we of (workEvidences || [])) {
    if (we && (we.verified === true || we.status === 'VERIFIED' || we.status === 'approved')) {
      verifiedEvidenceIds.add(we.id || we.title);
    }
  }
  for (const card of (approvedSkillCards || [])) {
    if (card && card.status === 'approved') {
      verifiedEvidenceIds.add(`card-${card.id || card.skill}`);
    }
  }
  const verifiedEvidenceCount = verifiedEvidenceIds.size;
  const workEvidencePts = Math.min(10, verifiedEvidenceCount * 5);

  const verifiedExpItems = new Set();
  for (const fv of (fieldVerifications || [])) {
    if (fv && (fv.status === 'VERIFIED' || fv.status === 'approved')) {
      verifiedExpItems.add(`fv-${fv.skillName || fv.id}`);
    }
  }
  for (const sv of (skillVerifications || [])) {
    if (sv && (sv.status === 'verified' || Number(sv.level) >= 2)) {
      verifiedExpItems.add(`sv-${sv.skillName || sv.id}`);
    }
  }
  for (const card of (approvedSkillCards || [])) {
    if (card && card.fieldVerified) {
      verifiedExpItems.add(`cfv-${card.skill || card.id}`);
    }
  }
  const quizUnits = Math.max(0, Number(passedQuizzesCount) || 0);
  const verifiedExperienceCount = verifiedExpItems.size + quizUnits;
  const verifiedExperiencePts = Math.min(10, verifiedExperienceCount * 5);

  const workPerformanceScore = Math.min(40, completedJobsPts + workEvidencePts + verifiedExperiencePts);

  // -----------------------------------------------------------
  // Factor 3: Employer Feedback (Max 30 points)
  // -----------------------------------------------------------
  const combinedFeedback = [...(employerFeedbacks || []), ...(ratings || [])];
  const genuineFeedbacks = deduplicateFeedbacks(combinedFeedback, user.id || '');
  const feedbackCount = genuineFeedbacks.length;

  let avgRating = 0;
  let positiveCount = 0;
  let ratingQualityPts = 0;
  let positiveFeedbackPts = 0;

  if (feedbackCount > 0) {
    const ratingSum = genuineFeedbacks.reduce((sum, fb) => sum + fb.rating, 0);
    avgRating = Math.round((ratingSum / feedbackCount) * 10) / 10;
    positiveCount = genuineFeedbacks.filter(fb => fb.isPositive).length;

    ratingQualityPts = Math.round((avgRating / 5) * 20);
    positiveFeedbackPts = Math.min(10, positiveCount * 5);
  }

  const employerFeedbackScore = Math.min(30, ratingQualityPts + positiveFeedbackPts);

  // -----------------------------------------------------------
  // Final Score & Level (0 - 100)
  // -----------------------------------------------------------
  const finalScore = Math.min(100, Math.max(0, profileVerificationScore + workPerformanceScore + employerFeedbackScore));
  const level = getTrustScoreLevel(finalScore);
  const isNewWorker = completedCount === 0 && feedbackCount === 0;

  // Helpful, simple improvement tips
  const tips = [];
  if (!isIdentityVerified && !isEmailVerified) {
    tips.push('Verify your email or identity to earn up to +12 Profile Verification points.');
  } else if (!isIdentityVerified) {
    tips.push('Complete identity verification for additional Profile Verification points.');
  }
  if (!isPhoneVerified) {
    tips.push('Add and verify your 10-digit phone number (+10 pts).');
  }
  if (!isProfileComplete) {
    tips.push('Complete your required profile details (name, area, and primary skill) (+8 pts).');
  }
  if (verifiedEvidenceCount < 2) {
    tips.push('Upload genuine work evidence or skill cards and get them verified.');
  }
  if (verifiedExperienceCount < 2) {
    tips.push('Verify your skills through assessment or field verification.');
  }
  if (completedCount < 4) {
    tips.push('Complete jobs successfully on SkillBridge to boost Work Performance (up to 40 pts).');
  }
  if (feedbackCount < 2) {
    tips.push('Receive genuine employer ratings and positive feedback (up to 30 pts).');
  }

  return {
    score: finalScore,
    level,
    statusText: level,
    isNewWorker,
    breakdown: {
      profileVerification: {
        score: profileVerificationScore,
        max: 30,
        identityVerified: isIdentityVerified,
        emailVerified: isEmailVerified,
        phoneVerified: isPhoneVerified,
        profileComplete: isProfileComplete
      },
      workPerformance: {
        score: workPerformanceScore,
        max: 40,
        completedJobsCount: completedCount,
        completedJobsScore: completedJobsPts,
        verifiedEvidenceCount,
        verifiedEvidenceScore: workEvidencePts,
        verifiedExperienceCount,
        verifiedExperienceScore: verifiedExperiencePts
      },
      employerFeedback: {
        score: employerFeedbackScore,
        max: 30,
        averageRating: avgRating,
        feedbackCount,
        positiveCount,
        ratingQualityScore: ratingQualityPts,
        positiveFeedbackScore: positiveFeedbackPts
      },
      // Legacy-safe flat fields for older views
      identityVerified: (isIdentityVerified || isEmailVerified) && isPhoneVerified,
      workEvidencesCount: verifiedEvidenceCount,
      completedJobsCount: completedCount,
      employerFeedbacksCount: feedbackCount
    },
    tips
  };
}

module.exports = { calculateCredibilityScore, getTrustScoreLevel };
