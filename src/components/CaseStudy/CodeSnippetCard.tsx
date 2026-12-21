import React, { useEffect, useRef, useState } from 'react';
import { Copy, FileCode2 } from 'lucide-react';
import { AnimatedCheckmark } from '../ui/AnimatedCheckmark';
import { useToast } from '../ui/ToastProvider';

interface CodeSnippetCardProps {
  filename: string;
  language: string;
  code: string;
  accentColor: string;
}

export const CodeSnippetCard: React.FC<CodeSnippetCardProps> = ({
  filename,
  language,
  code,
  accentColor,
}) => {
  const [copied, setCopied] = useState(false);
  const [copyCount, setCopyCount] = useState(0);
  const timerRef = useRef<number | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(code);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = code;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      setCopyCount((prev) => prev + 1);
      toast({
        title: 'CODE COPIED',
        description: filename,
        variant: 'success',
        accentColor,
      });
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
      toast({
        title: 'COPY FAILED',
        description: `Could not copy ${filename} to clipboard.`,
        variant: 'error',
      });
    }
  };

  const lines = code.split('\n');

  return (
    <div className="border border-[#222428] bg-[#07080B] font-mono text-xs overflow-hidden">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[#222428] bg-[#0E1015]">
        <div className="flex items-center gap-2 min-w-0">
          <FileCode2 className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} aria-hidden="true" />
          <span className="font-telemetry text-[11px] font-medium truncate" style={{ color: accentColor }}>
            {filename}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-telemetry text-[10px] text-[#858999] uppercase tracking-widest">
            {language.toUpperCase()}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            aria-label={`Copy code snippet from ${filename}`}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 border font-telemetry text-[10px] uppercase tracking-wider transition-colors ${
              copied
                ? 'border-[#34D399]/60 text-[#34D399] bg-[#34D399]/10'
                : 'border-[#222428] bg-[#07080B] text-[#A1A8B8] hover:text-[#F4F5F8] hover:border-[#444653]'
            }`}
          >
            {copied ? (
              <>
                <AnimatedCheckmark key={copyCount} className="w-3 h-3" />
                <span>COPIED!</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" aria-hidden="true" />
                <span>COPY</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Numbered Code Body */}
      <div className="overflow-x-auto p-4">
        <pre className="text-[11px] leading-[1.7] text-[#e2e2e5] min-w-0">
          <code>
            {lines.map((line, i) => (
              <div key={i} className="table-row">
                <span
                  aria-hidden="true"
                  className="table-cell select-none pr-4 text-right font-telemetry text-[10px] text-[#444653]"
                >
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="table-cell whitespace-pre">{line || ' '}</span>
              </div>
            ))}
          </code>
        </pre>
      </div>
    </div>
  );
};
