import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import type { School, Student } from '../types';

interface Props {
  onRegisterSuccess: (student: Student) => void;
}

export const RegistrationForm: React.FC<Props> = ({ onRegisterSuccess }) => {
  const [schools, setSchools] = useState<School[]>([]);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [schoolId, setSchoolId] = useState('');
  const [stream, setStream] = useState('Computer Science');
  const [targetDegree, setTargetDegree] = useState('B.Sc Computer Science');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function loadSchools() {
      const { data, error } = await supabase
        .from('schools')
        .select('id, name, district');
      if (!error && data) {
        setSchools(data as School[]);
      }
    }
    loadSchools();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (phone.trim().length < 10) {
      alert('Please enter a valid 10-digit mobile number');
      return;
    }

    setLoading(true);
    const { data, error } = await supabase
      .from('students')
      .insert([
        {
          full_name: fullName.trim(),
          phone_number: phone.trim(),
          school_id: schoolId || null,
          stream,
          target_degree: targetDegree,
        },
      ])
      .select()
      .single();

    setLoading(false);

    if (error) {
      alert('Error saving details: ' + error.message);
    } else if (data) {
      onRegisterSuccess(data as Student);
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white p-6 rounded-2xl shadow-lg border border-slate-100 mt-6">
      <div className="text-center mb-6">
        <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Karpi AI +2 Portal</h1>
        <p className="text-sm text-slate-500 mt-1">Tamil Nadu State Board Practice & Assessment</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
            Student Name / மாணவர் பெயர் *
          </label>
          <input
            required
            type="text"
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm text-slate-900"
            placeholder="e.g. S. Murugan"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
            WhatsApp / Mobile Number *
          </label>
          <input
            required
            type="tel"
            maxLength={10}
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm text-slate-900"
            placeholder="10-digit mobile number"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
            School / பள்ளி
          </label>
          <select
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white text-slate-900"
            value={schoolId}
            onChange={(e) => setSchoolId(e.target.value)}
          >
            <option value="">-- Select School --</option>
            {schools.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.district})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
            12th Stream / பிரிவு
          </label>
          <select
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white text-slate-900"
            value={stream}
            onChange={(e) => setStream(e.target.value)}
          >
            <option value="Computer Science">Computer Science</option>
            <option value="Bio-Maths">Biology - Mathematics</option>
            <option value="Commerce">Commerce / Accountancy</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
            Preferred Degree After +2 / விருப்பமான படிப்பு
          </label>
          <select
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white text-slate-900"
            value={targetDegree}
            onChange={(e) => setTargetDegree(e.target.value)}
          >
            <option value="B.Sc Computer Science">B.Sc Computer Science</option>
            <option value="BCA">BCA (Cloud & AI)</option>
            <option value="B.Sc Artificial Intelligence">B.Sc Artificial Intelligence</option>
            <option value="B.Com">B.Com / B.Com CA</option>
            <option value="B.Sc Mathematics">B.Sc Mathematics</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-lg transition text-sm shadow-sm cursor-pointer disabled:opacity-50"
        >
          {loading ? 'Starting...' : 'Start Assessment / தேர்வை தொடங்குக'}
        </button>
      </form>
    </div>
  );
};