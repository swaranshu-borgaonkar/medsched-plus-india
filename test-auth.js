import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://dnyymepvdyscpbnhwhmj.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRueXltZXB2ZHlzY3Bobmh3aG1qIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTExMzc1MzQsImV4cCI6MjA2NjcxMzUzNH0.iAlpk4jaHjJHU5gyyyVF7fXntofrCLDDjVvBD1zSeKU'

const supabase = createClient(supabaseUrl, supabaseAnonKey)

console.log('🔐 Testing Supabase Authentication...\n')

async function testAuth() {
  console.log('1. Testing API key validity...')
  try {
    // Test 1: Simple table query to verify API key
    const { data, error } = await supabase
      .from('user_profiles')
      .select('id')
      .limit(1)
    
    if (error) {
      console.log('❌ API Key Error:', error.message)
      if (error.message.includes('Invalid API key')) {
        console.log('🚫 The anon key appears to be invalid or expired')
        return
      }
    } else {
      console.log('✅ API key is valid')
    }
  } catch (err) {
    console.log('❌ Connection Error:', err.message)
    return
  }

  console.log('\n2. Testing password reset functionality...')
  try {
    // Test 2: Password reset (this should work even with non-existent email)
    const { data, error } = await supabase.auth.resetPasswordForEmail('test@example.com', {
      redirectTo: 'http://localhost:3001/reset-password'
    })
    
    if (error) {
      console.log('❌ Password reset error:', error.message)
    } else {
      console.log('✅ Password reset function works (even for non-existent email)')
    }
  } catch (err) {
    console.log('❌ Password reset exception:', err.message)
  }

  console.log('\n3. Testing signup functionality...')
  try {
    // Test 3: Signup with test email (will likely fail as user exists, but should not be API key error)
    const { data, error } = await supabase.auth.signUp({
      email: 'test-' + Date.now() + '@example.com',
      password: 'testpass123',
      options: {
        data: {
          first_name: 'Test',
          last_name: 'User'
        }
      }
    })
    
    if (error) {
      if (error.message.includes('Invalid API key')) {
        console.log('❌ API Key Error during signup:', error.message)
      } else {
        console.log('✅ Signup API works (error is expected):', error.message)
      }
    } else {
      console.log('✅ Signup successful (test email created)')
    }
  } catch (err) {
    console.log('❌ Signup exception:', err.message)
  }

  console.log('\n4. Testing signin functionality...')
  try {
    // Test 4: Signin with invalid credentials
    const { data, error } = await supabase.auth.signInWithPassword({
      email: 'test@example.com',
      password: 'wrongpassword'
    })
    
    if (error) {
      if (error.message.includes('Invalid API key')) {
        console.log('❌ API Key Error during signin:', error.message)
      } else {
        console.log('✅ Signin API works (invalid credentials error is expected):', error.message)
      }
    } else {
      console.log('✅ Signin successful (unexpected)')
    }
  } catch (err) {
    console.log('❌ Signin exception:', err.message)
  }

  console.log('\n=== AUTH TEST SUMMARY ===')
  console.log('If you see "Invalid API key" errors above, the anon key needs to be refreshed.')
  console.log('If you see other errors (like "Invalid login credentials"), the API key is working.')
}

testAuth().catch(console.error)