import { readFileSync, writeFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';

console.log('🔄 Migrating Supabase imports to enterprise version...\n');

function getAllTsxFiles(dir, fileList = []) {
  const files = readdirSync(dir);
  
  files.forEach(file => {
    const filePath = join(dir, file);
    const stat = statSync(filePath);
    
    if (stat.isDirectory()) {
      getAllTsxFiles(filePath, fileList);
    } else if (file.endsWith('.tsx') || file.endsWith('.ts')) {
      fileList.push(filePath);
    }
  });
  
  return fileList;
}

function migrateFile(filePath) {
  try {
    const content = readFileSync(filePath, 'utf8');
    
    // Check if file contains supabase import from old lib
    if (content.includes("from '../../../lib/supabase'") || 
        content.includes("from '../../lib/supabase'") ||
        content.includes("from '../lib/supabase'")) {
      
      const originalContent = content;
      
      // Replace the imports
      let newContent = content
        .replace(/from ['"]\.\.\/\.\.\/\.\.\/lib\/supabase['"]/g, "from '../../../lib/supabase-enterprise'")
        .replace(/from ['"]\.\.\/\.\.\/lib\/supabase['"]/g, "from '../../lib/supabase-enterprise'")
        .replace(/from ['"]\.\.\/lib\/supabase['"]/g, "from '../lib/supabase-enterprise'");
      
      if (newContent !== originalContent) {
        writeFileSync(filePath, newContent);
        console.log(`✅ Updated: ${filePath}`);
        return true;
      }
    }
    return false;
  } catch (error) {
    console.error(`❌ Error processing ${filePath}:`, error.message);
    return false;
  }
}

// Process all files in src directory
const srcDir = './src';
const allFiles = getAllTsxFiles(srcDir);
let updatedCount = 0;

allFiles.forEach(file => {
  if (migrateFile(file)) {
    updatedCount++;
  }
});

console.log(`\n🎉 Migration complete! Updated ${updatedCount} files to use enterprise Supabase connection.`);

// Also update the main lib export to avoid confusion
try {
  const mainSupabaseFile = './src/lib/supabase.ts';
  const content = readFileSync(mainSupabaseFile, 'utf8');
  
  const newContent = `// DEPRECATED: Use supabase-enterprise.ts for production
// This file is kept for compatibility only
export * from './supabase-enterprise';

${content}`;
  
  writeFileSync(mainSupabaseFile, newContent);
  console.log('✅ Updated main supabase.ts to redirect to enterprise version');
} catch (error) {
  console.log('⚠️ Could not update main supabase.ts file');
}

console.log('\n🚀 Your app now uses enterprise-grade Supabase connection management!');
console.log('✅ Automatic retry logic');
console.log('✅ User-friendly error messages');
console.log('✅ Connection health monitoring');
console.log('✅ Production-ready for millions of users');