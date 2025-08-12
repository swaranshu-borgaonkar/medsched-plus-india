import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://dnyymepvdyscpbnhwhmj.supabase.co'
const serviceRoleKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRueXltZXB2ZHlzY3Bobmh3aG1qIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MTEzNzUzNCwiZXhwIjoyMDY2NzEzNTM0fQ.g6tbNq90U3abxWgcEc0OoqaiNOQEe6n1TREu0whpUM0'

console.log('🔍 ENTERPRISE SCHEMA ANALYSIS - Production Database Structure\n')

const supabase = createClient(supabaseUrl, serviceRoleKey)

async function analyzeProductionSchema() {
  // Core healthcare tables that need analysis
  const coreTables = [
    'user_profiles',
    'patients', 
    'doctors',
    'appointments',
    'prescriptions',
    'notifications',
    'payments',
    'hospitals',
    'medical_records',
    'consultations'
  ]

  const schemaMap = {}

  console.log('=== DISCOVERING ACTUAL PRODUCTION SCHEMA ===\n')

  for (const tableName of coreTables) {
    console.log(`📋 Analyzing ${tableName.toUpperCase()} table...`)
    
    try {
      // Method 1: Try to get actual data to see structure
      const { data: sampleData, error: dataError } = await supabase
        .from(tableName)
        .select('*')
        .limit(1)

      if (!dataError && sampleData && sampleData.length > 0) {
        const actualColumns = Object.keys(sampleData[0])
        schemaMap[tableName] = {
          exists: true,
          columns: actualColumns,
          sampleData: sampleData[0],
          recordCount: 'unknown'
        }
        
        console.log(`✅ ${tableName}: ${actualColumns.length} columns found`)
        console.log(`   Columns: ${actualColumns.join(', ')}`)
        
        // Get record count
        const { count } = await supabase
          .from(tableName)
          .select('*', { count: 'exact', head: true })
        
        schemaMap[tableName].recordCount = count || 0
        console.log(`   Records: ${count || 0}`)
      } 
      else if (dataError && dataError.message.includes('does not exist')) {
        schemaMap[tableName] = { exists: false, error: 'Table does not exist' }
        console.log(`❌ ${tableName}: Table does not exist`)
      }
      else if (!dataError && (!sampleData || sampleData.length === 0)) {
        // Table exists but empty - try to get column info via insert attempt
        console.log(`⚠️  ${tableName}: Table exists but empty, attempting to discover schema...`)
        
        const { error: insertError } = await supabase
          .from(tableName)
          .insert({})
          .select()

        if (insertError) {
          // Parse error message to extract required columns
          const errorMsg = insertError.message
          if (errorMsg.includes('null value in column')) {
            const requiredColumns = []
            const matches = errorMsg.match(/null value in column "([^"]+)"/g)
            if (matches) {
              matches.forEach(match => {
                const column = match.match(/"([^"]+)"/)[1]
                requiredColumns.push(column)
              })
            }
            
            schemaMap[tableName] = {
              exists: true,
              columns: requiredColumns,
              recordCount: 0,
              note: 'Schema discovered from required columns'
            }
            console.log(`   Required columns: ${requiredColumns.join(', ')}`)
          } else {
            schemaMap[tableName] = {
              exists: true,
              columns: [],
              recordCount: 0,
              error: errorMsg
            }
            console.log(`   Error: ${errorMsg}`)
          }
        }
      }
      else {
        schemaMap[tableName] = {
          exists: true,
          columns: [],
          recordCount: 0,
          error: dataError?.message || 'Unknown error'
        }
        console.log(`❌ ${tableName}: ${dataError?.message || 'Unknown error'}`)
      }

    } catch (error) {
      schemaMap[tableName] = {
        exists: false,
        error: error.message
      }
      console.log(`❌ ${tableName}: Exception - ${error.message}`)
    }
    
    console.log('')
  }

  console.log('\n=== PRODUCTION SCHEMA MAPPING COMPLETE ===\n')

  // Generate component mapping suggestions
  console.log('=== COMPONENT TO DATABASE MAPPING ===\n')

  Object.entries(schemaMap).forEach(([table, info]) => {
    if (info.exists && info.columns && info.columns.length > 0) {
      console.log(`${table.toUpperCase()}:`)
      console.log(`  Status: ✅ ${info.recordCount} records`)
      console.log(`  Columns: ${info.columns.join(', ')}`)
      
      // Suggest component mappings
      if (table === 'user_profiles') {
        console.log('  🔧 Component Updates Needed:')
        if (!info.columns.includes('email')) {
          console.log('    - ProfileSettings: Remove email field or map to existing column')
        }
        if (!info.columns.includes('role')) {
          console.log('    - AuthContext: Map role field to correct column')
        }
      }
      
      if (table === 'doctors') {
        console.log('  🔧 Component Updates Needed:')
        if (!info.columns.includes('specialization')) {
          const possibleColumns = info.columns.filter(col => 
            col.includes('special') || col.includes('dept') || col.includes('category')
          )
          if (possibleColumns.length > 0) {
            console.log(`    - Map specialization to: ${possibleColumns.join(' or ')}`)
          } else {
            console.log('    - Add specialization column to database')
          }
        }
      }
      
      if (table === 'notifications') {
        console.log('  🔧 Component Updates Needed:')
        if (!info.columns.includes('read_status')) {
          const possibleColumns = info.columns.filter(col => 
            col.includes('read') || col.includes('status') || col.includes('seen')
          )
          if (possibleColumns.length > 0) {
            console.log(`    - Map read_status to: ${possibleColumns.join(' or ')}`)
          } else {
            console.log('    - Add read_status column to database')
          }
        }
      }
      
      console.log('')
    }
  })

  // Output as JSON for programmatic use
  console.log('=== SCHEMA MAP (JSON) ===')
  console.log(JSON.stringify(schemaMap, null, 2))

  return schemaMap
}

analyzeProductionSchema().catch(console.error)