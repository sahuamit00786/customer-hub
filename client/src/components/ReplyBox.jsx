import { useState, useRef, useEffect } from 'react';
import api from '../api';
import { supabase } from '../lib/supabase';

const ACCEPTED = 'image/jpeg,image/png,image/gif,image/webp,video/mp4,video/quicktime,audio/mpeg,audio/ogg,audio/wav';

export default function ReplyBox({
  platform,
  recipientId,
  onSent,
  disabled,
  replyTo,
  onClearReply,
}) {
  const [text, setText] = useState('');
  const [status, setStatus] = useState('idle');
  const [filePreview, setFilePreview] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [showTemplates, setShowTemplates] = useState(false);
  const fileRef = useRef(null);
  const templateRef = useRef(null);

  useEffect(() => {
    supabase.from('templates').select('id,title,body').order('created_at').then(({ data }) => {
      if (data) setTemplates(data);
    });
  }, []);

  useEffect(() => {
    const h = (e) => { if (templateRef.current && !templateRef.current.contains(e.target)) setShowTemplates(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    const type = file.type.startsWith('image/') ? 'image'
      : file.type.startsWith('video/') ? 'video'
      : 'file';
    setFilePreview({ file, objectUrl, type });
  };

  const clearFile = () => {
    if (filePreview) URL.revokeObjectURL(filePreview.objectUrl);
    setFilePreview(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const hasText = text.trim();
    const hasFile = !!filePreview;
    if ((!hasText && !hasFile) || !recipientId) return;

    setStatus('sending');
    try {
      if (hasFile) {
        const form = new FormData();
        form.append('platform', platform);
        form.append('recipient_id', recipientId);
        form.append('file', filePreview.file);
        await api.post('/api/send-attachment', form, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        clearFile();
      }

      if (hasText) {
        await api.post('/api/reply', {
          platform,
          recipient_id: recipientId,
          message: text.trim(),
          ...(replyTo ? { reply_to_id: replyTo.id } : {}),
        });
        setText('');
      }

      setStatus('success');
      onSent?.();
      setTimeout(() => setStatus('idle'), 2000);
    } catch (err) {
      setStatus('error');
      console.error(err.response?.data?.error || err.message);
      setTimeout(() => setStatus('idle'), 3000);
    }
  };

  return (
    <div className="border-t border-gray-200 bg-white">
      {/* Reply-to strip */}
      {replyTo && (
        <div className="flex items-center gap-2 px-4 pt-2.5 pb-0">
          <div className="flex-1 bg-purple-50 border-l-2 border-purple-500 rounded-r-lg px-3 py-1.5 min-w-0">
            <p className="text-xs font-medium text-purple-600">{replyTo.from}</p>
            <p className="text-xs text-gray-500 truncate">{replyTo.text || 'Attachment'}</p>
          </div>
          <button
            onClick={onClearReply}
            className="w-6 h-6 flex items-center justify-center rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition shrink-0"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      {/* File preview */}
      {filePreview && (
        <div className="px-4 pt-2 flex items-center gap-2">
          {filePreview.type === 'image' && (
            <img src={filePreview.objectUrl} alt="preview" className="h-14 w-14 rounded-lg object-cover border border-gray-200" />
          )}
          {filePreview.type === 'video' && (
            <video src={filePreview.objectUrl} className="h-14 w-14 rounded-lg object-cover border border-gray-200" />
          )}
          {filePreview.type === 'file' && (
            <div className="h-14 w-14 rounded-lg border border-gray-200 bg-gray-50 flex items-center justify-center text-gray-400">
              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                <polyline points="14 2 14 8 20 8" />
              </svg>
            </div>
          )}
          <div className="min-w-0">
            <p className="text-xs font-medium text-gray-700 truncate">{filePreview.file.name}</p>
            <p className="text-xs text-gray-400">{(filePreview.file.size / 1024).toFixed(0)} KB</p>
          </div>
          <button
            onClick={clearFile}
            className="ml-auto w-6 h-6 flex items-center justify-center rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition shrink-0"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      <form onSubmit={handleSend} className="p-4">
        {status === 'error' && (
          <p className="text-red-500 text-sm mb-2">Failed to send. Check your token.</p>
        )}
        {status === 'success' && (
          <p className="text-green-600 text-sm mb-2">Sent!</p>
        )}

        <div className="flex gap-2 items-center">
          {/* Attachment button */}
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={disabled}
            className="w-9 h-9 flex items-center justify-center rounded-xl text-gray-400 hover:text-purple-600 hover:bg-purple-50 transition disabled:opacity-40 shrink-0"
            title="Attach image or file"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" />
            </svg>
          </button>
          <input ref={fileRef} type="file" accept={ACCEPTED} className="hidden" onChange={handleFile} />

          {/* Template picker */}
          <div className="relative shrink-0" ref={templateRef}>
            <button
              type="button"
              onClick={() => setShowTemplates(v => !v)}
              disabled={disabled || templates.length === 0}
              className="w-9 h-9 flex items-center justify-center rounded-xl text-gray-400 hover:text-purple-600 hover:bg-purple-50 transition disabled:opacity-40"
              title="Use a template"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>
              </svg>
            </button>
            {showTemplates && (
              <div className="absolute bottom-full left-0 mb-2 w-80 bg-white border border-gray-100 rounded-2xl shadow-2xl z-50 overflow-hidden">
                <p className="px-4 py-2.5 text-[11px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-50">Templates</p>
                <div className="max-h-64 overflow-y-auto py-1">
                  {templates.map(t => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => { setText(t.body); setShowTemplates(false); }}
                      className="w-full text-left px-4 py-3 hover:bg-purple-50 transition group"
                    >
                      <p className="text-sm font-semibold text-gray-800 group-hover:text-purple-700">{t.title}</p>
                      <p className="text-xs text-gray-400 mt-0.5 line-clamp-2 leading-relaxed">{t.body}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={replyTo ? `Replying to ${replyTo.from}…` : 'Type a message…'}
            disabled={disabled || status === 'sending'}
            className="flex-1 rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white disabled:opacity-50 transition"
          />

          <button
            type="submit"
            disabled={disabled || (!text.trim() && !filePreview) || status === 'sending'}
            className="rounded-xl px-5 py-2.5 text-sm font-medium text-white bg-gradient-to-r from-purple-600 to-pink-500 hover:from-purple-700 hover:to-pink-600 transition disabled:opacity-40 shrink-0"
          >
            {status === 'sending' ? (
              <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
              </svg>
            ) : (
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
