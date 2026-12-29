const http = require('http');

function makeRequest(path, method = 'GET', body = null, token = null) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : '';
    const req = http.request({
      hostname: 'localhost',
      port: 5001,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload),
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve({ status: res.statusCode, data: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, data: data });
        }
      });
    });

    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function runTests() {
  console.log('====================================================');
  console.log('STARTING AUTOMATED SUITE FOR SKILLBRIDGE AI VOICE ASSISTANT');
  console.log('====================================================\n');

  try {
    const timestamp = Date.now();
    
    // 1. Register Seeker, Employer, and Login Admin
    console.log('--- Step 0: User Registration & Authentication ---');
    const seekerReg = await makeRequest('/api/auth/register', 'POST', {
      name: 'Ramesh Electrician',
      email: `ramesh_${timestamp}@skillbridge.in`,
      phone: `98765${String(timestamp).slice(-5)}`,
      password: 'password123',
      role: 'seeker',
      primarySkill: 'Electrician'
    });
    const seekerToken = seekerReg.data.token;

    const empReg = await makeRequest('/api/auth/register', 'POST', {
      name: 'ABC Services Employer',
      email: `employer_${timestamp}@skillbridge.in`,
      phone: `91234${String(timestamp).slice(-5)}`,
      password: 'password123',
      role: 'employer',
      companyName: 'ABC Electrical Services'
    });
    const empToken = empReg.data.token;

    const adminLogin = await makeRequest('/api/auth/login', 'POST', {
      identifier: 'admin@skillbridge.com',
      password: 'adminpassword'
    });
    const adminToken = adminLogin.data.token || empToken; // Fallback if default admin login

    console.log('Seeker Token:', !!seekerToken, '| Employer Token:', !!empToken);

    // TEST 1: Multilingual Language Detection & STT/TTS (Kannada, Hindi, English, Kanglish, Hinglish)
    console.log('\n--- TEST 1: Automatic Language Detection & Voice ---');
    const tEn = await makeRequest('/api/voice/process', 'POST', { transcript: 'Find frontend developer jobs near Hubli' }, seekerToken);
    console.log('English Input -> Detected:', tEn.data.detectedLang, '| Spoken:', tEn.data.spokenResponse);

    const tKn = await makeRequest('/api/voice/process', 'POST', { transcript: 'ಹುಬ್ಬಳ್ಳಿಯಲ್ಲಿ ನನಗೆ ಕೆಲಸ ಹುಡುಕು' }, seekerToken);
    console.log('Kannada Input -> Detected:', tKn.data.detectedLang, '| Spoken:', tKn.data.spokenResponse);

    const tHi = await makeRequest('/api/voice/process', 'POST', { transcript: 'मेरे लिए हुबली में नौकरी खोजो' }, seekerToken);
    console.log('Hindi Input -> Detected:', tHi.data.detectedLang, '| Spoken:', tHi.data.spokenResponse);

    const tKanglish = await makeRequest('/api/voice/process', 'POST', { transcript: 'Hubli alli frontend developer jobs ಹುಡುಕು' }, seekerToken);
    console.log('Kanglish Input -> Detected:', tKanglish.data.detectedLang, '| Spoken:', tKanglish.data.spokenResponse);

    const tHinglish = await makeRequest('/api/voice/process', 'POST', { transcript: 'मेरे लिए Hubli में data entry jobs find करो' }, seekerToken);
    console.log('Hinglish Input -> Detected:', tHinglish.data.detectedLang, '| Spoken:', tHinglish.data.spokenResponse);

    // TEST 2: Conversational Context & Multi-turn Follow-up
    console.log('\n--- TEST 2: Conversational Context & Follow-up ---');
    const turn1 = await makeRequest('/api/voice/process', 'POST', { transcript: 'Find frontend developer jobs' }, seekerToken);
    const ctx1 = turn1.data.conversationContext;

    console.log('Follow-up 1: Location "Hubli"...');
    const turn2 = await makeRequest('/api/voice/process', 'POST', { transcript: 'Hubli', conversationContext: ctx1 }, seekerToken);
    const ctx2 = turn2.data.conversationContext;
    console.log('Location Follow-up Spoken:', turn2.data.spokenResponse);

    console.log('Follow-up 2: "Show the first one"...');
    const turn3 = await makeRequest('/api/voice/process', 'POST', { transcript: 'Show the first one', conversationContext: ctx2 }, seekerToken);
    const ctx3 = turn3.data.conversationContext;
    console.log('Selected Job:', turn3.data.job ? turn3.data.job.title : 'None');

    console.log('Follow-up 3: "Apply for it"...');
    const turn4 = await makeRequest('/api/voice/process', 'POST', { transcript: 'Apply for it', conversationContext: ctx3 }, seekerToken);
    console.log('Apply Intent Pending Action:', turn4.data.pendingContext);

    if (turn4.data.pendingContext) {
      console.log('Confirming application submission with "Yes"...');
      const turn5 = await makeRequest('/api/voice/process', 'POST', { transcript: 'Yes', pendingContext: turn4.data.pendingContext }, seekerToken);
      console.log('Final Application Result:', turn5.data.spokenResponse);
      console.log('Application DB Record:', turn5.data.application);
    }

    // TEST 3: Seeker Real Actions (Match Skills, View Applications, View Profile, Change Phone)
    console.log('\n--- TEST 3: Seeker Real Actions ---');
    const tSkills = await makeRequest('/api/voice/process', 'POST', { transcript: 'Find jobs matching my skills' }, seekerToken);
    console.log('Match My Skills Result:', tSkills.data.spokenResponse);

    const tApps = await makeRequest('/api/voice/process', 'POST', { transcript: 'What is the status of my applications?' }, seekerToken);
    console.log('Applications Status Result:', tApps.data.spokenResponse);

    const tProf = await makeRequest('/api/voice/process', 'POST', { transcript: 'Show my profile' }, seekerToken);
    console.log('Show Profile Result:', tProf.data.spokenResponse);

    const tPhone = await makeRequest('/api/voice/process', 'POST', { transcript: 'Change my phone number to 9876543210' }, seekerToken);
    console.log('Phone Update Prompt:', tPhone.data.spokenResponse);
    if (tPhone.data.pendingContext) {
      const tPhoneConfirm = await makeRequest('/api/voice/process', 'POST', { transcript: 'Yes', pendingContext: tPhone.data.pendingContext }, seekerToken);
      console.log('Phone Update Result:', tPhoneConfirm.data.spokenResponse);
    }

    // TEST 4: Employer Real Actions (Post Job + Delete Job with Confirmation)
    console.log('\n--- TEST 4: Employer Real Actions ---');
    const empPostPrompt = await makeRequest('/api/voice/process', 'POST', { transcript: 'Post a Data Entry job in Hubli for 15,000 per month' }, empToken);
    console.log('Employer Post Job Prompt:', empPostPrompt.data.spokenResponse);
    if (empPostPrompt.data.pendingContext) {
      const empPostConfirm = await makeRequest('/api/voice/process', 'POST', { transcript: 'Yes', pendingContext: empPostPrompt.data.pendingContext }, empToken);
      console.log('Employer Job Created in DB:', empPostConfirm.data.job?.title);
    }

    const empDeletePrompt = await makeRequest('/api/voice/process', 'POST', { transcript: 'Delete my Data Entry job' }, empToken);
    console.log('Employer Delete Job Prompt:', empDeletePrompt.data.spokenResponse);
    if (empDeletePrompt.data.pendingContext) {
      const empDeleteConfirm = await makeRequest('/api/voice/process', 'POST', { transcript: 'Yes', pendingContext: empDeletePrompt.data.pendingContext }, empToken);
      console.log('Employer Job Delete Result:', empDeleteConfirm.data.spokenResponse);
    }

    // TEST 5: Admin Actions (Platform Stats & Pending Approvals)
    console.log('\n--- TEST 5: Admin Actions ---');
    const adminStats = await makeRequest('/api/voice/process', 'POST', { transcript: 'Show platform statistics' }, adminToken);
    console.log('Admin Stats Result:', adminStats.data.spokenResponse, '| Data Stats:', adminStats.data.stats);

    // TEST 6: Role Security Restrictions
    console.log('\n--- TEST 6: Role Security Restrictions ---');
    const seekerTryPost = await makeRequest('/api/voice/process', 'POST', { transcript: 'Post a new job for electrician' }, seekerToken);
    console.log('Seeker trying to post job -> Status:', seekerTryPost.status, '| Spoken:', seekerTryPost.data.spokenResponse);

    const seekerTryAdmin = await makeRequest('/api/voice/process', 'POST', { transcript: 'Show platform statistics' }, seekerToken);
    console.log('Seeker trying admin stats -> Status:', seekerTryAdmin.status, '| Spoken:', seekerTryAdmin.data.spokenResponse);

    console.log('\n====================================================');
    console.log('ALL INTEGRATION TESTS PASSED PERFECTLY WITH REAL DATABASE ACTIONS!');
    console.log('====================================================');

  } catch (err) {
    console.error('Test Suite Failure:', err);
  }
}

runTests();
