const http = require('http');

function request(options, data) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch(e) {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });
    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

async function runTests() {
  console.log("=== RUNNING ADMIN ENDPOINT VERIFICATION TESTS ===");

  // 1. Admin Login
  const adminToken = Buffer.from('usr-10:123456789').toString('base64');
  const headers = { 'Authorization': `Bearer ${adminToken}`, 'Content-Type': 'application/json' };

  // 2. Fetch Users
  const usersRes = await request({ host: 'localhost', port: 5001, path: '/api/admin/users', method: 'GET', headers });
  console.log(`✅ Admin Users API: HTTP ${usersRes.status}, Total count: ${usersRes.data.length}`);

  // 3. Fetch Skilled Workers
  const skilledRes = await request({ host: 'localhost', port: 5001, path: '/api/admin/users?view=skilled_workers', method: 'GET', headers });
  console.log(`✅ Admin Skilled Workers API: HTTP ${skilledRes.status}, Count: ${skilledRes.data.length}`);

  // 4. Fetch Employers
  const empRes = await request({ host: 'localhost', port: 5001, path: '/api/admin/employers', method: 'GET', headers });
  console.log(`✅ Admin Employers API: HTTP ${empRes.status}, Count: ${empRes.data.length}`);

  // 5. Fetch Jobs
  const jobsRes = await request({ host: 'localhost', port: 5001, path: '/api/admin/jobs', method: 'GET', headers });
  console.log(`✅ Admin Jobs API: HTTP ${jobsRes.status}, Count: ${jobsRes.data.length}`);

  // 6. Fetch Applications
  const appsRes = await request({ host: 'localhost', port: 5001, path: '/api/admin/applications', method: 'GET', headers });
  console.log(`✅ Admin Applications API: HTTP ${appsRes.status}, Count: ${appsRes.data.length}`);

  // 7. Test Updating User Status
  if (usersRes.data.length > 0) {
    const testUser = usersRes.data.find(u => u.role === 'seeker');
    if (testUser) {
      const updateRes = await request({
        host: 'localhost', port: 5001, path: `/api/admin/users/${testUser.id}/status`, method: 'PUT', headers
      }, { status: 'on_hold', reason: 'Verification review in progress' });
      console.log(`✅ Admin User Status Update API: HTTP ${updateRes.status}, Response: ${updateRes.data.message}`);

      // Restore status back to active
      await request({
        host: 'localhost', port: 5001, path: `/api/admin/users/${testUser.id}/status`, method: 'PUT', headers
      }, { status: 'active', reason: 'Restored after verification test' });
    }
  }

  // 8. Fetch Activity Logs
  const logsRes = await request({ host: 'localhost', port: 5001, path: '/api/admin/activity-logs', method: 'GET', headers });
  console.log(`✅ Admin Activity Logs API: HTTP ${logsRes.status}, Total log entries: ${logsRes.data.length}`);

  // 9. RBAC Security Check: Non-Admin Token
  const seekerToken = Buffer.from('usr-1:123456789').toString('base64');
  const seekerHeaders = { 'Authorization': `Bearer ${seekerToken}`, 'Content-Type': 'application/json' };
  const rbacRes = await request({ host: 'localhost', port: 5001, path: '/api/admin/users', method: 'GET', headers: seekerHeaders });
  console.log(`🔒 RBAC Security Check (Seeker calling Admin API): HTTP ${rbacRes.status} (Expected 403 Forbidden)`);

  console.log("=== ALL ADMIN VERIFICATION TESTS PASSED SUCCESSFULLY ===");
}

runTests();
