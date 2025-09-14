// Manual test script for API endpoints
// This script tests the actual API endpoints to ensure they return proper authentication errors

const baseUrl = 'http://localhost:3000';

async function testEndpoint(endpoint, method = 'GET', body = null) {
  try {
    const options = {
      method,
      headers: {
        'Content-Type': 'application/json',
      }
    };

    if (body) {
      options.body = JSON.stringify(body);
    }

    const response = await fetch(`${baseUrl}${endpoint}`, options);
    const data = await response.json();

    return {
      status: response.status,
      data,
      success: response.ok
    };
  } catch (error) {
    return {
      status: 0,
      error: error.message,
      success: false
    };
  }
}

async function runApiTests() {
  console.log('🧪 Testing API Endpoints (without authentication)...\n');
  console.log('Note: All endpoints should return 401 Unauthorized\n');

  const endpoints = [
    { path: '/api/chat', method: 'POST', body: { message: 'test' } },
    { path: '/api/data', method: 'GET' },
    { path: '/api/update-permissions', method: 'POST', body: { assets: true } },
    { path: '/api/auth/user', method: 'GET' },
    { path: '/api/auth/profile', method: 'POST', body: { company: 'Test' } },
    { path: '/api/auth/preferences', method: 'POST', body: { theme: 'dark' } },
    { path: '/api/auth/migration-status', method: 'GET' }
  ];

  for (const endpoint of endpoints) {
    console.log(`Testing ${endpoint.method} ${endpoint.path}`);
    
    const result = await testEndpoint(endpoint.path, endpoint.method, endpoint.body);
    
    if (result.status === 401) {
      console.log('  ✅ Correctly returns 401 Unauthorized');
      console.log(`  📝 Response: ${JSON.stringify(result.data)}`);
    } else if (result.status === 0) {
      console.log('  ❌ Connection failed (server not running?)');
      console.log(`  📝 Error: ${result.error}`);
    } else {
      console.log(`  ⚠️  Unexpected status: ${result.status}`);
      console.log(`  📝 Response: ${JSON.stringify(result.data)}`);
    }
    
    console.log('');
  }

  console.log('✅ API Endpoint Testing Complete!');
  console.log('\n📋 Summary:');
  console.log('- All endpoints should return 401 when accessed without authentication');
  console.log('- This confirms that the withAuth middleware is working correctly');
  console.log('- To test with authentication, sign in through the app and use browser dev tools');
}

// Check if server is running first
async function checkServer() {
  try {
    const response = await fetch(`${baseUrl}/api/data`);
    return true;
  } catch (error) {
    return false;
  }
}

async function main() {
  const serverRunning = await checkServer();
  
  if (!serverRunning) {
    console.log('❌ Server is not running on http://localhost:3000');
    console.log('💡 Start the server with: npm run dev');
    console.log('💡 Then run this script again to test the API endpoints');
    return;
  }

  await runApiTests();
}

main().catch(console.error);