import React, { useState } from 'react';
import { useLms } from '../context/LmsContext';
import {
  GraduationCap,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  Lock,
  Unlock,
  FileText,
  ArrowRight,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Link as LinkIcon,
} from 'lucide-react';

export default function CoursesView() {
  const {
    courses,
    documents,
    openInReader,
    toggleModuleComplete,
    currentUser,
    userRole,
  } = useLms();

  const [expandedCourse, setExpandedCourse] = useState('cs401');

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <GraduationCap className="h-6 w-6 text-indigo-400" />
            <span>Course Curriculum & Reading Materials</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Curriculum modules linked directly to zero-trust PDFs hosted on SuperShelf.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-mono px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300">
            {courses.length} Courses Available
          </span>
        </div>
      </div>

      {/* Courses Accordion / List */}
      <div className="space-y-4">
        {courses.map((course) => {
          const isExpanded = expandedCourse === course.id;
          const completedModules = course.modules.filter((m) => m.isComplete).length;
          const percent = Math.round((completedModules / course.modules.length) * 100);

          return (
            <div
              key={course.id}
              className={`rounded-3xl border transition-all ${
                isExpanded
                  ? 'bg-slate-900/90 border-indigo-500/40 shadow-2xl'
                  : 'bg-slate-900/50 border-slate-800 hover:border-slate-700'
              }`}
            >
              {/* Course Header Banner */}
              <div
                onClick={() => setExpandedCourse(isExpanded ? null : course.id)}
                className="p-5 sm:p-6 cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  <div className="h-12 w-12 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center shrink-0">
                    <BookOpen className="h-6 w-6 text-indigo-400" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                        {course.code}
                      </span>
                      <span className="text-xs text-slate-400">• {course.credits} Credits</span>
                      <span className="text-xs text-slate-400">• {course.instructor}</span>
                    </div>
                    <h3 className="text-lg font-bold text-white hover:text-indigo-300 transition-colors">
                      {course.title}
                    </h3>
                    <p className="text-xs text-slate-400 line-clamp-1">{course.description}</p>
                  </div>
                </div>

                {/* Progress & Expand toggle */}
                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right">
                    <div className="text-xs font-bold text-white">{percent}% Complete</div>
                    <div className="text-[11px] text-slate-400">
                      {completedModules} of {course.modules.length} lessons
                    </div>
                  </div>

                  <div className="h-8 w-8 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:text-white transition">
                    {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </div>
                </div>
              </div>

              {/* Course Modules List (Expanded) */}
              {isExpanded && (
                <div className="p-5 sm:p-6 pt-0 border-t border-slate-800/80 space-y-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400 pt-4">
                    Syllabus Modules & Assigned SuperShelf Readings
                  </div>

                  <div className="space-y-3">
                    {course.modules.map((module, idx) => {
                      // Lookup linked SuperShelf document
                      const linkedDoc = documents.find((d) => d.id === module.documentId);

                      return (
                        <div
                          key={module.id}
                          className={`p-4 rounded-2xl border transition flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                            module.isComplete
                              ? 'bg-slate-950/60 border-emerald-500/20'
                              : 'bg-slate-950/80 border-slate-800/90 hover:border-slate-700'
                          }`}
                        >
                          {/* Module Info */}
                          <div className="flex items-start gap-3 flex-1">
                            <button
                              onClick={() => toggleModuleComplete(course.id, module.id)}
                              className="mt-0.5 text-slate-500 hover:text-emerald-400 transition"
                              title={module.isComplete ? 'Mark as incomplete' : 'Mark as completed'}
                            >
                              {module.isComplete ? (
                                <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                              ) : (
                                <Circle className="h-5 w-5 text-slate-600" />
                              )}
                            </button>

                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold text-slate-400">
                                  Lesson {idx + 1}
                                </span>
                                <span className="text-[10px] text-slate-500">• {module.duration}</span>
                              </div>
                              <h4 className="text-sm font-bold text-white">{module.title}</h4>

                              {/* Outcomes */}
                              {module.learningOutcomes && (
                                <ul className="text-[11px] text-slate-400 list-disc list-inside space-y-0.5 pt-1">
                                  {module.learningOutcomes.map((outcome, oIdx) => (
                                    <li key={oIdx} className="line-clamp-1">{outcome}</li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          </div>

                          {/* Linked SuperShelf PDF Resource */}
                          <div className="flex items-center gap-3 shrink-0">
                            {linkedDoc ? (
                              <div className="flex items-center gap-2.5 p-2 px-3 rounded-xl bg-slate-900 border border-indigo-500/20 max-w-xs">
                                <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400">
                                  <FileText className="h-4 w-4" />
                                </div>
                                <div className="text-left overflow-hidden">
                                  <div className="text-xs font-semibold text-slate-200 truncate">
                                    {linkedDoc.title}
                                  </div>
                                  <div className="text-[10px] text-slate-400 flex items-center gap-1.5">
                                    <span>{linkedDoc.numPages} Pages</span>
                                    <span>•</span>
                                    {linkedDoc.isPublic ? (
                                      <span className="text-slate-400">Public</span>
                                    ) : (
                                      <span className="text-amber-400 flex items-center gap-0.5">
                                        <Lock className="h-2.5 w-2.5" /> DRM
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <div className="text-xs text-slate-500 italic">
                                Document ID: {module.documentId}
                              </div>
                            )}

                            {/* Read in LMS Button */}
                            <button
                              onClick={() => openInReader(linkedDoc || { id: module.documentId, title: module.title, numPages: 10 }, course)}
                              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition flex items-center gap-1.5 shadow-md shadow-indigo-600/20"
                            >
                              <BookOpen className="h-3.5 w-3.5" />
                              <span>Read in LMS</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
