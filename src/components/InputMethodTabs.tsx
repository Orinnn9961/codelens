'use client';

interface InputMethodTabsProps {
  active: 'paste' | 'github_url';
  onChange: (method: 'paste' | 'github_url') => void;
}

const TABS = [
  { key: 'paste' as const, label: '📝 粘贴代码', icon: '📝' },
  { key: 'github_url' as const, label: '🔗 GitHub URL', icon: '🔗' },
];

export default function InputMethodTabs({ active, onChange }: InputMethodTabsProps) {
  return (
    <div className="flex gap-1 p-1 bg-surface-raised rounded-lg border border-white/5">
      {TABS.map(tab => (
        <button
          key={tab.key}
          onClick={() => onChange(tab.key)}
          className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-all duration-150 ${
            active === tab.key
              ? 'bg-accent text-white shadow-lg shadow-accent/20'
              : 'text-text-secondary hover:text-text-primary hover:bg-white/5'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
