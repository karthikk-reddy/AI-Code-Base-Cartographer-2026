import React, { useState, useRef, useEffect } from 'react';
import {
  Bot,
  Send,
  Sparkles,
  RotateCcw,
  Code2,
  ExternalLink,
  User,
  ArrowRight,
  ShieldAlert,
  HelpCircle,
  CheckCircle2,
  Info
} from 'lucide-react';
import { useProject } from '../../context/ProjectContext.js';
import { api } from '../../services/api.js';
import { ChatMessage, Citation } from '../../types/index.js';

export const AiAssistant: React.FC = () => {
  const { currentProject, setSelectedFile, setCurrentView } = useProject();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputQuery, setInputQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const suggestedQuestions = [
    'Explain the overall architecture of this project.',
    'Where does the application start?',
    'How does authentication and token verification work?',
    'Which modules depend on the database connection?',
    'Trace the data flow for the main API endpoint.',
    'Which functions have the highest cyclomatic complexity?',
    'What security vulnerabilities or risks were discovered?',
    'What could break if I refactor the order service?'
  ];

  // Initialize welcoming message
  useEffect(() => {
    if (currentProject && messages.length === 0) {
      setMessages([
        {
          id: 'msg_welcome',
          role: 'assistant',
          content: `Hello! I am your **Codebase Cartographer RAG Assistant** for **${currentProject.name}**.\n\nAll my answers are grounded in the repository's parsed Abstract Syntax Trees, dependency maps, and indexed source files with verifiable line citations. How can I help you navigate this architecture today?`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    }
  }, [currentProject]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async (queryToSend?: string) => {
    const q = queryToSend || inputQuery;
    if (!q.trim() || !currentProject || loading) return;

    const userMsg: ChatMessage = {
      id: `msg_u_${Date.now()}`,
      role: 'user',
      content: q,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInputQuery('');
    setLoading(true);

    try {
      const history = messages.map(m => ({ role: m.role, content: m.content }));
      const res = await api.askChat(currentProject.id, q, history);

      const aiMsg: ChatMessage = {
        id: `msg_a_${Date.now()}`,
        role: 'assistant',
        content: res.answer,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        citations: res.citations
      };

      setMessages(prev => [...prev, aiMsg]);
    } catch (err: any) {
      setMessages(prev => [
        ...prev,
        {
          id: `msg_err_${Date.now()}`,
          role: 'assistant',
          content: `Error: ${err.message || 'Failed to process RAG question.'}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleCitationClick = (citation: Citation) => {
    setSelectedFile(citation.filePath);
    setCurrentView('code-explorer');
  };

  const handleReset = () => {
    if (!currentProject) return;
    setMessages([
      {
        id: 'msg_welcome_reset',
        role: 'assistant',
        content: `Conversation restarted for **${currentProject.name}**. Ask any question regarding file interactions, bottlenecks, or security.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0b0f19] text-slate-100 overflow-hidden select-none">
      {/* Top Header */}
      <div className="h-14 px-6 border-b border-[#1e293b] flex items-center justify-between bg-[#0e1424] flex-shrink-0">
        <div className="flex items-center space-x-2.5">
          <div className="w-7 h-7 rounded-lg bg-indigo-600/20 text-cyan-400 border border-indigo-500/30 flex items-center justify-center">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-xs font-bold text-white flex items-center space-x-2">
              <span>Codebase RAG Assistant</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-800">
                Grounded Knowledge
              </span>
            </h1>
            <p className="text-[10px] text-slate-400 font-mono">
              Context: {currentProject?.name} ({currentProject?.stats.totalFiles} files indexed)
            </p>
          </div>
        </div>

        <button
          onClick={handleReset}
          className="text-xs text-slate-400 hover:text-white flex items-center space-x-1.5 px-2.5 py-1 rounded bg-[#131d30] border border-[#23314f] transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>New Chat</span>
        </button>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 max-w-4xl w-full mx-auto">
        {messages.map(msg => (
          <div
            key={msg.id}
            className={`flex items-start space-x-3.5 ${
              msg.role === 'user' ? 'justify-end' : 'justify-start'
            }`}
          >
            {msg.role === 'assistant' && (
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-600 to-cyan-500 flex items-center justify-center flex-shrink-0 shadow-md">
                <Bot className="w-4 h-4 text-white" />
              </div>
            )}

            <div
              className={`rounded-2xl p-4 max-w-2xl text-xs leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-cyan-600 text-white rounded-tr-xs shadow-lg shadow-cyan-600/20'
                  : 'bg-[#121a2c] border border-[#1e2a44] text-slate-200 rounded-tl-xs shadow-md'
              }`}
            >
              <div className="whitespace-pre-wrap font-sans">{msg.content}</div>

              {/* Citations Footer */}
              {msg.citations && msg.citations.length > 0 && (
                <div className="mt-4 pt-3 border-t border-[#1e2a44] space-y-1.5">
                  <div className="text-[10px] font-bold text-cyan-400 uppercase font-mono tracking-wider flex items-center space-x-1">
                    <Code2 className="w-3 h-3" />
                    <span>Grounding Citations ({msg.citations.length})</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {msg.citations.map((c, i) => (
                      <button
                        key={i}
                        onClick={() => handleCitationClick(c)}
                        className="text-[10px] font-mono px-2 py-1 rounded bg-[#090d16] hover:bg-[#152036] text-slate-300 border border-[#202f4d] flex items-center space-x-1 transition-colors"
                        title="Click to view file in Code Explorer"
                      >
                        <span className="text-cyan-400">{c.filePath}</span>
                        {c.lineStart && (
                          <span className="text-slate-500">:{c.lineStart}</span>
                        )}
                        <ExternalLink className="w-2.5 h-2.5 text-slate-500" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="text-[9px] text-slate-400 font-mono text-right mt-2">
                {msg.timestamp}
              </div>
            </div>

            {msg.role === 'user' && (
              <div className="w-8 h-8 rounded-lg bg-[#1e293b] flex items-center justify-center flex-shrink-0 text-slate-300">
                <User className="w-4 h-4" />
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex items-start space-x-3.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-600 to-cyan-500 flex items-center justify-center flex-shrink-0 animate-pulse">
              <Bot className="w-4 h-4 text-white" />
            </div>
            <div className="bg-[#121a2c] border border-[#1e2a44] rounded-2xl p-4 text-xs text-slate-400 flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
              <span>Retrieving source context & formulating grounded answer...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Starter Questions (when few messages) */}
      {messages.length <= 2 && (
        <div className="max-w-4xl w-full mx-auto px-6 pb-2">
          <div className="text-[11px] font-semibold text-slate-400 mb-2 flex items-center space-x-1.5">
            <HelpCircle className="w-3.5 h-3.5 text-cyan-400" />
            <span>Suggested Architectural Inquiries:</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {suggestedQuestions.map((q, i) => (
              <button
                key={i}
                onClick={() => handleSend(q)}
                className="text-[11px] px-3 py-1.5 rounded-lg bg-[#11192b] hover:bg-[#18233d] border border-[#1f2b45] text-slate-300 hover:text-white transition-colors text-left"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input Bar */}
      <div className="p-4 border-t border-[#1e293b] bg-[#0d1322]">
        <div className="max-w-4xl mx-auto flex items-center space-x-3">
          <input
            type="text"
            value={inputQuery}
            onChange={e => setInputQuery(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') handleSend();
            }}
            placeholder={`Ask anything about ${currentProject?.name} architecture, symbols, data flow...`}
            className="flex-1 bg-[#131b2e] border border-[#23314f] rounded-xl px-4 py-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 shadow-inner"
            disabled={loading}
          />

          <button
            onClick={() => handleSend()}
            disabled={loading || !inputQuery.trim()}
            className="px-5 py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center space-x-2 shadow-lg shadow-cyan-600/20 disabled:opacity-50 transition-all"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send</span>
          </button>
        </div>
      </div>
    </div>
  );
};
