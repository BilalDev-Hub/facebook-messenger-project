const EMOJI_CATEGORIES = [
  {
    label: 'Smileys',
    emojis: ['😀', '😂', '🥹', '😍', '🤩', '😎', '🥳', '😊', '😉', '🤔', '😮', '😢', '😭', '😡', '😴', '🤯'],
  },
  {
    label: 'Gestures & Hearts',
    emojis: ['👍', '👎', '👏', '🙌', '🙏', '🤝', '✌️', '🔥', '❤️', '🧡', '💛', '💚', '💙', '💜', '💯', '✨'],
  },
  {
    label: 'Objects & Fun',
    emojis: ['🎉', '🚀', '💻', '📚', '☕', '🍕', '🎵', '⚽', '🏆', '💡', '✅', '⚡', '🌟', '🎯', '📎', '💬'],
  },
];

interface EmojiPickerPopoverProps {
  onSelect: (emoji: string) => void;
  onClose: () => void;
}

export function EmojiPickerPopover({ onSelect, onClose }: EmojiPickerPopoverProps) {
  return (
    <div className="w-72 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl dark:border-[#3e4042] dark:bg-[#242526]">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Pick an emoji</span>
        <button
          type="button"
          onClick={onClose}
          className="text-xs text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
        >
          Close
        </button>
      </div>
      <div className="max-h-56 space-y-2.5 overflow-y-auto pr-1">
        {EMOJI_CATEGORIES.map((category) => (
          <div key={category.label}>
            <p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-slate-400">
              {category.label}
            </p>
            <div className="grid grid-cols-8 gap-1">
              {category.emojis.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => onSelect(emoji)}
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-lg transition hover:bg-slate-100 dark:hover:bg-[#3a3b3c]"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
