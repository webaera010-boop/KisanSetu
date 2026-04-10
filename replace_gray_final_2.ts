import fs from 'fs';
import path from 'path';

function walk(dir: string): string[] {
  let results: string[] = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) {
      results = results.concat(walk(file));
    } else if (file.endsWith('.tsx') || file.endsWith('.ts')) {
      results.push(file);
    }
  });
  return results;
}

const files = walk('./src');

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let original = content;
  
  content = content.replace(/border-gray-800/g, 'border-foreground/10');
  content = content.replace(/border-gray-200/g, 'border-foreground/10');
  content = content.replace(/border-gray-400/g, 'border-foreground/20');
  content = content.replace(/border-gray-500/g, 'border-foreground/20');
  content = content.replace(/bg-gray-700/g, 'bg-foreground/10');

  if (content !== original) {
    fs.writeFileSync(file, content, 'utf8');
    console.log(`Updated ${file}`);
  }
});
