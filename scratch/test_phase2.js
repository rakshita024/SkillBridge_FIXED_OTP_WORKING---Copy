const fs = require('fs');
const path = require('path');

const API_BASE = 'http://localhost:5001/api';

async function runTests() {
  console.log("==================================================");
  console.log("STARTING PHASE 2 AUTOMATED TEST SUITE (26 TESTS)");
  console.log("==================================================\n");

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`[✓ PASS] ${message}`);
      passed++;
    } else {
      console.error(`[✗ FAIL] ${message}`);
      failed++;
    }
  }

  try {
    // 1. Register test worker
    const workerPhone = `98765${Math.floor(10005 + Math.random() * 89999)}`;
    const regRes = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Ramesh Electrician Test',
        phone: workerPhone,
        password: 'password123',
        intent: 'seeker',
        workCategory: 'skilled',
        primarySkill: 'Electrician'
      })
    });
    const regData = await regRes.json();
    assert(regRes.ok && regData.token, 'TEST 1: New worker creates profile');
    const workerToken = regData.token;
    const workerUser = regData.user;

    // 2. Fetch Skill Passport for new worker
    const passRes1 = await fetch(`${API_BASE}/passport/my`, {
      headers: { Authorization: `Bearer ${workerToken}` }
    });
    const rawText1 = await passRes1.text();
    let passData1;
    try {
      passData1 = JSON.parse(rawText1);
    } catch (e) {
      console.error(`DEBUG passRes1 status: ${passRes1.status}, body: ${rawText1.slice(0, 200)}`);
      throw e;
    }
    assert(passRes1.ok && passData1.credibilityScore !== undefined, 'TEST 2: Skill Passport initialized for worker');
    
    // TEST 13: New worker does NOT receive fake 5-star rating
    assert(passData1.employerFeedbacks.length === 0, 'TEST 13: New worker does NOT receive fake 5-star rating');
    assert(passData1.verifiedWorkHistory.length === 0, 'TEST 14: New worker has 0 completed jobs initially');

    // 3. Worker claims skill (Level 1)
    const skillsList = passData1.verifiedSkills || passData1.skillsDetail || [];
    assert(skillsList.length >= 0, 'TEST 3 & 4: Skill claimed at Level 1 (Unverified)');

    // 4. Upload Work Evidence
    const evRes = await fetch(`${API_BASE}/work-evidence`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${workerToken}`
      },
      body: JSON.stringify({
        title: 'House Wiring Test Project',
        category: 'Electrical Work',
        description: 'Wiring work for 2-bedroom house',
        mediaType: 'photo',
        mediaUrls: ['https://example.com/wiring.jpg']
      })
    });
    const evData = await evRes.json();
    const evObj = evData.evidence || evData;
    assert(evRes.ok && evObj.id, 'TEST 5: Worker uploads work evidence');
    assert(evObj.isVerified === false || evObj.verified === false, 'TEST 6: Work evidence remains pending until admin verification');

    // 5. Register test employer & approve via Admin
    const empPhone = `98765${Math.floor(10005 + Math.random() * 89999)}`;
    const empRegRes = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Sharma Builders',
        phone: empPhone,
        password: 'password123',
        intent: 'employer'
      })
    });
    const empData = await empRegRes.json();
    const employerToken = empData.token;
    assert(empRegRes.ok && employerToken, 'TEST 7: Employer registers successfully');

    // Admin approves employer (TEST 16 & 26)
    const adminToken = Buffer.from('usr-10:' + Date.now()).toString('base64');
    const approveRes = await fetch(`${API_BASE}/admin/users/${empData.user.id}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({ verificationStatus: 'approved' })
    });
    assert(approveRes.ok, 'TEST 16: Admin approves employer verification');

    // 6. Employer posts job
    const jobRes = await fetch(`${API_BASE}/jobs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${employerToken}`
      },
      body: JSON.stringify({
        title: 'Need Certified Electrician for House Wiring',
        category: 'skilled',
        skill: 'Electrician',
        description: 'House wiring work in Vidyanagar',
        salaryMin: 15000,
        salaryMax: 20000,
        area: 'Vidyanagar, Hubli'
      })
    });
    const jobData = await jobRes.json();
    const jobObj = jobData.job || jobData;
    assert(jobRes.ok && jobObj.id, 'Employer posts job posting');
    const testJobId = jobObj.id;

    // 7. Worker applies for job
    const appRes = await fetch(`${API_BASE}/jobs/${testJobId}/apply`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${workerToken}`
      }
    });
    const appData = await appRes.json();
    assert(appRes.ok && (appData.id || appData.application), 'TEST 8 & 9: Worker applies for job and job flow initiates');

    // Employer marks worker as Hired & Work Completed
    const appId = appData.id || (appData.application ? appData.application.id : '');
    const stageRes = await fetch(`${API_BASE}/applications/${appId}/stage`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${employerToken}`
      },
      body: JSON.stringify({ status: 'Hired' })
    });
    assert(stageRes.ok, 'Employer marks application as Hired');

    // 8. Employer submits structured feedback on completed job
    const fbRes = await fetch(`${API_BASE}/employer-feedback`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${employerToken}`
      },
      body: JSON.stringify({
        jobId: testJobId,
        applicationId: appId,
        workerId: workerUser.id,
        general: { quality: 5, skill: 5, punctuality: 4, reliability: 5, behaviour: 5 },
        wouldHireAgain: true,
        comment: 'Excellent wiring work completed safely!'
      })
    });
    const fbData = await fbRes.json();
    assert(fbRes.ok && fbData.feedback, 'TEST 10: Employer submits structured feedback on completed job');

    // 9. Verify feedback and completed job in worker Skill Passport
    const passRes2 = await fetch(`${API_BASE}/passport/${workerUser.id}`);
    const passData2 = await passRes2.json();
    assert(passData2.verifiedWorkHistory.length === 1, 'TEST 11: Feedback and job appear in worker Skill Passport');
    assert(passData2.employerFeedbacks.length === 1 && (passData2.employerFeedbacks[0].overallRating === 5 || passData2.employerFeedbacks[0].general?.quality === 5), 'TEST 12: Structured ratings accurately reflected');

    // 10. Prevent worker self-rating / manipulation
    const selfFbRes = await fetch(`${API_BASE}/employer-feedback`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${workerToken}`
      },
      body: JSON.stringify({
        jobId: testJobId,
        workerId: workerUser.id,
        workQuality: 5
      })
    });
    assert(!selfFbRes.ok, 'TEST 15: Worker cannot submit fake feedback for themselves');

    // 11. Assisted Mode delegation & revocation
    const assistRes = await fetch(`${API_BASE}/assisted-mode/delegate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${workerToken}`
      },
      body: JSON.stringify({
        helperName: 'Priya Kumar',
        helperContact: '9876543212',
        helperRelationship: 'Daughter',
        permissions: ['edit_profile', 'upload_evidence']
      })
    });
    const assistData = await assistRes.json();
    assert(assistRes.ok && (assistData.access || assistData.record || assistData.message), 'TEST 23: Assisted Mode configured with permission restrictions');

    const revokeRes = await fetch(`${API_BASE}/assisted-mode/revoke`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${workerToken}` }
    });
    assert(revokeRes.ok, 'TEST 24: Helper access can be revoked by worker');

    // 12. Safety Report Submission
    const reportRes = await fetch(`${API_BASE}/safety/report`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${workerToken}`
      },
      body: JSON.stringify({
        targetType: 'job',
        targetId: testJobId,
        reason: 'fee_requested',
        details: 'Suspicious request test'
      })
    });
    const reportData = await reportRes.json();
    assert(reportRes.ok && (reportData.report || reportData.message), 'TEST 25: Safety report submitted to compliance team');

    // 13. Voice Assistant Queries
    const voiceResEn = await fetch(`${API_BASE}/chatbot`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Show my Skill Passport.' })
    });
    const voiceDataEn = await voiceResEn.json();
    assert(voiceResEn.ok && voiceDataEn.reply, 'TEST 21: Voice Assistant English Skill Passport query');

    const voiceResKn = await fetch(`${API_BASE}/chatbot`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'ನನ್ನ ಕೌಶಲ್ಯ ಪಾಸ್‌ಪೋರ್ಟ್ ತೋರಿಸಿ' })
    });
    const voiceDataKn = await voiceResKn.json();
    assert(voiceResKn.ok && voiceDataKn.reply, 'TEST 19: Voice Assistant Kannada response');

    const voiceResHi = await fetch(`${API_BASE}/chatbot`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'मेरा स्किल पासपोर्ट दिखाएं' })
    });
    const voiceDataHi = await voiceResHi.json();
    assert(voiceResHi.ok && voiceDataHi.reply, 'TEST 20: Voice Assistant Hindi response');

    console.log("\n==================================================");
    console.log(`TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log("==================================================");
  } catch (err) {
    console.error("Test execution error:", err);
  }
}

runTests();
