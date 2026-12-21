import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AssistantMessage } from '@/features/chat/components/AssistantMessage';

describe('AssistantMessage', () => {
  const sampleMessage = {
    id: 'assistant-1',
    role: 'assistant' as const,
    content: 'Hello from SIAM AI',
    timestamp: '2026-12-21T00:00:00.000Z',
    modelName: 'GPT-4.1',
  };

  it('copies response text to clipboard and shows temporary feedback', async () => {
    const writeText = vi.fn().mockResolvedValueOnce(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    render(<AssistantMessage message={sampleMessage} />);
    fireEvent.click(screen.getByRole('button', { name: /copy response/i }));

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith('Hello from SIAM AI');
      expect(screen.getByText('Copied')).toBeInTheDocument();
    });
  });

  it('handles clipboard errors gracefully without throwing', async () => {
    const writeText = vi.fn().mockRejectedValueOnce(new Error('Permission denied'));
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    render(<AssistantMessage message={sampleMessage} />);
    fireEvent.click(screen.getByRole('button', { name: /copy response/i }));

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledTimes(1);
      expect(screen.getByText('Copy')).toBeInTheDocument();
    });
  });

  it('calls onRegenerate when Regenerate is clicked', () => {
    const onRegenerate = vi.fn();
    render(<AssistantMessage message={sampleMessage} onRegenerate={onRegenerate} />);

    fireEvent.click(screen.getByRole('button', { name: /regenerate response/i }));
    expect(onRegenerate).toHaveBeenCalledWith('assistant-1');
  });
});
