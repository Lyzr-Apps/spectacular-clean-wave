'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Send, Loader2, Info, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'

// --- Constants ---
const AGENT_ID = '698af33a1b893c8db783d757'
const AGENT_NAME = 'Hi Agent'

// --- Theme ---
const THEME_VARS = {
  '--background': '0 0% 100%',
  '--foreground': '0 0% 9%',
  '--card': '0 0% 99%',
  '--card-foreground': '0 0% 9%',
  '--popover': '0 0% 99%',
  '--popover-foreground': '0 0% 9%',
  '--primary': '0 0% 9%',
  '--primary-foreground': '0 0% 98%',
  '--secondary': '0 0% 96%',
  '--secondary-foreground': '0 0% 9%',
  '--muted': '0 0% 94%',
  '--muted-foreground': '0 0% 45%',
  '--accent': '0 0% 92%',
  '--accent-foreground': '0 0% 9%',
  '--destructive': '0 84% 60%',
  '--destructive-foreground': '0 0% 98%',
  '--border': '0 0% 90%',
  '--input': '0 0% 85%',
  '--ring': '0 0% 9%',
  '--radius': '0.875rem',
} as React.CSSProperties

// --- Types ---
interface ChatMessage {
  id: string
  role: 'user' | 'agent'
  content: string
  timestamp: string
}

// --- Sample Data ---
const SAMPLE_MESSAGES: ChatMessage[] = [
  {
    id: 'sample-1',
    role: 'user',
    content: 'Hello there!',
    timestamp: '2:30 PM',
  },
  {
    id: 'sample-2',
    role: 'agent',
    content: "Hi there! It's great to hear from you! How's your day going?",
    timestamp: '2:30 PM',
  },
  {
    id: 'sample-3',
    role: 'user',
    content: "I'm doing well, thanks for asking!",
    timestamp: '2:31 PM',
  },
  {
    id: 'sample-4',
    role: 'agent',
    content: "That's wonderful to hear! I'm glad you're having a good day. Is there anything I can help you with?",
    timestamp: '2:31 PM',
  },
  {
    id: 'sample-5',
    role: 'user',
    content: 'Can you tell me a fun fact?',
    timestamp: '2:32 PM',
  },
  {
    id: 'sample-6',
    role: 'agent',
    content: "Sure thing! Did you know that honey never spoils? Archaeologists have found 3,000-year-old honey in Egyptian tombs that was still perfectly edible. Nature is truly fascinating!",
    timestamp: '2:32 PM',
  },
]

// --- Helper: Parse agent response ---
function parseAgentResponse(result: any): string {
  const data = result?.response
  if (data?.result?.data?.message) {
    return data.result.data.message
  }
  if (data?.result?.summary) {
    return data.result.summary
  }
  if (typeof data?.result === 'string') {
    return data.result
  }
  if (typeof data === 'string') {
    return data
  }
  if (data?.message) {
    return data.message
  }
  return typeof data === 'object' ? JSON.stringify(data) : String(data ?? 'No response received.')
}

// --- Helper: generate ID ---
let idCounter = 0
function generateId(): string {
  idCounter += 1
  return `msg-${idCounter}-${Date.now()}`
}

// --- Typing indicator component ---
function TypingIndicator() {
  return (
    <div className="flex items-end gap-2.5 px-4 py-2">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
        <span className="text-xs font-semibold">Hi</span>
      </div>
      <div className="rounded-2xl rounded-bl-sm bg-card border border-border px-4 py-3 shadow-sm backdrop-blur-md">
        <div className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '0ms' }} />
          <span className="inline-block h-2 w-2 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '150ms' }} />
          <span className="inline-block h-2 w-2 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    </div>
  )
}

// --- Empty state component ---
function EmptyState() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-16">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary shadow-md mb-5">
        <span className="text-2xl font-bold text-foreground">Hi</span>
      </div>
      <h2 className="text-xl font-semibold text-foreground mb-2 tracking-tight">Start chatting!</h2>
      <p className="text-sm text-muted-foreground text-center max-w-xs leading-relaxed">
        Say hello to the Hi Agent. Type a message below and press send to begin a friendly conversation.
      </p>
    </div>
  )
}

// --- Message bubble component ---
function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === 'user'

  return (
    <div className={`flex items-end gap-2.5 px-4 py-1.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      {!isUser && (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <span className="text-xs font-semibold">Hi</span>
        </div>
      )}
      <div className={`max-w-[75%] ${isUser ? 'ml-auto' : 'mr-auto'}`}>
        <div className={`rounded-2xl px-4 py-2.5 shadow-sm ${isUser ? 'rounded-br-sm bg-primary text-primary-foreground' : 'rounded-bl-sm bg-card text-card-foreground border border-border backdrop-blur-md'}`}>
          <p className="text-sm whitespace-pre-wrap leading-relaxed">{message.content}</p>
        </div>
        <p className={`mt-1 text-[10px] text-muted-foreground px-1 ${isUser ? 'text-right' : 'text-left'}`}>
          {message.timestamp}
        </p>
      </div>
    </div>
  )
}

// --- Agent Status Card ---
function AgentStatusCard({ isActive }: { isActive: boolean }) {
  return (
    <Card className="border border-border bg-card/80 backdrop-blur-md shadow-sm">
      <CardContent className="p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Info className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-xs font-medium text-muted-foreground">Agent</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-foreground">{AGENT_NAME}</span>
            <span className={`inline-block h-2 w-2 rounded-full ${isActive ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/40'}`} />
            <span className="text-[10px] text-muted-foreground">{isActive ? 'Processing' : 'Ready'}</span>
          </div>
        </div>
        <p className="text-[10px] text-muted-foreground mt-1.5">Friendly conversational agent for greetings and casual chat.</p>
      </CardContent>
    </Card>
  )
}

// --- Main Page ---
export default function Home() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [showSampleData, setShowSampleData] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [currentTime, setCurrentTime] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Client-side time initialization
  useEffect(() => {
    setCurrentTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))
    const interval = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))
    }, 30000)
    return () => clearInterval(interval)
  }, [])

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, isLoading])

  // Get displayed messages
  const displayedMessages = showSampleData && messages.length === 0 ? SAMPLE_MESSAGES : messages

  const getCurrentTime = useCallback(() => {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }, [])

  const handleSend = useCallback(async () => {
    const trimmed = inputValue.trim()
    if (!trimmed || isLoading) return

    setError(null)

    const userMessage: ChatMessage = {
      id: generateId(),
      role: 'user',
      content: trimmed,
      timestamp: getCurrentTime(),
    }

    setMessages(prev => [...prev, userMessage])
    setInputValue('')
    setIsLoading(true)
    setActiveAgentId(AGENT_ID)

    try {
      const result = await callAIAgent(trimmed, AGENT_ID)

      if (result.success) {
        const agentText = parseAgentResponse(result)
        const agentMessage: ChatMessage = {
          id: generateId(),
          role: 'agent',
          content: agentText,
          timestamp: getCurrentTime(),
        }
        setMessages(prev => [...prev, agentMessage])
      } else {
        const errorText = result?.error ?? 'Something went wrong. Please try again.'
        setError(errorText)
        const agentMessage: ChatMessage = {
          id: generateId(),
          role: 'agent',
          content: errorText,
          timestamp: getCurrentTime(),
        }
        setMessages(prev => [...prev, agentMessage])
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Network error. Please try again.'
      setError(errorMsg)
      const agentMessage: ChatMessage = {
        id: generateId(),
        role: 'agent',
        content: errorMsg,
        timestamp: getCurrentTime(),
      }
      setMessages(prev => [...prev, agentMessage])
    } finally {
      setIsLoading(false)
      setActiveAgentId(null)
      inputRef.current?.focus()
    }
  }, [inputValue, isLoading, getCurrentTime])

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }, [handleSend])

  return (
    <div style={THEME_VARS} className="min-h-screen bg-background text-foreground flex flex-col" >
      {/* Subtle gradient overlay */}
      <div className="fixed inset-0 pointer-events-none" style={{ background: 'linear-gradient(135deg, hsl(0 0% 99%) 0%, hsl(210 10% 98%) 35%, hsl(0 0% 98%) 70%, hsl(220 8% 99%) 100%)' }} />

      {/* Main content wrapper */}
      <div className="relative z-10 flex flex-col min-h-screen max-w-2xl mx-auto w-full">
        {/* Header */}
        <header className="flex items-center justify-between px-5 py-4 border-b border-border bg-card/80 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <span className="text-sm font-bold">Hi</span>
            </div>
            <div>
              <h1 className="text-base font-semibold text-foreground tracking-tight">{AGENT_NAME}</h1>
              <p className="text-[11px] text-muted-foreground">
                {isLoading ? 'Typing...' : 'Online'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
            <Switch
              id="sample-toggle"
              checked={showSampleData}
              onCheckedChange={setShowSampleData}
            />
          </div>
        </header>

        {/* Chat area */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <div ref={scrollRef} className="flex-1 overflow-y-auto py-4" style={{ scrollBehavior: 'smooth' }}>
            {displayedMessages.length === 0 ? (
              <EmptyState />
            ) : (
              <div className="flex flex-col gap-1">
                {displayedMessages.map((msg) => (
                  <MessageBubble key={msg.id} message={msg} />
                ))}
              </div>
            )}
            {isLoading && <TypingIndicator />}
          </div>
        </div>

        {/* Error display */}
        {error && (
          <div className="mx-4 mb-2 flex items-center gap-2 rounded-xl bg-destructive/10 border border-destructive/20 px-3 py-2">
            <AlertCircle className="h-3.5 w-3.5 text-destructive shrink-0" />
            <p className="text-xs text-destructive">{error}</p>
          </div>
        )}

        {/* Input area */}
        <div className="px-4 pb-4 pt-2 border-t border-border bg-card/80 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <Input
              ref={inputRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Say something..."
              disabled={isLoading}
              className="flex-1 rounded-xl bg-background border-border text-sm placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-ring"
            />
            <Button
              onClick={handleSend}
              disabled={isLoading || !inputValue.trim()}
              size="icon"
              className="h-10 w-10 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm transition-all duration-200 shrink-0"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>

        {/* Agent status footer */}
        <div className="px-4 pb-4">
          <AgentStatusCard isActive={activeAgentId !== null} />
        </div>
      </div>
    </div>
  )
}
