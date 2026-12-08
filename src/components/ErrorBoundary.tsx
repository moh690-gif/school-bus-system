"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || "حدث خطأ غير متوقع أثناء عرض هذه الواجهة.",
    };
  }

  handleRecover = () => {
    this.setState({ hasError: false, message: "" });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto my-8 max-w-xl rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 text-center shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FFF3EE] text-[#E85D2A]">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-extrabold text-[#111827]">
            {this.props.fallbackTitle || "تعذر تحميل هذا القسم مؤقتاً"}
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            تمت حماية باقي المنصة من التوقف. يمكنك استعادة الواجهة فوراً أو العودة للصفحة الرئيسية.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={this.handleRecover}
              className="inline-flex items-center gap-2 rounded-full bg-[#1B5DA6] px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#111827]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>استعادة فورية</span>
            </button>
            <Link
              href="/"
              className="rounded-full border border-slate-200 bg-[#F4F5F7] px-5 py-2.5 text-xs font-bold text-[#111827]"
            >
              الصفحة الرئيسية
            </Link>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
