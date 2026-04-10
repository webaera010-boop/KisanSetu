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
  
  // Replace bg-black/50 with bg-foreground/5
  content = content.replace(/bg-black\/50/g, 'bg-foreground/5');
  // Replace bg-black/40 with bg-foreground/5
  content = content.replace(/bg-black\/40/g, 'bg-foreground/5');
  // Replace bg-black/30 with bg-foreground/5
  content = content.replace(/bg-black\/30/g, 'bg-foreground/5');
  // Replace bg-black/20 with bg-foreground/5
  content = content.replace(/bg-black\/20/g, 'bg-foreground/5');

  if (content !== original) {
    fs.writeFileSync(file, content, 'utf8');
    console.log(`Updated ${file}`);
  }
});
