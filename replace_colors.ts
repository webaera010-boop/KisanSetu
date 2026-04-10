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
  
  // Replace text-white with text-foreground
  content = content.replace(/text-white/g, 'text-foreground');
  
  // Replace bg-white/x with bg-foreground/x
  content = content.replace(/bg-white\/5/g, 'bg-foreground/5');
  content = content.replace(/bg-white\/10/g, 'bg-foreground/10');
  content = content.replace(/bg-white\/20/g, 'bg-foreground/20');
  content = content.replace(/bg-white\/30/g, 'bg-foreground/30');
  content = content.replace(/bg-white\/40/g, 'bg-foreground/40');
  content = content.replace(/bg-white\/50/g, 'bg-foreground/50');
  
  // Replace border-white/x with border-foreground/x
  content = content.replace(/border-white\/5/g, 'border-foreground/5');
  content = content.replace(/border-white\/10/g, 'border-foreground/10');
  content = content.replace(/border-white\/20/g, 'border-foreground/20');
  content = content.replace(/border-white\/30/g, 'border-foreground/30');
  
  // Replace text-gray-400 with text-foreground/60
  content = content.replace(/text-gray-400/g, 'text-foreground/60');
  // Replace text-gray-500 with text-foreground/50
  content = content.replace(/text-gray-500/g, 'text-foreground/50');

  if (content !== original) {
    fs.writeFileSync(file, content, 'utf8');
    console.log(`Updated ${file}`);
  }
});
