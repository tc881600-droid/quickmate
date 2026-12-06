import React, { useRef, useState } from 'react';
import { Upload } from 'lucide-react';

interface FileDropzoneProps {
  onFiles: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  title?: string;
  description?: string;
  supportedLabel?: string;
  compact?: boolean;
  className?: string;
}

export function FileDropzone({
  onFiles,
  accept,
  multiple = false,
  title = 'Drop file here or browse',
  description = 'Processed 100% locally in your browser. Zero bytes uploaded.',
  supportedLabel,
  compact = false,
  className = '',
}: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const arr = Array.from(fileList);
    onFiles(multiple ? arr : [arr[0]]);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
      className={[
        'relative border-[1.5px] border-dashed rounded-[10px] transition-colors duration-150',
        dragging
          ? 'border-[#FF3B1D] bg-[#FF3B1D]/8 dark:bg-[#FF3B1D]/12'
          : 'border-[#0A0A0A] dark:border-[#3E3E47] bg-white dark:bg-[#141416] hover:bg-[#EAE8E1]/50 dark:hover:bg-[#1C1C20]',
        compact ? 'p-4' : 'p-6 sm:p-8',
        className,
      ].join(' ')}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = '';
        }}
        className="sr-only"
        aria-label={title}
      />
      <div className={`flex flex-col items-center justify-center text-center ${compact ? 'gap-2' : 'gap-3'}`}>
        <div className="w-10 h-10 rounded-[8px] flex items-center justify-center border-[1.5px] border-[#0A0A0A] dark:border-[#3E3E47] bg-[#F5F4F0] dark:bg-[#0B0B0C]">
          <Upload className="w-4 h-4 text-[#0A0A0A] dark:text-[#F4F4F0]" />
        </div>
        <div className="space-y-1">
          <p className="font-display font-bold text-base text-[#0A0A0A] dark:text-[#F4F4F0]">{title}</p>
          <p className="text-xs text-[#52524E] dark:text-[#A1A19A] max-w-md">{description}</p>
        </div>
        {supportedLabel && (
          <p className="text-xs font-mono text-[#52524E] dark:text-[#A1A19A]">{supportedLabel}</p>
        )}
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="mt-1 px-4 py-2 text-xs font-semibold rounded-[8px] bg-[#0A0A0A] text-[#F5F4F0] dark:bg-[#F4F4F0] dark:text-[#0B0B0C] border-[1.5px] border-[#0A0A0A] dark:border-[#F4F4F0] hover:bg-[#FF3B1D] hover:border-[#0A0A0A] hover:text-white dark:hover:bg-[#FF3B1D] dark:hover:text-white brutal-interactive cursor-pointer whitespace-nowrap"
        >
          Choose {multiple ? 'Files' : 'File'}
        </button>
      </div>
    </div>
  );
}
