import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MessageList } from '@/features/chat/components/MessageList';
import { ModelSelector } from '@/features/chat/components/ModelSelector';
import { UserMessage } from '@/features/chat/components/UserMessage';
import { useModelsStore } from '@/stores/useModelsStore';

describe('Chat Experience Polish & Accessibility', () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn();
    useModelsStore.setState({
      models: [
        {
          id: 'gpt-4.1',
          provider: 'openai',
          displayName: 'GPT-4.1',
          capabilities: { chat: true, streaming: true },
          available: true,
        },
      ],
      status: 'success',
      isLoading: false,
      hasLoaded: true,
      error: null,
    });
  });

  it('closes ModelSelector listbox when Escape is pressed', () => {
    render(<ModelSelector selectedModelId="gpt-4.1" onSelectModel={vi.fn()} />);

    const trigger = screen.getByRole('button', { name: /select ai model/i });
    fireEvent.click(trigger);
    expect(screen.getByRole('listbox')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('cancels UserMessage inline editing when Escape is pressed', () => {
    render(
      <UserMessage
        message={{
          id: 'u1',
          role: 'user',
          content: 'Original text',
          timestamp: '2026-12-22T00:00:00Z',
        }}
        onEditAndResend={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /edit message/i }));
    const textarea = screen.getByRole('textbox', { name: /edit message/i });
    fireEvent.change(textarea, { target: { value: 'Changed' } });
    fireEvent.keyDown(textarea, { key: 'Escape' });

    expect(screen.queryByRole('textbox', { name: /edit message/i })).not.toBeInTheDocument();
    expect(screen.getByText('Original text')).toBeInTheDocument();
  });

  it('renders MessageList with ThinkingIndicator status region', () => {
    render(
      <MessageList
        messages={[
          {
            id: 'u1',
            role: 'user',
            content: 'Hello',
            timestamp: '2026-12-22T00:00:00Z',
          },
        ]}
        isThinking
      />
    );

    expect(screen.getByRole('status')).toHaveTextContent(/siam ai is thinking/i);
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
  });
});
