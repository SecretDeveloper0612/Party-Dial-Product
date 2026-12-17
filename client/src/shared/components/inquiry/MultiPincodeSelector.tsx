'use client';

import React, { useState } from 'react';
import { MapPin, Plus, X } from 'lucide-react';

export interface PincodeItem {
  pincode: string;
  locality: string;
}

const KNOWN_PINCODES: PincodeItem[] = [
  { pincode: '263139', locality: 'Haldwani' },
  { pincode: '263140', locality: 'Haldwani' },
  { pincode: '263141', locality: 'Haldwani' },
  { pincode: '263001', locality: 'Nainital' },
  { pincode: '248001', locality: 'Dehradun' },
  { pincode: '249201', locality: 'Rishikesh' },
  { pincode: '110001', locality: 'New Delhi' },
  { pincode: '110016', locality: 'South Delhi' },
  { pincode: '122001', locality: 'Gurugram' },
  { pincode: '201301', locality: 'Noida' },
  { pincode: '400001', locality: 'Mumbai' },
  { pincode: '400050', locality: 'Bandra, Mumbai' },
  { pincode: '560001', locality: 'Bengaluru' },
  { pincode: '302001', locality: 'Jaipur' },
  { pincode: '313001', locality: 'Udaipur' },
  { pincode: '160017', locality: 'Chandigarh' },
];

interface MultiPincodeSelectorProps {
  selected: PincodeItem[];
  onChange: (items: PincodeItem[]) => void;
}

export default function MultiPincodeSelector({
  selected,
  onChange,
}: MultiPincodeSelectorProps) {
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');

  const addPincode = (item: PincodeItem) => {
    if (!/^\d{6}$/.test(item.pincode)) {
      setError('Please enter a valid 6-digit Indian pincode.');
      return;
    }
    if (selected.some((s) => s.pincode === item.pincode)) {
      setError('This pincode is already selected.');
      return;
    }
    onChange([...selected, item]);
    setQuery('');
    setError('');
  };

  const removePincode = (pincode: string) => {
    onChange(selected.filter((s) => s.pincode !== pincode));
  };

  const suggestions = query.trim()
    ? KNOWN_PINCODES.filter(
        (p) =>
          !selected.some((s) => s.pincode === p.pincode) &&
          (p.pincode.includes(query.trim()) ||
            p.locality.toLowerCase().includes(query.trim().toLowerCase()))
      ).slice(0, 6)
    : [];

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <MapPin
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#E11D47] pointer-events-none"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setError('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                const trimmed = query.trim();
                if (/^\d{6}$/.test(trimmed)) {
                  const match = KNOWN_PINCODES.find((p) => p.pincode === trimmed);
                  addPincode(match || { pincode: trimmed, locality: 'Selected Area' });
                } else if (suggestions.length > 0) {
                  addPincode(suggestions[0]);
                } else {
                  setError('Enter a valid 6-digit pincode or pick a locality.');
                }
              }
            }}
            placeholder="Search pincode (e.g. 263139) or city..."
            aria-label="Search pincode or locality"
            className="w-full h-11 pl-9 pr-3 bg-white border border-[#EAEAEA] rounded-xl text-sm text-[#202124] placeholder:text-[#777777] focus:outline-none focus:border-[#E11D47]"
          />
        </div>
        {/^\d{6}$/.test(query.trim()) && (
          <button
            type="button"
            onClick={() => {
              const trimmed = query.trim();
              const match = KNOWN_PINCODES.find((p) => p.pincode === trimmed);
              addPincode(match || { pincode: trimmed, locality: 'Selected Area' });
            }}
            className="h-11 px-3.5 rounded-xl bg-[#E11D47] hover:bg-[#be123c] text-white text-xs font-semibold flex items-center gap-1 shrink-0"
          >
            <Plus size={14} />
            <span>Add</span>
          </button>
        )}
      </div>

      {suggestions.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {suggestions.map((item) => (
            <button
              key={item.pincode}
              type="button"
              onClick={() => addPincode(item)}
              className="px-2.5 py-1 rounded-lg bg-[#F8F9FA] hover:bg-rose-50 border border-[#EAEAEA] hover:border-[#E11D47]/40 text-xs text-[#202124] transition-colors"
            >
              {item.pincode} — {item.locality}
            </button>
          ))}
        </div>
      )}

      {error && <p className="text-xs text-[#E11D47] font-medium">{error}</p>}

      {selected.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-1">
          {selected.map((item) => (
            <span
              key={item.pincode}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-xs font-semibold text-[#E11D47]"
            >
              <span>
                {item.pincode} — {item.locality}
              </span>
              <button
                type="button"
                onClick={() => removePincode(item.pincode)}
                aria-label={`Remove ${item.pincode}`}
                className="hover:text-[#be123c]"
              >
                <X size={13} />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
