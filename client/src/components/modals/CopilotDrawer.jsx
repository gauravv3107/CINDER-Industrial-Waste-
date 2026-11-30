/**
 * @module CopilotDrawer
 * @author Developer 3 (AI, Security & DevOps Lead)
 * @description Floating CINDER Copilot assistant button and Drawer powered by /api/ai/copilot (Gemini + fallback).
 */
import React, { useState, useRef, useEffect } from 'react';
import { Drawer } from '../ui/Drawer';
import { Button } from '../ui/Button';
import { Skeleton } from '../ui/Skeleton';
import { useWorkspace } from '../../context/WorkspaceContext';
import { askCopilot } from '../../services/aiService';
import { getCopilotSourceBadge } from '../../utils/aiSource';
import { Sparkles, Send, Bot, User } from 'lucide-react';
import clsx from 'clsx';

const INITIAL_PROMPTS = [
  'Explain Potomac District Energy delta-T fit',
  'How is pipeline thermal loss calculated?',
  'Which hardware lots have the steepest discount?',
];

export function CopilotDrawer() {
  const { activeSite } = useWorkspace();
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [suggestedPrompts, setSuggestedPrompts] = useState(INITIAL_PROMPTS);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: `Hello! I'm CINDER Copilot. Ask me about thermodynamic delta-T matches from ${activeSite?.id || 'ASH-01'}, pipe loss estimates, circular hardware lots, or green infrastructure contracts.`,
      source: 'system',
    },
  ]);

  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading, isOpen]);

  const sendMessage = async (textToSend) => {
    const trimmed = (textToSend ?? inputValue).trim();
    if (!trimmed || isLoading) return;

    const userMsg = { role: 'user', content: trimmed };
    const nextHistory = [...messages, userMsg].slice(-10);
    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setIsLoading(true);

    try {
      const res = await askCopilot({
        message: trimmed,
        history: nextHistory.map((m) => ({ role: m.role, content: m.content })),
        context: {
          activeSite: { id: activeSite?.id, name: activeSite?.facilityName },
          supplyTempC: activeSite?.activeSupplyTempC || 64,
          flowLps: activeSite?.defaultFlowLps || 28.6,
        },
      });

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.reply,
          source: res.source === 'gemini' ? 'gemini' : 'fallback',
          model: res.source === 'gemini' ? res.model || null : null,
        },
      ]);
      if (Array.isArray(res.suggestedPrompts) && res.suggestedPrompts.length > 0) {
        setSuggestedPrompts(res.suggestedPrompts);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: err.message || 'Unable to reach CINDER Copilot right now.',
          source: 'error',
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage();
  };

  return (
    <>
      {/* Floating Copilot Trigger Button with 14s subtle ambient drift & hover inversion */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Open CINDER Copilot"
        className="fixed bottom-6 right-6 z-40 flex items-center gap-2 px-4 py-2.5 rounded-pill bg-thermal text-white shadow-soft border border-thermal/40 animate-copilot-drift hover-invert-terracotta focus:outline-none focus-visible:ring-1 focus-visible:ring-thermal print:hidden font-mono text-xs tracking-[0.03em]"
      >
        <Sparkles className="w-3.5 h-3.5" />
        <span className="font-sans font-medium">Ask Cinder Copilot</span>
        <span className="font-mono text-xs">↗</span>
      </button>

      <Drawer
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="CINDER Copilot"
        subtitle={`Thermodynamic & circularity assistant · ${activeSite?.id || 'ASH-01'}`}
        width="md"
        ariaLabel="CINDER Copilot Assistant"
      >
        <div className="flex flex-col h-[calc(100vh-140px)] text-xs">
          {/* Conversation History */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-3 pr-1 pb-4">
            {messages.map((msg, idx) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={idx}
                  className={clsx(
                    'flex gap-2.5',
                    isUser ? 'justify-end' : 'justify-start'
                  )}
                >
                  {!isUser && (
                    <div className="w-7 h-7 rounded-[3px] bg-thermal-tint border border-thermal/30 text-thermal flex items-center justify-center shrink-0 mt-0.5">
                      <Bot className="w-3.5 h-3.5" />
                    </div>
                  )}

                  <div
                    className={clsx(
                      'max-w-[84%] rounded-[3px] p-3 space-y-1.5 leading-relaxed text-xs shadow-soft',
                      isUser
                        ? 'bg-thermal text-white font-medium'
                        : 'bg-card border border-border-subtle text-tprimary'
                    )}
                  >
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                    {(() => {
                      const badge = getCopilotSourceBadge(msg);
                      if (!badge) return null;
                      return (
                        <div
                          data-ai-source={badge.source}
                          className={clsx(
                            'font-mono text-[9px] uppercase tracking-[0.1em]',
                            badge.source === 'gemini' ? 'text-sustainability font-semibold' : 'text-tmuted'
                          )}
                        >
                          {badge.displayText}
                        </div>
                      );
                    })()}
                  </div>

                  {isUser && (
                    <div className="w-7 h-7 rounded-[3px] bg-card border border-border-subtle text-tsecondary flex items-center justify-center shrink-0 mt-0.5">
                      <User className="w-3.5 h-3.5" />
                    </div>
                  )}
                </div>
              );
            })}

            {isLoading && (
              <div className="flex gap-2.5 items-start">
                <div className="w-7 h-7 rounded-[3px] bg-thermal-tint border border-thermal/30 text-thermal flex items-center justify-center shrink-0">
                  <Bot className="w-3.5 h-3.5 animate-pulse" />
                </div>
                <div className="flex-1 space-y-2 p-3 rounded-[3px] bg-card border border-border-subtle">
                  <Skeleton className="h-3 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            )}
          </div>

          {/* Suggested Prompts */}
          <div className="py-2.5 border-t border-border-subtle space-y-1.5">
            <div className="micro-label">SUGGESTED PROMPTS</div>
            <div className="flex flex-wrap gap-1.5">
              {suggestedPrompts.slice(0, 3).map((prompt, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={isLoading}
                  onClick={() => sendMessage(prompt)}
                  className="text-[11px] px-2.5 py-1 rounded-pill bg-card border border-border-subtle hover:border-thermal text-tsecondary hover:text-thermal hover:-translate-y-0.5 transition-all duration-200 text-left"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          {/* Input Composer */}
          <form onSubmit={handleSubmit} className="pt-2.5 border-t border-border-subtle flex items-center gap-2">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Ask about delta-T fit, pipe loss, or hardware..."
              aria-label="Ask CINDER Copilot"
              className="flex-1 bg-card border border-border-subtle rounded-[3px] px-3 py-2 text-xs text-tprimary placeholder:text-tmuted focus:outline-none focus:border-thermal focus:ring-1 focus:ring-thermal"
            />
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={!inputValue.trim() || isLoading}
              icon={Send}
              aria-label="Send message"
            >
              Send
            </Button>
          </form>
        </div>
      </Drawer>
    </>
  );
}
