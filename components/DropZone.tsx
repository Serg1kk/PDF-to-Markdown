import React, { useCallback, useState, useRef } from 'react';
import { UploadIcon, FileIcon } from './Icons';
import { AppStatus } from '../types';

interface DropZoneProps {
  onFileSelect: (file: File) => void;
  status: AppStatus;
}

const DropZone: React.FC<DropZoneProps> = ({ onFileSelect, status }) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const isValidFile = (file: File) => {
    const validTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // docx
      'application/msword' // doc
    ];
    // Check mime type or extension
    const hasValidType = validTypes.includes(file.type);
    const hasValidExt = /\.(pdf|docx|doc)$/i.test(file.name);
    return hasValidType || hasValidExt;
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      if (isValidFile(file)) {
        onFileSelect(file);
      } else {
        alert("Пожалуйста, загрузите файл формата PDF, DOC или DOCX.");
      }
    }
  }, [onFileSelect]);

  const handleManualUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFileSelect(e.target.files[0]);
    }
  };

  const isDisabled = status === AppStatus.PROCESSING;

  return (
    <div
      onClick={() => !isDisabled && fileInputRef.current?.click()}
      onDragOver={!isDisabled ? handleDragOver : undefined}
      onDragLeave={!isDisabled ? handleDragLeave : undefined}
      onDrop={!isDisabled ? handleDrop : undefined}
      className={`
        relative w-full h-64 border-2 border-dashed rounded-xl flex flex-col items-center justify-center cursor-pointer transition-all duration-300 ease-in-out
        ${isDragOver 
          ? 'border-blue-500 bg-blue-50 scale-[1.02]' 
          : 'border-slate-300 bg-white hover:border-blue-400 hover:bg-slate-50'}
        ${isDisabled ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''}
      `}
    >
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleManualUpload}
        accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="hidden"
        disabled={isDisabled}
      />
      
      <div className="flex flex-col items-center space-y-4 p-6 text-center">
        <div className={`p-4 rounded-full ${isDragOver ? 'bg-blue-100 text-blue-600' : 'bg-slate-100 text-slate-500'}`}>
          {isDragOver ? <FileIcon className="w-8 h-8" /> : <UploadIcon className="w-8 h-8" />}
        </div>
        
        <div>
          <h3 className="text-lg font-semibold text-slate-700">
            {isDragOver ? "Отпустите файл здесь" : "Перетащите PDF, DOC или DOCX"}
          </h3>
          <p className="text-sm text-slate-500 mt-1">
            или нажмите, чтобы выбрать файл
          </p>
        </div>
        
        <div className="text-xs text-slate-400">
          Поддерживаются форматы PDF и Word (~20MB)
        </div>
      </div>
    </div>
  );
};

export default DropZone;