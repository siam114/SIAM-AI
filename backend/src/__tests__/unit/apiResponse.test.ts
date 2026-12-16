import { Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { sendSuccess } from '../../utils/apiResponse.js';

describe('apiResponse sendSuccess', () => {
  it('sends default 200 JSON response with data', () => {
    const json = vi.fn();
    const status = vi.fn(() => ({ json }));
    const res = { status } as unknown as Response;

    sendSuccess(res, {
      message: 'Operation succeeded',
      data: { id: '123' },
    });

    expect(status).toHaveBeenCalledWith(200);
    expect(json).toHaveBeenCalledWith({
      success: true,
      message: 'Operation succeeded',
      data: { id: '123' },
    });
  });

  it('supports custom statusCode and omits data when undefined', () => {
    const json = vi.fn();
    const status = vi.fn(() => ({ json }));
    const res = { status } as unknown as Response;

    sendSuccess(res, {
      statusCode: 201,
      message: 'Created',
    });

    expect(status).toHaveBeenCalledWith(201);
    expect(json).toHaveBeenCalledWith({
      success: true,
      message: 'Created',
    });
  });
});
