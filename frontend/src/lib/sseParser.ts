export interface ParsedSseEvent {
  event: string;
  data: unknown;
  rawData: string;
}

/**
 * Incremental SSE frame parser handling CRLF, partial frames across chunks,
 * multiple events per chunk, and malformed JSON safely.
 */
export const createSseParser = (
  onEvent: (event: ParsedSseEvent) => void,
  onParseError?: (rawData: string) => void
) => {
  let buffer = '';

  const processFrame = (frame: string): void => {
    if (!frame.trim()) {
      return;
    }

    let eventName = 'message';
    const dataLines: string[] = [];

    for (const line of frame.split('\n')) {
      if (line.startsWith(':')) {
        continue;
      }
      if (line.startsWith('event:')) {
        eventName = line.slice('event:'.length).trim() || 'message';
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice('data:'.length).trimStart());
      }
    }

    if (dataLines.length === 0) {
      return;
    }

    const rawData = dataLines.join('\n');
    try {
      const parsed: unknown = JSON.parse(rawData);
      onEvent({ event: eventName, data: parsed, rawData });
    } catch {
      onParseError?.(rawData);
    }
  };

  return {
    feed: (chunk: string): void => {
      buffer += chunk.replace(/\r\n/g, '\n');

      let separatorIndex = buffer.indexOf('\n\n');
      while (separatorIndex !== -1) {
        const frame = buffer.slice(0, separatorIndex);
        buffer = buffer.slice(separatorIndex + 2);
        processFrame(frame);
        separatorIndex = buffer.indexOf('\n\n');
      }
    },
    flush: (): void => {
      if (buffer.trim()) {
        processFrame(buffer);
        buffer = '';
      }
    },
  };
};
