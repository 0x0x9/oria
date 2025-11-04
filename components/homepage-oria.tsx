'use client';

import { useEffect, useState, useRef, useTransition } from 'react';
import { useFormState } from 'react-dom';

type Message = {
    id: number;
    type: 'user' | 'oria';
    text?: string;
    result?: any;
};

type OriaChatOutput = {
    type: 'response' | 'tool_result' | 'redirect';
    response: string;
    tool?: string;
    data?: any;
};

// Action simulée pour la démonstration
async function oriaChatAction(prevState: any, formData: FormData) {
    const prompt = formData.get('prompt');
    return {
        id: prevState.id + 1,
        result: {
            type: 'response',
            response: `Echo: ${prompt}`
        },
        error: null,
        message: 'success' as const
    };
}

function OriaChatUI({ messages, handleReset, formRef }: { messages: Message[], handleReset: () => void, formRef: React.RefObject<HTMLFormElement> }) {
    const [promptValue, setPromptValue] = useState('');
    const scrollAreaRef = useRef<HTMLDivElement>(null);
    
    useEffect(() => {
        if (scrollAreaRef.current) {
            scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
        }
    }, [messages]);

    return (
        <div className="relative w-full max-w-4xl min-h-[70vh] mx-auto overflow-hidden p-4 bg-white/10 backdrop-blur-lg rounded-lg border border-white/20">
            <div
                ref={scrollAreaRef}
                className="flex-1 p-6 space-y-4 overflow-y-auto h-[calc(70vh-120px)]"
            >
                {messages.map((msg) => (
                    <div key={msg.id} className={`w-fit max-w-[90%] ${msg.type === 'user' ? 'ml-auto' : 'mr-auto'}`}>
                        <div className={`p-3 rounded-2xl ${msg.type === 'user' ? "bg-blue-500 text-white" : "bg-gray-100"}`}>
                            {msg.text || (msg.result && msg.result.response)}
                        </div>
                    </div>
                ))}
            </div>
            
            <div className="relative mt-4">
                <textarea
                    name="prompt"
                    placeholder="Écrivez votre message..."
                    className="w-full p-3 rounded-lg bg-white/5 border border-white/10"
                    value={promptValue}
                    onChange={(e) => setPromptValue(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            formRef.current?.requestSubmit();
                        }
                    }}
                />
                <button 
                    type="submit" 
                    className="absolute right-3 top-1/2 -translate-y-1/2 px-4 py-1 bg-blue-500 text-white rounded-lg"
                >
                    Envoyer
                </button>
            </div>
        </div>
    );
}

export default function HomepageOriaChat() {
    const formRef = useRef<HTMLFormElement>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [isPending, startTransition] = useTransition();
    
    const initialState = { 
        id: 0, 
        result: null as OriaChatOutput | null, 
        error: null as string | null, 
        message: '' as 'success' | 'error' | '' 
    };
    
    const [state, formAction] = useFormState(oriaChatAction, initialState);
    
    const handleReset = () => {
        setMessages([]);
    };

    useEffect(() => {
        if (state.id > 0 && state.message) {
            startTransition(() => {
                if (state.message === 'success' && state.result) {
                    setMessages(prev => [...prev, {
                        id: state.id,
                        type: 'oria',
                        result: state.result,
                    }]);
                } else if (state.message === 'error') {
                    setMessages(prev => [...prev, { 
                        id: state.id, 
                        type: 'oria', 
                        text: `Erreur: ${state.error || 'Une erreur est survenue.'}` 
                    }]);
                }
                
                if (formRef.current) {
                    formRef.current.reset();
                }
            });
        }
    }, [state]);

    return (
        <form
            ref={formRef}
            action={async (formData: FormData) => {
                const prompt = formData.get('prompt') as string;
                if (!prompt.trim()) return;

                startTransition(() => {
                    setMessages(prev => [...prev, { 
                        id: Date.now(), 
                        type: 'user', 
                        text: prompt 
                    }]);

                    const newFormData = new FormData();
                    newFormData.append('prompt', prompt);
                    newFormData.append('context', 'homepage');
                    
                    formAction(newFormData);
                });
            }}
        >
            <OriaChatUI 
                messages={messages} 
                handleReset={handleReset} 
                formRef={formRef} 
            />
        </form>
    );
}