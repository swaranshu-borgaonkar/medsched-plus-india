import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://dnyymepvdyscpbnhwhmj.supabase.co'
const serviceRoleKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRueXltZXB2ZHlzY3Bibmh3aG1qIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MTEzNzUzNCwiZXhwIjoyMDY2NzEzNTM0fQ.g6tbNq90U3abxWgcEc0OoqaiNOQEe6n1TREu0whpUM0'

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

console.log('🔍 ENTERPRISE SCHEMA DISCOVERY - Real Database Structure\n')

async function discoverSchema() {
  // Start with known working tables from our previous testing
  const testTables = [
    'user_profiles',
    'patients', 
    'doctors',
    'appointments',
    'notifications',
    'prescriptions'
  ]

  console.log('=== TESTING DATABASE CONNECTION ===\n')
  
  for (const tableName of testTables) {
    console.log(`📋 Testing ${tableName.toUpperCase()}...`)
    
    try {
      // Try to get sample data to discover column structure
      const { data, error, count } = await supabase
        .from(tableName)
        .select('*', { count: 'exact' })
        .limit(1)

      if (error) {
        console.log(`❌ ${tableName}: ${error.message}`)
        console.log(`   Code: ${error.code}`)
      } else {
        console.log(`✅ ${tableName}: Success`)
        console.log(`   Records: ${count || 0}`)
        if (data && data.length > 0) {
          const columns = Object.keys(data[0])
          console.log(`   Columns (${columns.length}): ${columns.join(', ')}`)
          
          // Show sample data structure (first row, masked sensitive data)
          const sampleData = { ...data[0] }
          // Mask sensitive fields
          if (sampleData.email) sampleData.email = sampleData.email.replace(/.+@/, '***@')
          if (sampleData.phone) sampleData.phone = sampleData.phone.replace(/.{6}$/, '******')
          
          console.log(`   Sample: ${JSON.stringify(sampleData, null, 2)}`)
        } else {
          console.log(`   Empty table - attempting schema discovery...`)
          
          // Try to discover schema through information_schema if possible
          const { data: schemaData, error: schemaError } = await supabase
            .rpc('get_table_columns', { table_name: tableName })
            .limit(1)
            
          if (!schemaError && schemaData) {
            console.log(`   Schema info: ${JSON.stringify(schemaData)}`)
          }
        }
      }
      console.log('')
    } catch (err) {
      console.log(`❌ ${tableName}: Exception - ${err.message}`)
      console.log('')
    }
  }
  
  console.log('=== TESTING COMPONENT-SPECIFIC QUERIES ===\n')
  
  // Test specific queries that components are using
  const componentTests = [
    {
      name: 'ProfileSettings - user_profiles by user_id',
      query: () => supabase.from('user_profiles').select('*').eq('user_id', 'test-id').limit(1)
    },
    {
      name: 'NotificationCenter - notifications with read_status',
      query: () => supabase.from('notifications').select('*').eq('read_status', false).limit(1)
    },
    {
      name: 'Doctors - specialization field',
      query: () => supabase.from('doctors').select('specialization').limit(1)
    }
  ]
  
  for (const test of componentTests) {
    console.log(`🔍 ${test.name}`)
    try {
      const { data, error } = await test.query()
      if (error) {
        console.log(`   ❌ Error: ${error.message}`)
        if (error.message.includes('column') && error.message.includes('does not exist')) {
          const match = error.message.match(/column "([^"]+)" does not exist/)
          if (match) {
            console.log(`   📝 SCHEMA MISMATCH: Missing column "${match[1]}"`)
          }
        }
      } else {
        console.log(`   ✅ Query successful`)
        if (data && data.length > 0) {
          console.log(`   📊 Sample fields: ${Object.keys(data[0]).join(', ')}`)
        }
      }
    } catch (err) {
      console.log(`   ❌ Exception: ${err.message}`)
    }
    console.log('')
  }
}

discoverSchema().catch(console.error)