import { describe, expect, it, vi } from 'vitest';
import { createSseParser, type ParsedSseEvent } from '@/lib/sseParser';

describe('createSseParser', () => {
  it('parses standard start, chunk, and done SSE events', () => {
    const events: ParsedSseEvent[] = [];
    const parser = createSseParser((event) => events.push(event));

    parser.feed(
      'event: start\ndata: {"model":"gpt-4.1"}\n\n' +
        'event: chunk\ndata: {"content":"Hello"}\n\n' +
        'event: done\ndata: {"model":"gpt-4.1","finishReason":"stop"}\n\n'
    );
    parser.flush();

    expect(events).toEqual([
      { event: 'start', data: { model: 'gpt-4.1' }, rawData: '{"model":"gpt-4.1"}' },
      { event: 'chunk', data: { content: 'Hello' }, rawData: '{"content":"Hello"}' },
      {
        event: 'done',
        data: { model: 'gpt-4.1', finishReason: 'stop' },
        rawData: '{"model":"gpt-4.1","finishReason":"stop"}',
      },
    ]);
  });

  it('handles partial frames split across multiple chunks', () => {
    const events: ParsedSseEvent[] = [];
    const parser = createSseParser((event) => events.push(event));

    parser.feed('event: chu');
    parser.feed('nk\ndata: {"con');
    parser.feed('tent":"world"}\n\n');
    parser.flush();

    expect(events).toEqual([
      { event: 'chunk', data: { content: 'world' }, rawData: '{"content":"world"}' },
    ]);
  });

  it('handles CRLF line endings and multiple events in one chunk', () => {
    const events: ParsedSseEvent[] = [];
    const parser = createSseParser((event) => events.push(event));

    parser.feed(
      'event: start\r\ndata: {"model":"gemini-2.5-flash"}\r\n\r\n' +
        'event: chunk\r\ndata: {"content":"Hi"}\r\n\r\n'
    );
    parser.flush();

    expect(events).toEqual([
      {
        event: 'start',
        data: { model: 'gemini-2.5-flash' },
        rawData: '{"model":"gemini-2.5-flash"}',
      },
      { event: 'chunk', data: { content: 'Hi' }, rawData: '{"content":"Hi"}' },
    ]);
  });

  it('handles split UTF-8 characters when decoded incrementally', () => {
    const events: ParsedSseEvent[] = [];
    const parser = createSseParser((event) => events.push(event));
    const decoder = new TextDecoder('utf-8');

    const fullBytes = new TextEncoder().encode('event: chunk\ndata: {"content":"🚀"}\n\n');
    const splitIndex = fullBytes.indexOf(0xf0) + 2; // Split inside 4-byte emoji

    parser.feed(decoder.decode(fullBytes.slice(0, splitIndex), { stream: true }));
    parser.feed(decoder.decode(fullBytes.slice(splitIndex), { stream: true }));
    const remaining = decoder.decode();
    if (remaining) {
      parser.feed(remaining);
    }
    parser.flush();

    expect(events).toEqual([
      { event: 'chunk', data: { content: '🚀' }, rawData: '{"content":"🚀"}' },
    ]);
  });

  it('calls onParseError for malformed JSON payloads and ignores unknown events', () => {
    const events: ParsedSseEvent[] = [];
    const onParseError = vi.fn();
    const parser = createSseParser((event) => events.push(event), onParseError);

    parser.feed('event: chunk\ndata: {invalid-json\n\n');
    parser.feed('event: unknown\ndata: {"foo":"bar"}\n\n');
    parser.feed('event: error\ndata: {"message":"Stream failed"}\n\n');
    parser.flush();

    expect(onParseError).toHaveBeenCalledTimes(1);
    expect(onParseError).toHaveBeenCalledWith('{invalid-json');
    expect(events).toEqual([
      { event: 'unknown', data: { foo: 'bar' }, rawData: '{"foo":"bar"}' },
      {
        event: 'error',
        data: { message: 'Stream failed' },
        rawData: '{"message":"Stream failed"}',
      },
    ]);
  });
});
