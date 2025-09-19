import { create } from 'zustand';
import type { ChatMessage } from '../types';
import { mockDataStore } from '../mocks/mockServer';

interface ChatStore {
  messages: ChatMessage[];
  isLoading: boolean;
  isTyping: boolean;
  error: string | null;

  // Actions
  fetchMessages: () => Promise<void>;
  sendMessage: (content: string) => Promise<void>;
  clearMessages: () => void;
}

export const useChatStore = create<ChatStore>((set) => ({
  messages: [],
  isLoading: false,
  isTyping: false,
  error: null,

  fetchMessages: async () => {
    set({ isLoading: true, error: null });
    try {
      const messages = await mockDataStore.getChatMessages();
      set({ messages, isLoading: false });
    } catch (error) {
      console.error(error);
      set({ error: 'Failed to fetch messages', isLoading: false });
    }
  },

  sendMessage: async (content: string) => {
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content,
      timestamp: new Date().toISOString(),
      status: 'sending',
    };

    // Add user message immediately
    set(state => ({
      messages: [...state.messages, userMessage],
      isTyping: true,
    }));

    // Update message status to sent
    setTimeout(() => {
      set(state => ({
        messages: state.messages.map(msg =>
          msg.id === userMessage.id
            ? { ...msg, status: 'sent' as const }
            : msg
        ),
      }));
    }, 500);

    try {
      // Send to backend and get response
      const assistantMessage = await mockDataStore.sendChatMessage(content);

      set(state => ({
        messages: [
          ...state.messages.map(msg =>
            msg.id === userMessage.id
              ? { ...msg, status: 'delivered' as const }
              : msg
          ),
          assistantMessage
        ],
        isTyping: false,
      }));
    } catch (error) {
      console.error(error);
      set(state => ({
        messages: state.messages.map(msg =>
          msg.id === userMessage.id
            ? { ...msg, status: 'sent' as const }
            : msg
        ),
        isTyping: false,
        error: 'Failed to send message',
      }));
    }
  },

  clearMessages: () => {
    set({ messages: [] });
  },
}));
