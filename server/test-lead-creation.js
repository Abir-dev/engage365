const fetch = require('node-fetch');

// Test data for lead creation
const testLeadData = {
  leadId: "TEST-001",
  date: "2025-01-09",
  leadType: "DIRECT_LEAD",
  customerName: "Test Customer",
  contactNumber: "1234567890",
  alternativeNo: "0987654321",
  emailId: "test@example.com",
  education: "Bachelor's",
  passOutYear: "2020",
  productOfInterest: "Launchpad",
  followUpDate: "2025-01-16",
  currentStatus: "FRESH_LEAD",
  remarks: "Test lead for import functionality",
  leadModifiedBy: null,
  
  // Legacy fields
  firstName: "Test",
  lastName: "Customer",
  email: "test@example.com",
  phone: "1234567890",
  company: "Test Company",
  source: "DIRECT_LEAD",
  status: "FRESH_LEAD",
  
  // Required field
  createdById: "test-user-id" // This will need to be a real user ID
};

async function testLeadCreation() {
  try {
    console.log('Testing lead creation...');
    console.log('Test data:', JSON.stringify(testLeadData, null, 2));
    
    const response = await fetch('http://localhost:5000/api/leads', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer test-token' // This will need to be a real token
      },
      body: JSON.stringify(testLeadData)
    });
    
    console.log('Response status:', response.status);
    console.log('Response headers:', response.headers.raw());
    
    const responseText = await response.text();
    console.log('Response body:', responseText);
    
    if (response.ok) {
      console.log('✅ Lead creation test passed!');
    } else {
      console.log('❌ Lead creation test failed!');
    }
    
  } catch (error) {
    console.error('❌ Test failed with error:', error.message);
  }
}

// Run the test
testLeadCreation();
