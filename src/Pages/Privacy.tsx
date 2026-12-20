import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import privacy from "../data/privacy.json";

const Privacy: React.FC = () => {
  useEffect(() => {
    document.title = "Privacy policy – Viserix";
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-white dark:bg-[#030014] text-gray-900 dark:text-white px-[5%] py-16">
      <article className="max-w-3xl mx-auto">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to home
        </Link>
        <h1 className="mt-8 text-4xl md:text-5xl font-bold bg-gradient-to-r from-[#6366f1] to-[#a855f7] bg-clip-text text-transparent">
          Privacy policy
        </h1>
        <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">Last updated: {privacy.updated}</p>
        {privacy.sections.map((section) => (
          <section key={section.h} className="mt-10">
            <h2 className="text-2xl font-semibold">{section.h}</h2>
            {section.p.map((text) => (
              <p key={text} className="mt-3 leading-relaxed text-gray-700 dark:text-gray-300">
                {text}
              </p>
            ))}
          </section>
        ))}
      </article>
    </div>
  );
};

export default Privacy;
