import React, { useState } from "react";
import { supabase } from "../lib/supabase";
import type { StudentLead, StudentStream, TestMode } from "../types/quiz";

interface Props {
  onStartQuiz: (lead: StudentLead, questionCount: number) => void;
}

const COURSES = [
  "B.Com (General)",
  "B.Com (Computer Applications)",
  "B.Sc. Computer Science",
  "B.Sc. Artificial Intelligence & ML",
  "B.Sc. Mathematics",
  "B.Sc. Zoology",
  "B.A. English / Tamil",
  "Undecided / Need Career Guidance",
  "Other (Please Specify in WhatsApp Message)",
];

export const RegistrationForm: React.FC<Props> = ({ onStartQuiz }) => {
  const isLabMode =
    new URLSearchParams(window.location.search).get("mode") === "lab";
  const defaultMode: TestMode = isLabMode ? "CAMPUS_LAB" : "QR_REMOTE";

  const [fullName, setFullName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [schoolName, setSchoolName] = useState("");
  const [fullAddress, setFullAddress] = useState("");
  const [adhaarNumber, setAdhaarNumber] = useState("");
  const [stream, setStream] = useState<StudentStream>("SCIENCE_MATHS");
  const [preferredCourse, setPreferredCourse] = useState(COURSES[0]);
  const [questionCount, setQuestionCount] = useState<number>(
    isLabMode ? 40 : 20,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const cleanName = fullName.trim();
    const cleanWhatsapp = whatsapp.trim();
    const cleanSchool = schoolName.trim();
    const cleanFullAddress = fullAddress.trim();
    const cleanAdhaarNumber = adhaarNumber.trim();
    if (!cleanName) {
      setError("Please enter your full name.");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(cleanWhatsapp)) {
      setError("Please enter a valid 10-digit WhatsApp mobile number.");
      return;
    }

    setLoading(true);
    try {
      const payload: StudentLead = {
        full_name: cleanName,
        whatsapp_number: cleanWhatsapp,
        school_name: cleanSchool,
        district_or_town: cleanFullAddress,
        stream,
        preferred_course: preferredCourse,
        test_mode: defaultMode,
        adhaar_number: cleanAdhaarNumber,
      };

      let schoolId: string | null = null;

      if (cleanSchool) {
        const { data: existingSchool } = await supabase
          .from("schools")
          .select("id")
          .ilike("name", cleanSchool)
          .maybeSingle();

        if (existingSchool?.id) {
          schoolId = existingSchool.id;
        } else {
          const { data: createdSchool, error: schoolErr } = await supabase
            .from("schools")
            .insert([{ name: cleanSchool, district: cleanFullAddress }])
            .select("id")
            .single();

          if (!schoolErr && createdSchool?.id) {
            schoolId = createdSchool.id;
          }
        }
      }

      const { data, error: dbError } = await supabase
        .from("students")
        .insert([
          {
            full_name: payload.full_name,
            phone_number: payload.whatsapp_number,
            school_id: schoolId,
            district: payload.district_or_town,
            stream: payload.stream,
            target_degree: payload.preferred_course,
            adhaar_number: payload.adhaar_number,
          },
        ])
        .select("id")
        .single();

      if (dbError) {
        console.warn("Student insert fallback:", dbError.message);
      }

      onStartQuiz({ ...payload, id: data?.id }, questionCount);
    } catch (err: any) {
      setError(err?.message || "Unable to register. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
      {/* Institutional Header */}
      <div className="bg-[#0F2537] text-white p-6 border-b-4 border-[#F2A900]">
        <div className="flex flex-col sm:flex-row items-center justify-start gap-5 text-center sm:text-left">
          {/* College Logo */}
          <div className="w-24 h-24 md:w-28 md:h-28 rounded-2xl bg-white shadow-lg ring-2 ring-[#F2A900]/60 flex items-center justify-center shrink-0 overflow-hidden">
            <img
              src="/Logo.png"
              alt="Brilliant College of Arts and Science Logo"
              className="w-full h-full object-contain scale-125 transition-transform"
            />
          </div>

          {/* College Title & Details */}
          <div className="min-w-0">
            <span className="inline-block bg-[#F2A900] text-[#0F2537] text-xs font-extrabold px-3 py-0.5 rounded-full uppercase tracking-wider mb-1.5">
              {isLabMode
                ? "On-Campus CBT Readiness Camp"
                : "Free Class 12 Online Mock Test"}
            </span>
            <h1 className="text-xl md:text-2xl font-extrabold tracking-tight leading-snug">
              BRILLIANT COLLEGE OF ARTS AND SCIENCE
            </h1>
            <p className="text-amber-300 text-xs md:text-sm font-medium mt-0.5">
              பிரில்லியண்ட் கலை மற்றும் அறிவியல் கல்லூரி, திருத்துறைப்பூண்டி
            </p>
            <p className="text-slate-300 text-xs mt-1">
              Tamil Nadu State Board (+2) Bilingual MCQ Self-Assessment Portal
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-6 md:p-8 space-y-5">
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
              Student Full Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Karthik S"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-[#0F2537] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
              WhatsApp Number *
            </label>
            <input
              type="tel"
              required
              maxLength={10}
              placeholder="10-digit mobile number"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value.replace(/\D/g, ""))}
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-[#0F2537] outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
              Higher Secondary School Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Govt. Hr. Sec. School"
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-[#0F2537] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
              Full Address *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Thiruthuraipoondi"
              value={fullAddress}
              onChange={(e) => setFullAddress(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-[#0F2537] outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
              Adhaar Number *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. 1234 5678 9012"
              value={adhaarNumber}
              onChange={(e) => setAdhaarNumber(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-[#0F2537] outline-none"
            />
          </div>
        </div>

        {/* Stream Selector */}
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase mb-2">
            Select Your Class 12 Group (பாடப்பிரிவு) *
          </label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setStream("SCIENCE_MATHS")}
              className={`p-3.5 rounded-xl border-2 text-left transition ${
                stream === "SCIENCE_MATHS"
                  ? "border-[#0F2537] bg-slate-50 ring-2 ring-[#0F2537]/20"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <div className="font-bold text-sm text-[#0F2537]">
                Maths / Computer Science
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                Maths • Physics • Chemistry • Comp. Science
              </div>
            </button>

            <button
              type="button"
              onClick={() => setStream("COMMERCE")}
              className={`p-3.5 rounded-xl border-2 text-left transition ${
                stream === "COMMERCE"
                  ? "border-[#0F2537] bg-slate-50 ring-2 ring-[#0F2537]/20"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <div className="font-bold text-sm text-[#0F2537]">
                Commerce Group (வணிகவியல்)
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                All 28 Units Comprehensive Commerce Bank
              </div>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
              Interested UG Degree After +2
            </label>
            <select
              value={preferredCourse}
              onChange={(e) => setPreferredCourse(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-[#0F2537] outline-none"
            >
              {COURSES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
              Number of Questions
            </label>
            <select
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-[#0F2537] outline-none"
            >
              <option value={20}>20 Questions (20 Mins Quick Practice)</option>
              <option value={40}>40 Questions (40 Mins Standard CBT)</option>
              <option value={60}>60 Questions (60 Mins Full Exam Mode)</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3.5 bg-[#0F2537] hover:bg-[#1a3a54] text-white font-bold rounded-xl shadow-lg transition flex items-center justify-center gap-2 text-base cursor-pointer"
        >
          {loading ? "Preparing Question Paper..." : "Start Mock Test Now →"}
        </button>
      </form>
    </div>
  );
};
