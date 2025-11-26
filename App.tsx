import React, { useState, useEffect, useCallback } from 'react';
import { AppStatus } from './types';
import { convertDocumentToMarkdown } from './services/geminiService';
import DropZone from './components/DropZone';
import { LoaderIcon, RefreshIcon, DownloadIcon, CheckIcon } from './components/Icons';

const App: React.FC = () => {
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [file, setFile] = useState<File | null>(null);
  const [markdown, setMarkdown] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  // Auto-download logic
  useEffect(() => {
    if (status === AppStatus.SUCCESS && markdown && file) {
      // Small delay to ensure state is settled and provide visual feedback before download pops up
      const timer = setTimeout(() => {
        handleDownload();
      }, 800);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, markdown]);

  const handleFileSelect = useCallback(async (selectedFile: File) => {
    setFile(selectedFile);
    setError(null);
    setStatus(AppStatus.PROCESSING);
    setMarkdown('');

    try {
      const result = await convertDocumentToMarkdown(selectedFile);
      setMarkdown(result);
      setStatus(AppStatus.SUCCESS);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Произошла ошибка при конвертации");
      setStatus(AppStatus.ERROR);
    }
  }, []);

  const handleDownload = () => {
    if (!markdown || !file) return;

    const blob = new Blob([markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    // Create new filename: original.pdf/docx -> original.md
    const newFileName = file.name.replace(/\.(pdf|docx|doc)$/i, '') + '.md';
    
    link.href = url;
    link.download = newFileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleReset = () => {
    setFile(null);
    setMarkdown('');
    setError(null);
    setStatus(AppStatus.IDLE);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex flex-col">
      
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="bg-blue-600 w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-lg">M</div>
            <h1 className="text-xl font-bold text-slate-800 tracking-tight">Doc to Markdown</h1>
          </div>
          <div className="text-sm text-slate-500 font-medium">
             Powered by Gemini 2.5
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-12 flex flex-col justify-center">
        
        <div className="text-center mb-10">
          <h2 className="text-3xl md:text-4xl font-extrabold text-slate-900 mb-4">
            Конвертер Документов
          </h2>
          <p className="text-lg text-slate-600 max-w-lg mx-auto">
            Преобразуйте PDF, DOCX и DOC файлы в чистый Markdown с помощью искусственного интеллекта.
          </p>
        </div>

        {/* Card Container */}
        <div className="bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden">
          
          {/* Status View: IDLE */}
          {status === AppStatus.IDLE && (
            <div className="p-8">
              <DropZone onFileSelect={handleFileSelect} status={status} />
            </div>
          )}

          {/* Status View: PROCESSING */}
          {status === AppStatus.PROCESSING && (
            <div className="p-12 flex flex-col items-center justify-center min-h-[300px] text-center">
              <div className="relative">
                <div className="absolute inset-0 bg-blue-100 rounded-full animate-ping opacity-75"></div>
                <LoaderIcon className="w-16 h-16 text-blue-600 relative z-10" />
              </div>
              <h3 className="mt-8 text-xl font-semibold text-slate-800">Анализируем документ...</h3>
              <p className="mt-2 text-slate-500">Извлекаем структуру и текст. Это может занять несколько секунд.</p>
              {file && <p className="mt-4 text-xs font-mono bg-slate-100 px-3 py-1 rounded text-slate-500 truncate max-w-xs">{file.name}</p>}
            </div>
          )}

          {/* Status View: ERROR */}
          {status === AppStatus.ERROR && (
            <div className="p-8 flex flex-col items-center text-center">
              <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-6">
                <span className="text-3xl">!</span>
              </div>
              <h3 className="text-xl font-semibold text-slate-800">Ошибка конвертации</h3>
              <p className="mt-2 text-red-500 bg-red-50 px-4 py-2 rounded-lg border border-red-100 text-sm">
                {error || "Не удалось обработать файл."}
              </p>
              <button 
                onClick={handleReset}
                className="mt-8 px-6 py-3 bg-slate-800 hover:bg-slate-900 text-white rounded-lg font-medium transition-colors flex items-center"
              >
                <RefreshIcon className="w-4 h-4 mr-2" />
                Попробовать снова
              </button>
            </div>
          )}

          {/* Status View: SUCCESS */}
          {status === AppStatus.SUCCESS && (
            <div className="flex flex-col h-[500px]">
              <div className="bg-green-50 border-b border-green-100 p-4 flex items-center justify-between">
                <div className="flex items-center text-green-700 font-medium">
                  <CheckIcon className="w-5 h-5 mr-2" />
                  Успешно! Скачивание начнется автоматически.
                </div>
                <button onClick={handleReset} className="text-sm text-green-700 hover:text-green-900 underline">
                  Конвертировать другой
                </button>
              </div>
              
              <div className="flex-1 relative bg-slate-50 overflow-hidden">
                <div className="absolute inset-0 overflow-auto custom-scrollbar p-6">
                   <pre className="font-mono text-sm text-slate-700 whitespace-pre-wrap">{markdown}</pre>
                </div>
              </div>

              <div className="p-4 bg-white border-t border-slate-200 flex justify-between items-center z-10">
                 <div className="text-xs text-slate-400">
                   {file?.name}
                 </div>
                 <div className="flex space-x-3">
                   <button 
                     onClick={handleDownload}
                     className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors flex items-center shadow-lg shadow-blue-200"
                   >
                     <DownloadIcon className="w-4 h-4 mr-2" />
                     Скачать .md
                   </button>
                 </div>
              </div>
            </div>
          )}

        </div>

        {/* Tips Footer */}
        {status === AppStatus.IDLE && (
          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 text-center md:text-left">
            <div className="p-4 rounded-lg bg-white/50 border border-slate-100">
              <h4 className="font-semibold text-slate-800 mb-1">Форматы</h4>
              <p className="text-sm text-slate-500">Поддерживает PDF, DOCX и частично DOC.</p>
            </div>
            <div className="p-4 rounded-lg bg-white/50 border border-slate-100">
              <h4 className="font-semibold text-slate-800 mb-1">Структура</h4>
              <p className="text-sm text-slate-500">Сохраняет заголовки, списки и таблицы в правильном формате.</p>
            </div>
            <div className="p-4 rounded-lg bg-white/50 border border-slate-100">
              <h4 className="font-semibold text-slate-800 mb-1">Приватность</h4>
              <p className="text-sm text-slate-500">Файлы обрабатываются безопасно через Gemini API.</p>
            </div>
          </div>
        )}

      </main>

      <footer className="py-6 text-center text-slate-400 text-sm">
        &copy; {new Date().getFullYear()} Document to Markdown Converter
      </footer>
    </div>
  );
};

export default App;