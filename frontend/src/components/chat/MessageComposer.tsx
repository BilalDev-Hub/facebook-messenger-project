import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import { Mic, Paperclip, SendHorizontal, Smile, Trash2, X } from 'lucide-react';
import { getChatTheme, type ConversationDTO } from '@messenger/shared';
import { uploadApi } from '../../api/endpoints';
import { useChatStore } from '../../store/chatStore';
import { useUiStore } from '../../store/uiStore';
import { EmojiPickerPopover } from '../common/EmojiPickerPopover';

interface MessageComposerProps {
  conversation: ConversationDTO;
}

function formatRecTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function pickSupportedAudioMime(): string | undefined {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return undefined;
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/aac',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return undefined;
}

export function MessageComposer({ conversation }: MessageComposerProps) {
  const [text, setText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioFallbackInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingRef = useRef(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const sendOnStopRef = useRef(false);

  const {
    replyToMessage,
    editingMessage,
    sendMessage,
    editMessage,
    emitTyping,
    setReplyToMessage,
    setEditingMessage,
  } = useChatStore();
  const showToast = useUiStore((s) => s.showToast);

  const theme = getChatTheme(conversation.themeId);
  const isBlocked = conversation.isBlockedByMe || conversation.isBlockingMe;

  const cleanupRecordingResources = () => {
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    mediaStreamRef.current = null;
    mediaRecorderRef.current = null;
    audioChunksRef.current = [];
    setIsRecording(false);
    setRecordingSeconds(0);
  };

  useEffect(() => {
    if (editingMessage?.content) {
      setText(editingMessage.content);
      textareaRef.current?.focus();
    }
  }, [editingMessage]);

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      if (isTypingRef.current) emitTyping(conversation.id, false);
      sendOnStopRef.current = false;
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      cleanupRecordingResources();
    };
  }, [conversation.id, emitTyping]);

  const stopTyping = () => {
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    if (isTypingRef.current) {
      isTypingRef.current = false;
      emitTyping(conversation.id, false);
    }
  };

  const handleTextChange = (value: string) => {
    setText(value);
    if (editingMessage || isBlocked) return;

    if (!isTypingRef.current && value.trim()) {
      isTypingRef.current = true;
      emitTyping(conversation.id, true);
    }
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(stopTyping, 2000);
  };

  const handleSend = async (customContent?: string) => {
    if (isBlocked || isSending) return;
    const content = (customContent ?? text).trim();
    if (!content) return;

    setIsSending(true);
    stopTyping();
    try {
      if (editingMessage && customContent === undefined) {
        await editMessage(editingMessage.id, content);
      } else {
        await sendMessage({ conversationId: conversation.id, content });
      }
      setText('');
      setShowEmojiPicker(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to send message.');
    } finally {
      setIsSending(false);
      textareaRef.current?.focus();
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (text.trim()) {
        void handleSend();
      }
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || isBlocked) return;

    setIsUploading(true);
    try {
      const { file: uploaded } = await uploadApi.uploadFile(file);
      await sendMessage({
        conversationId: conversation.id,
        content: text.trim() || null,
        attachments: [uploaded],
      });
      setText('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'File upload failed.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleAudioFallbackChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || isBlocked) return;

    setIsUploading(true);
    try {
      const { file: uploaded } = await uploadApi.uploadFile(file);
      await sendMessage({
        conversationId: conversation.id,
        type: 'AUDIO',
        attachments: [uploaded],
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to send voice message.');
    } finally {
      setIsUploading(false);
    }
  };

  const startRecording = async () => {
    if (isBlocked || isRecording || isUploading) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      if (typeof window !== 'undefined' && !window.isSecureContext) {
        showToast('Using device audio recorder (in-app live mic activates over HTTPS).');
      } else {
        showToast('Using device audio recorder.');
      }
      audioFallbackInputRef.current?.click();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = pickSupportedAudioMime();
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      mediaStreamRef.current = stream;
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];
      sendOnStopRef.current = false;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const shouldSend = sendOnStopRef.current;
        const resolvedMime = mimeType || recorder.mimeType || 'audio/webm';
        const baseMime = resolvedMime.split(';')[0] ?? 'audio/webm';
        const ext = baseMime.includes('mp4') || baseMime.includes('m4a')
          ? 'm4a'
          : baseMime.includes('aac')
            ? 'aac'
            : baseMime.includes('ogg')
              ? 'ogg'
              : 'webm';
        const blob = new Blob(audioChunksRef.current, { type: baseMime });
        cleanupRecordingResources();

        if (!shouldSend || blob.size === 0) return;

        setIsUploading(true);
        try {
          const voiceFile = new File([blob], `voice-note-${Date.now()}.${ext}`, {
            type: baseMime,
          });
          const { file: uploaded } = await uploadApi.uploadFile(voiceFile);
          await sendMessage({
            conversationId: conversation.id,
            type: 'AUDIO',
            attachments: [uploaded],
          });
        } catch (err) {
          showToast(err instanceof Error ? err.message : 'Failed to send voice message.');
        } finally {
          setIsUploading(false);
        }
      };

      recorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);
      setShowEmojiPicker(false);
      recordTimerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch {
      cleanupRecordingResources();
      showToast('Microphone permission denied.');
    }
  };

  const cancelRecording = () => {
    sendOnStopRef.current = false;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else {
      cleanupRecordingResources();
    }
  };

  const finishAndSendRecording = () => {
    sendOnStopRef.current = true;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  if (isBlocked) {
    return (
      <div className="border-t border-slate-200 bg-slate-50 px-4 py-3.5 text-center text-sm text-slate-500 dark:border-[#3e4042] dark:bg-[#242526] dark:text-slate-400">
        {conversation.isBlockedByMe
          ? 'You blocked this user. Unblock them in Privacy & Support to send messages.'
          : 'You cannot reply to this conversation.'}
      </div>
    );
  }

  return (
    <div className="pb-safe relative shrink-0 border-t border-black/8 bg-white px-3 pt-2.5 sm:px-4 sm:pt-3 dark:border-white/8 dark:bg-[#1b1c1f]">
      {/* Reply / Edit Banner */}
      {(replyToMessage || editingMessage) && (
        <div className="mb-2 flex items-center justify-between rounded-xl bg-slate-100 px-3 py-1.5 text-xs dark:bg-[#3a3b3c]">
          <div className="min-w-0">
            <span className="font-semibold text-slate-800 dark:text-white">
              {editingMessage
                ? 'Editing message'
                : `Replying to ${replyToMessage?.sender.displayName}`}
            </span>
            <p className="truncate text-slate-500 dark:text-slate-400">
              {editingMessage?.content ??
                replyToMessage?.content ??
                (replyToMessage?.type === 'AUDIO' ? 'Voice message' : 'Attachment')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (editingMessage) {
                setEditingMessage(null);
                setText('');
              } else {
                setReplyToMessage(null);
              }
            }}
            className="ml-2 rounded-full p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-[#4e4f50]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Emoji picker popover */}
      {showEmojiPicker && (
        <div className="absolute right-14 bottom-16 z-30">
          <EmojiPickerPopover
            onSelect={(emoji) => {
              setText((prev) => prev + emoji);
              textareaRef.current?.focus();
            }}
            onClose={() => setShowEmojiPicker(false)}
          />
        </div>
      )}

      {isRecording ? (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={cancelRecording}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600 transition hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-400"
            title="Cancel recording"
          >
            <Trash2 className="h-4 w-4" />
          </button>

          <div className="flex flex-1 items-center gap-2.5 rounded-full bg-rose-50 px-4 py-2 text-sm text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-rose-500" />
            <span className="font-medium">Recording voice message...</span>
            <span className="ml-auto font-mono text-xs font-semibold tabular-nums">
              {formatRecTime(recordingSeconds)}
            </span>
          </div>

          <button
            type="button"
            onClick={finishAndSendRecording}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white transition hover:brightness-110"
            style={{ background: theme.bubbleGradient }}
            title="Send voice message"
          >
            <SendHorizontal className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="flex items-end gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={(e) => void handleFileChange(e)}
          />
          <input
            ref={audioFallbackInputRef}
            type="file"
            accept="audio/*"
            capture
            aria-label="Upload voice recording"
            className="hidden"
            onChange={(e) => void handleAudioFallbackChange(e)}
          />
          <button
            type="button"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-[#3a3b3c]"
            style={{ color: theme.accent }}
            title="Attach an image or file (max 10 MB)"
          >
            <Paperclip className="h-5 w-5" />
          </button>

          {!editingMessage && (
            <button
              type="button"
              disabled={isUploading}
              onClick={() => void startRecording()}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-[#3a3b3c]"
              style={{ color: theme.accent }}
              title="Record a voice message"
            >
              <Mic className="h-5 w-5" />
            </button>
          )}

          <div className="relative flex flex-1 items-center rounded-2xl border border-black/8 bg-[#f2f4f7] px-4 py-1.5 transition focus-within:border-[#0084FF]/45 focus-within:bg-white focus-within:ring-2 focus-within:ring-[#0084FF]/12 dark:border-white/8 dark:bg-[#141518] dark:focus-within:border-[#0084FF]/60 dark:focus-within:bg-[#141518]">
            <textarea
              ref={textareaRef}
              rows={1}
              value={text}
              onChange={(e) => handleTextChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={isUploading ? 'Uploading...' : 'Aa'}
              className="max-h-28 w-full resize-none bg-transparent py-1 pr-8 text-[14.5px] text-slate-900 placeholder-slate-500 outline-none dark:text-white dark:placeholder-slate-400"
            />
            <button
              type="button"
              onClick={() => setShowEmojiPicker((v) => !v)}
              className="absolute right-2.5 flex h-7 w-7 items-center justify-center rounded-full transition hover:bg-slate-200/70 dark:hover:bg-[#4e4f50]"
              style={{ color: theme.accent }}
              title="Choose an emoji"
            >
              <Smile className="h-5 w-5" />
            </button>
          </div>

          {text.trim() ? (
            <button
              type="button"
              disabled={isSending}
              onClick={() => void handleSend()}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-[#3a3b3c]"
              style={{ color: theme.accent }}
              title="Send"
            >
              <SendHorizontal className="h-5 w-5" />
            </button>
          ) : (
            <button
              type="button"
              disabled={isSending}
              onClick={() => void handleSend(conversation.quickEmoji)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xl transition hover:scale-110 hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-[#3a3b3c]"
              title={`Send ${conversation.quickEmoji}`}
            >
              {conversation.quickEmoji}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
