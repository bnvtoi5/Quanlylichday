import React from 'react';

export default function OfficialSignatures({ meta, dateText }) {
  const { signatories, location } = meta;
  return (
    <div className="mt-6 pt-4 border-t border-slate-200 px-6 pb-8 bg-white rounded-b-xl">
      <div className="grid grid-cols-3 gap-6 text-center text-sm">
        <div className="pt-6">
          <div className="font-bold text-slate-900 uppercase tracking-wide">
            {signatories.principalTitle}
          </div>
          <div className="h-16" />
          <div className="font-bold text-slate-900 uppercase">{signatories.principalName}</div>
        </div>
        <div className="pt-6">
          <div className="font-bold text-slate-900 uppercase tracking-wide">
            {signatories.academicTitle}
          </div>
          <div className="h-16" />
          <div className="font-bold text-slate-900 uppercase">{signatories.academicName}</div>
        </div>
        <div>
          <div className="italic text-slate-600 text-xs mb-1">
            {dateText || `${location}, ngày ... tháng ... năm ...`}
          </div>
          <div className="font-bold text-slate-900 uppercase tracking-wide">
            {signatories.deanTitle}
          </div>
          <div className="h-16" />
          <div className="font-bold text-slate-900 uppercase">{signatories.deanName}</div>
        </div>
      </div>
    </div>
  );
}
