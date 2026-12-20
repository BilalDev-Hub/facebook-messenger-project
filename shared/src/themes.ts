import type { ChatThemeId } from './types.js';

export interface ChatTheme {
  id: ChatThemeId;
  label: string;
  accent: string;
  bubbleGradient: string;
  bubbleText: string;
  swatch: string;
}

export const CHAT_THEMES: Record<ChatThemeId, ChatTheme> = {
  classic: {
    id: 'classic',
    label: 'Messenger Blue',
    accent: '#0084FF',
    bubbleGradient: 'linear-gradient(135deg, #0084FF 0%, #0066EE 100%)',
    bubbleText: '#FFFFFF',
    swatch: 'linear-gradient(135deg, #00B2FF 0%, #006AFF 100%)',
  },
  berry: {
    id: 'berry',
    label: 'Berry',
    accent: '#A033FF',
    bubbleGradient: 'linear-gradient(135deg, #FF5280 0%, #A033FF 55%, #0084FF 100%)',
    bubbleText: '#FFFFFF',
    swatch: 'linear-gradient(135deg, #FF5280 0%, #A033FF 100%)',
  },
  sunset: {
    id: 'sunset',
    label: 'Sunset',
    accent: '#F55376',
    bubbleGradient: 'linear-gradient(135deg, #FF8A00 0%, #E52E71 100%)',
    bubbleText: '#FFFFFF',
    swatch: 'linear-gradient(135deg, #FF8A00 0%, #E52E71 100%)',
  },
  forest: {
    id: 'forest',
    label: 'Forest',
    accent: '#10B981',
    bubbleGradient: 'linear-gradient(135deg, #10B981 0%, #047857 100%)',
    bubbleText: '#FFFFFF',
    swatch: 'linear-gradient(135deg, #34D399 0%, #059669 100%)',
  },
  ocean: {
    id: 'ocean',
    label: 'Ocean',
    accent: '#0891B2',
    bubbleGradient: 'linear-gradient(135deg, #06B6D4 0%, #1D4ED8 100%)',
    bubbleText: '#FFFFFF',
    swatch: 'linear-gradient(135deg, #22D3EE 0%, #2563EB 100%)',
  },
  lavender: {
    id: 'lavender',
    label: 'Lavender',
    accent: '#7C3AED',
    bubbleGradient: 'linear-gradient(135deg, #A78BFA 0%, #6D28D9 100%)',
    bubbleText: '#FFFFFF',
    swatch: 'linear-gradient(135deg, #C4B5FD 0%, #7C3AED 100%)',
  },
};

export const CHAT_THEME_LIST: ChatTheme[] = Object.values(CHAT_THEMES);

export const QUICK_REACTION_EMOJIS = ['❤️', '😂', '😮', '😢', '😠', '👍'] as const;
export const QUICK_EMOJI_OPTIONS = ['👍', '❤️', '🔥', '😂', '🎉', '👏', '✨', '🙌'] as const;

export function getChatTheme(themeId: string | undefined | null): ChatTheme {
  if (themeId && themeId in CHAT_THEMES) {
    return CHAT_THEMES[themeId as ChatThemeId];
  }
  return CHAT_THEMES.classic;
}
