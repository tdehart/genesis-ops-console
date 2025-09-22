import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useChatStore } from '../../stores/chatStore';
import {
  Send,
  Bot,
  User,
  Paperclip,
  MoreVertical,
  Download,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { tomorrow } from 'react-syntax-highlighter/dist/cjs/styles/prism';

const SLASH_COMMANDS = [
  { command: '/status', description: 'Get system status overview' },
  { command: '/missions', description: 'List recent missions' },
  { command: '/help', description: 'Show available commands' },
];

const QUICK_ACTIONS = [
  'Give me a quick mission insight',
  'Tell me about dataset freshness',
  'Can you share a diagnostic query?',
  'List active missions',
];

export function ChatInterface() {
  const {
    messages,
    isLoading,
    error,
    isTyping,
    fetchMessages,
    sendMessage,
    clearMessages,
  } = useChatStore();

  const [inputValue, setInputValue] = useState('');
  const [showCommands, setShowCommands] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const markdownComponents = useMemo(
    () => ({
      code({
        className,
        children,
        ...props
      }: {
        className?: string;
        children: ReactNode;
      }) {
        const match = /language-(\w+)/.exec(className || '');
        const isInline = !match;

        if (isInline) {
          return (
            <code
              className='bg-gray-100 dark:bg-gray-700 px-1 py-0.5 rounded text-sm'
              {...props}
            >
              {children}
            </code>
          );
        }

        return (
          <SyntaxHighlighter
            style={tomorrow}
            language={match ? match[1] : undefined}
            PreTag='div'
            className='rounded-md text-sm'
          >
            {String(children).replace(/\n$/, '')}
          </SyntaxHighlighter>
        );
      },
    }),
    []
  );

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;

    await sendMessage(inputValue);
    setInputValue('');
    setShowCommands(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setInputValue(value);
    setShowCommands(value.startsWith('/'));
  };

  const handleCommandSelect = (command: string) => {
    setInputValue(command + ' ');
    setShowCommands(false);
    inputRef.current?.focus();
  };

  const handleQuickAction = (action: string) => {
    setInputValue(action);
  };

  const exportChat = () => {
    const chatText = messages
      .map(
        (msg) =>
          `[${new Date(msg.timestamp).toLocaleString()}] ${msg.role.toUpperCase()}: ${msg.content}`
      )
      .join('\n\n');

    const blob = new Blob([chatText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'genesis-ops-console-chat-export.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className='h-full flex flex-col bg-gray-50 dark:bg-gray-900'>
      {/* Header */}
      <div className='p-4 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800'>
        <div className='flex items-center justify-between'>
          <div className='flex items-center gap-3'>
            <div className='w-10 h-10 bg-primary-500 rounded-full flex items-center justify-center'>
              <Bot className='h-5 w-5 text-white' />
            </div>
            <div>
              <h2 className='text-lg font-semibold text-gray-900 dark:text-gray-100'>
                Genesis AI Assistant
              </h2>
              <p className='text-sm text-gray-500 dark:text-gray-400'>
                Your intelligent data operations companion
              </p>
            </div>
          </div>

          <div className='flex items-center gap-2'>
            <button
              onClick={exportChat}
              className='p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg'
              title='Export chat'
            >
              <Download className='h-4 w-4' />
            </button>
            <button
              onClick={clearMessages}
              className='p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg'
              title='Clear chat'
            >
              <MoreVertical className='h-4 w-4' />
            </button>
          </div>
        </div>

        {/* Quick Actions */}
        {messages.length <= 1 && (
          <div className='mt-4'>
            <p className='text-sm text-gray-600 dark:text-gray-400 mb-2'>
              Try these common questions:
            </p>
            <div className='flex flex-wrap gap-2'>
              {QUICK_ACTIONS.map((action, index) => (
                <button
                  key={index}
                  onClick={() => handleQuickAction(action)}
                  className='px-3 py-1 text-xs bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-full hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors'
                >
                  {action}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Messages */}
      <div className='flex-1 overflow-auto p-4'>
        {error && (
          <div className='mb-6 bg-error-50 dark:bg-error-900/20 border border-error-200 dark:border-error-800 rounded-lg p-4'>
            <div className='flex items-center gap-3'>
              <AlertCircle className='h-5 w-5 text-error-600 dark:text-error-400 flex-shrink-0' />
              <div className='flex-1'>
                <p className='text-error-800 dark:text-error-200 font-medium'>
                  Chat error
                </p>
                <p className='text-error-600 dark:text-error-400 text-sm mt-1'>
                  {error}
                </p>
              </div>
              <button
                onClick={() => fetchMessages()}
                className='flex items-center gap-2 px-3 py-1.5 bg-error-600 hover:bg-error-700 text-white rounded-md text-sm transition-colors'
              >
                <RefreshCw className='h-4 w-4' />
                Retry
              </button>
            </div>
          </div>
        )}

        {isLoading && messages.length === 0 ? (
          <div className='flex items-center justify-center h-64'>
            <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500'></div>
          </div>
        ) : (
          <div className='space-y-4 max-w-4xl mx-auto'>
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex gap-3 ${
                  message.role === 'user' ? 'flex-row-reverse' : 'flex-row'
                }`}
              >
                {/* Avatar */}
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                    message.role === 'user'
                      ? 'bg-primary-500'
                      : 'bg-gray-600 dark:bg-gray-700'
                  }`}
                >
                  {message.role === 'user' ? (
                    <User className='h-4 w-4 text-white' />
                  ) : (
                    <Bot className='h-4 w-4 text-white' />
                  )}
                </div>

                {/* Message Content */}
                <div
                  className={`flex-1 max-w-3xl ${
                    message.role === 'user' ? 'text-right' : 'text-left'
                  }`}
                >
                  <div
                    className={`inline-block p-3 rounded-lg ${
                      message.role === 'user'
                        ? 'bg-primary-500 text-white'
                        : 'bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-700'
                    }`}
                  >
                    {(() => {
                      const isAssistant = message.role === 'assistant';
                      const markdownClass = isAssistant
                        ? 'prose prose-sm max-w-none dark:prose-invert'
                        : 'space-y-2 text-sm leading-relaxed';

                      return (
                        <div className={markdownClass}>
                          <ReactMarkdown components={markdownComponents}>
                            {message.content}
                          </ReactMarkdown>
                        </div>
                      );
                    })()}
                  </div>

                  {/* Message metadata */}
                  <div
                    className={`mt-1 text-xs text-gray-500 dark:text-gray-400 ${
                      message.role === 'user' ? 'text-right' : 'text-left'
                    }`}
                  >
                    <span>
                      {formatDistanceToNow(new Date(message.timestamp), {
                        addSuffix: true,
                      })}
                    </span>
                    {message.status && message.role === 'user' && (
                      <span className='ml-2 capitalize'>{message.status}</span>
                    )}
                  </div>

                  {/* Suggestions for assistant messages */}
                  {message.role === 'assistant' &&
                    message.metadata?.suggestions && (
                      <div className='mt-2 flex flex-wrap gap-1'>
                        {message.metadata.suggestions.map(
                          (suggestion, index) => (
                            <button
                              key={index}
                              onClick={() => handleQuickAction(suggestion)}
                              className='px-2 py-1 text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors'
                            >
                              {suggestion}
                            </button>
                          )
                        )}
                      </div>
                    )}
                </div>
              </div>
            ))}

            {/* Typing indicator */}
            {isTyping && (
              <div className='flex gap-3'>
                <div className='w-8 h-8 rounded-full bg-gray-600 dark:bg-gray-700 flex items-center justify-center'>
                  <Bot className='h-4 w-4 text-white' />
                </div>
                <div className='bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3'>
                  <div className='flex space-x-1'>
                    <div className='w-2 h-2 bg-gray-400 rounded-full animate-bounce'></div>
                    <div
                      className='w-2 h-2 bg-gray-400 rounded-full animate-bounce'
                      style={{ animationDelay: '0.1s' }}
                    ></div>
                    <div
                      className='w-2 h-2 bg-gray-400 rounded-full animate-bounce'
                      style={{ animationDelay: '0.2s' }}
                    ></div>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input */}
      <div className='p-4 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800'>
        <div className='max-w-4xl mx-auto relative'>
          {/* Slash commands dropdown */}
          {showCommands && (
            <div className='absolute bottom-full left-0 right-0 mb-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-10'>
              <div className='p-2'>
                <p className='text-xs text-gray-500 dark:text-gray-400 mb-2'>
                  Available commands:
                </p>
                {SLASH_COMMANDS.filter((cmd) =>
                  cmd.command.toLowerCase().includes(inputValue.toLowerCase())
                ).map((cmd) => (
                  <button
                    key={cmd.command}
                    onClick={() => handleCommandSelect(cmd.command)}
                    className='w-full text-left p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded flex items-center justify-between'
                  >
                    <span className='font-mono text-sm text-primary-600 dark:text-primary-400'>
                      {cmd.command}
                    </span>
                    <span className='text-xs text-gray-500 dark:text-gray-400'>
                      {cmd.description}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <form
            onSubmit={handleSendMessage}
            className='flex items-center gap-3'
          >
            <button
              type='button'
              className='p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg'
            >
              <Paperclip className='h-4 w-4' />
            </button>

            <input
              ref={inputRef}
              type='text'
              value={inputValue}
              onChange={handleInputChange}
              placeholder='Ask Genesis anything about your data...'
              className='flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100'
              disabled={isTyping}
            />

            <button
              type='submit'
              disabled={!inputValue.trim() || isTyping}
              className='p-2 bg-primary-500 hover:bg-primary-600 disabled:bg-gray-300 dark:disabled:bg-gray-600 text-white rounded-lg transition-colors'
            >
              <Send className='h-4 w-4' />
            </button>
          </form>

          <p className='text-xs text-gray-500 dark:text-gray-400 mt-2 text-center'>
            Genesis can make mistakes. Verify important information.
          </p>
        </div>
      </div>
    </div>
  );
}
