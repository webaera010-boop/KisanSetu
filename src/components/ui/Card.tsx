import React from 'react';

export function Card({ children, className = '', ...props }: { children: React.ReactNode, className?: string } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div 
      className={`glass-card p-6 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
