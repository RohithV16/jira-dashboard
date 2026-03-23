import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import React from 'react';
import { useMentions } from '../../hooks/useMentions.js';
import * as api from '../../services/api.js';

vi.mock('../../services/api.js', () => ({
  fetchProjectMembers: vi.fn()
}));

describe('useMentions', () => {
  const mockProjectKey = 'ADW';
  
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('Initial State', () => {
    it('should initialize with dropdown closed', () => {
      const { result } = renderHook(() => useMentions(mockProjectKey));
      
      expect(result.current.showMentionDropdown).toBe(false);
    });

    it('should initialize with empty mention query', () => {
      const { result } = renderHook(() => useMentions(mockProjectKey));
      
      expect(result.current.mentionQuery).toBe('');
    });

    it('should initialize with empty results', () => {
      const { result } = renderHook(() => useMentions(mockProjectKey));
      
      expect(result.current.mentionResults).toEqual([]);
    });

    it('should initialize with loading state false', () => {
      const { result } = renderHook(() => useMentions(mockProjectKey));
      
      expect(result.current.isLoadingMentions).toBe(false);
    });
  });

  describe('handleTextChange', () => {
    it('should detect @ trigger and show dropdown', () => {
      const { result } = renderHook(() => useMentions(mockProjectKey));
      
      act(() => {
        result.current.handleTextChange('Hello @j', 7, { getBoundingClientRect: () => ({ height: 100 }) });
      });
      
      expect(result.current.showMentionDropdown).toBe(true);
    });

    it('should extract mention query after @', () => {
      const { result } = renderHook(() => useMentions(mockProjectKey));
      
      act(() => {
        result.current.handleTextChange('Hello @jo', 10, { getBoundingClientRect: () => ({ height: 100 }) });
      });
      
      expect(result.current.mentionQuery).toBe('jo');
    });

    it('should not show dropdown when @ is followed by space', () => {
      const { result } = renderHook(() => useMentions(mockProjectKey));
      
      act(() => {
        result.current.handleTextChange('Hello @ ', 8, { getBoundingClientRect: () => ({ height: 100 }) });
      });
      
      expect(result.current.showMentionDropdown).toBe(false);
    });

    it('should not show dropdown when no @ symbol', () => {
      const { result } = renderHook(() => useMentions(mockProjectKey));
      
      act(() => {
        result.current.handleTextChange('Hello world', 11, { getBoundingClientRect: () => ({ height: 100 }) });
      });
      
      expect(result.current.showMentionDropdown).toBe(false);
    });

    it('should handle multiple @ symbols - use last one', () => {
      const { result } = renderHook(() => useMentions(mockProjectKey));
      
      act(() => {
        result.current.handleTextChange('@first @second', 14, { getBoundingClientRect: () => ({ height: 100 }) });
      });
      
      expect(result.current.mentionQuery).toBe('second');
    });

    it('should set mention position based on textarea', () => {
      const { result } = renderHook(() => useMentions(mockProjectKey));
      
      act(() => {
        result.current.handleTextChange('@test', 5, { getBoundingClientRect: () => ({ height: 80, width: 400 }) });
      });
      
      expect(result.current.mentionPosition).toEqual({ top: 85, left: 0 });
    });

    it('should call searchMembers after debounce', async () => {
      const mockMembers = [{ accountId: '1', displayName: 'John' }];
      api.fetchProjectMembers.mockResolvedValue(mockMembers);
      
      const { result } = renderHook(() => useMentions(mockProjectKey));
      
      act(() => {
        result.current.handleTextChange('@jo', 3, { getBoundingClientRect: () => ({ height: 100 }) });
      });
      
      await act(async () => {
        vi.advanceTimersByTime(300);
      });
      
      expect(api.fetchProjectMembers).toHaveBeenCalledWith(mockProjectKey, 'jo');
    });

    it('should reset selected index when query changes', async () => {
      const mockMembers = [{ accountId: '1', displayName: 'John' }];
      api.fetchProjectMembers.mockResolvedValue(mockMembers);
      
      const { result } = renderHook(() => useMentions(mockProjectKey));
      
      act(() => {
        result.current.handleTextChange('@jo', 3, { getBoundingClientRect: () => ({ height: 100 }) });
      });
      
      await act(async () => {
        vi.advanceTimersByTime(300);
      });
      
      expect(result.current.selectedIndex).toBe(0);
      expect(result.current.mentionResults).toEqual(mockMembers);
    });
  });

  describe('insertMention', () => {
    it('should insert mention at correct position', () => {
      let textareaValue = 'Hello @jo';
      const mockTextarea = {
        get value() { return textareaValue; },
        set value(v) { textareaValue = v; },
        selectionStart: 8,
        getBoundingClientRect: () => ({ height: 100 })
      };
      
      const { result } = renderHook(() => useMentions(mockProjectKey));
      
      act(() => {
        result.current.handleTextChange(textareaValue, 8, mockTextarea);
      });
      
      const insertResult = result.current.insertMention('John Doe');
      expect(insertResult).toBeDefined();
      expect(insertResult.text).toContain('John Doe');
    });

    it('should close dropdown after insert', () => {
      let textareaValue = 'Hello @j';
      const mockTextarea = {
        get value() { return textareaValue; },
        set value(v) { textareaValue = v; },
        selectionStart: 7,
        getBoundingClientRect: () => ({ height: 100 })
      };
      
      const { result } = renderHook(() => useMentions(mockProjectKey));
      
      act(() => {
        result.current.handleTextChange(textareaValue, 7, mockTextarea);
      });
      
      act(() => {
        result.current.insertMention('John');
      });
      
      expect(result.current.showMentionDropdown).toBe(false);
    });

    it('should reset mention query after insert', () => {
      let textareaValue = '@te';
      const mockTextarea = {
        get value() { return textareaValue; },
        set value(v) { textareaValue = v; },
        selectionStart: 3,
        getBoundingClientRect: () => ({ height: 100 })
      };
      
      const { result } = renderHook(() => useMentions(mockProjectKey));
      
      act(() => {
        result.current.handleTextChange(textareaValue, 3, mockTextarea);
      });
      
      act(() => {
        result.current.insertMention('Jane');
      });
      
      expect(result.current.mentionQuery).toBe('');
    });

    it('should clear results after insert', () => {
      let textareaValue = '@te';
      const mockTextarea = {
        get value() { return textareaValue; },
        set value(v) { textareaValue = v; },
        selectionStart: 3,
        getBoundingClientRect: () => ({ height: 100 })
      };
      
      const { result } = renderHook(() => useMentions(mockProjectKey));
      
      act(() => {
        result.current.handleTextChange(textareaValue, 3, mockTextarea);
      });
      
      act(() => {
        result.current.insertMention('Jane');
      });
      
      expect(result.current.showMentionDropdown).toBe(false);
    });
  });

  describe('handleKeyDown', () => {
    it('should return false when dropdown is not shown', () => {
      const { result } = renderHook(() => useMentions(mockProjectKey));
      
      const returnValue = result.current.handleKeyDown(
        { key: 'ArrowDown', preventDefault: vi.fn() },
        'Some text'
      );
      
      expect(returnValue).toBe(false);
    });

    it('should return false when results are empty', () => {
      const { result } = renderHook(() => useMentions(mockProjectKey));
      
      act(() => {
        result.current.handleTextChange('@', 1, { getBoundingClientRect: () => ({ height: 100 }) });
      });
      
      const returnValue = result.current.handleKeyDown(
        { key: 'ArrowDown', preventDefault: vi.fn() },
        '@'
      );
      
      expect(returnValue).toBe(false);
    });

    it('should navigate down with ArrowDown', async () => {
      const mockMembers = [
        { accountId: '1', displayName: 'John' },
        { accountId: '2', displayName: 'Jane' }
      ];
      api.fetchProjectMembers.mockResolvedValue(mockMembers);
      
      const { result } = renderHook(() => useMentions(mockProjectKey));
      
      act(() => {
        result.current.handleTextChange('@', 1, { getBoundingClientRect: () => ({ height: 100 }) });
      });
      
      await act(async () => {
        vi.advanceTimersByTime(300);
      });
      
      const preventDefault = vi.fn();
      act(() => {
        result.current.handleKeyDown({ key: 'ArrowDown', preventDefault }, '@');
      });
      
      expect(preventDefault).toHaveBeenCalled();
      expect(result.current.selectedIndex).toBe(1);
    });

    it('should wrap around when navigating down past end', async () => {
      const mockMembers = [
        { accountId: '1', displayName: 'John' },
        { accountId: '2', displayName: 'Jane' }
      ];
      api.fetchProjectMembers.mockResolvedValue(mockMembers);
      
      const { result } = renderHook(() => useMentions(mockProjectKey));
      
      act(() => {
        result.current.handleTextChange('@', 1, { getBoundingClientRect: () => ({ height: 100 }) });
      });
      
      await act(async () => {
        vi.advanceTimersByTime(300);
      });
      
      act(() => {
        result.current.handleKeyDown({ key: 'ArrowDown', preventDefault: vi.fn() }, '@');
      });
      
      act(() => {
        result.current.handleKeyDown({ key: 'ArrowDown', preventDefault: vi.fn() }, '@');
      });
      
      expect(result.current.selectedIndex).toBe(0);
    });

    it('should navigate up with ArrowUp', async () => {
      const mockMembers = [
        { accountId: '1', displayName: 'John' },
        { accountId: '2', displayName: 'Jane' }
      ];
      api.fetchProjectMembers.mockResolvedValue(mockMembers);
      
      const { result } = renderHook(() => useMentions(mockProjectKey));
      
      act(() => {
        result.current.handleTextChange('@', 1, { getBoundingClientRect: () => ({ height: 100 }) });
      });
      
      await act(async () => {
        vi.advanceTimersByTime(300);
      });
      
      act(() => {
        result.current.handleKeyDown({ key: 'ArrowUp', preventDefault: vi.fn() }, '@');
      });
      
      expect(result.current.selectedIndex).toBe(1);
    });

    it('should return selected user on Enter', async () => {
      const mockMembers = [
        { accountId: '1', displayName: 'John' },
        { accountId: '2', displayName: 'Jane' }
      ];
      api.fetchProjectMembers.mockResolvedValue(mockMembers);
      
      const { result } = renderHook(() => useMentions(mockProjectKey));
      
      act(() => {
        result.current.handleTextChange('@', 1, { getBoundingClientRect: () => ({ height: 100 }) });
      });
      
      await act(async () => {
        vi.advanceTimersByTime(300);
      });
      
      const preventDefault = vi.fn();
      const returnValue = result.current.handleKeyDown({ key: 'Enter', preventDefault }, '@');
      
      expect(preventDefault).toHaveBeenCalled();
      expect(returnValue).toEqual({ accountId: '1', displayName: 'John' });
    });

    it('should return selected user on Tab', async () => {
      const mockMembers = [
        { accountId: '1', displayName: 'John' },
        { accountId: '2', displayName: 'Jane' }
      ];
      api.fetchProjectMembers.mockResolvedValue(mockMembers);
      
      const { result } = renderHook(() => useMentions(mockProjectKey));
      
      act(() => {
        result.current.handleTextChange('@', 1, { getBoundingClientRect: () => ({ height: 100 }) });
      });
      
      await act(async () => {
        vi.advanceTimersByTime(300);
      });
      
      act(() => {
        result.current.handleKeyDown({ key: 'ArrowDown', preventDefault: vi.fn() }, '@');
      });
      
      const preventDefault = vi.fn();
      const returnValue = result.current.handleKeyDown({ key: 'Tab', preventDefault }, '@');
      
      expect(preventDefault).toHaveBeenCalled();
      expect(returnValue).toEqual({ accountId: '2', displayName: 'Jane' });
    });

    it('should close dropdown on Escape', async () => {
      const mockMembers = [{ accountId: '1', displayName: 'John' }];
      api.fetchProjectMembers.mockResolvedValue(mockMembers);
      
      const { result } = renderHook(() => useMentions(mockProjectKey));
      
      act(() => {
        result.current.handleTextChange('@', 1, { getBoundingClientRect: () => ({ height: 100 }) });
      });
      
      await act(async () => {
        vi.advanceTimersByTime(300);
      });
      
      expect(result.current.showMentionDropdown).toBe(true);
      expect(result.current.mentionResults.length).toBeGreaterThan(0);
      
      const preventDefault = vi.fn();
      const returnValue = result.current.handleKeyDown({ key: 'Escape', preventDefault }, '@');
      
      expect(preventDefault).toHaveBeenCalled();
      expect(returnValue).toBe(true);
      
      await act(async () => {});
      
      expect(result.current.showMentionDropdown).toBe(false);
    });

    it('should return false for unhandled keys', () => {
      const { result } = renderHook(() => useMentions(mockProjectKey));
      
      act(() => {
        result.current.handleTextChange('@', 1, { getBoundingClientRect: () => ({ height: 100 }) });
      });
      
      const returnValue = result.current.handleKeyDown({ key: 'Space', preventDefault: vi.fn() }, '@');
      
      expect(returnValue).toBe(false);
    });
  });

  describe('closeMentionDropdown', () => {
    it('should close dropdown', () => {
      const { result } = renderHook(() => useMentions(mockProjectKey));
      
      act(() => {
        result.current.handleTextChange('@test', 5, { getBoundingClientRect: () => ({ height: 100 }) });
      });
      
      act(() => {
        result.current.closeMentionDropdown();
      });
      
      expect(result.current.showMentionDropdown).toBe(false);
    });

    it('should clear mention query', () => {
      const { result } = renderHook(() => useMentions(mockProjectKey));
      
      act(() => {
        result.current.handleTextChange('@test', 5, { getBoundingClientRect: () => ({ height: 100 }) });
      });
      
      act(() => {
        result.current.closeMentionDropdown();
      });
      
      expect(result.current.mentionQuery).toBe('');
    });

    it('should clear results', async () => {
      const mockMembers = [{ accountId: '1', displayName: 'John' }];
      api.fetchProjectMembers.mockResolvedValue(mockMembers);
      
      const { result } = renderHook(() => useMentions(mockProjectKey));
      
      act(() => {
        result.current.handleTextChange('@', 1, { getBoundingClientRect: () => ({ height: 100 }) });
      });
      
      await act(async () => {
        vi.advanceTimersByTime(300);
      });
      
      act(() => {
        result.current.closeMentionDropdown();
      });
      
      expect(result.current.mentionResults).toEqual([]);
    });
  });

  describe('getCaretCoordinates', () => {
    it('should return position from textarea', () => {
      const mockTextarea = {
        getBoundingClientRect: () => ({ height: 100, width: 300, left: 50, top: 200 })
      };
      
      const { result } = renderHook(() => useMentions(mockProjectKey));
      
      const position = result.current.getCaretCoordinates(mockTextarea);
      
      expect(position).toEqual({ top: 105, left: 0 });
    });

    it('should handle null textarea', () => {
      const { result } = renderHook(() => useMentions(mockProjectKey));
      
      const position = result.current.getCaretCoordinates(null);
      
      expect(position).toEqual({ top: 0, left: 0 });
    });
  });

  describe('API Error Handling', () => {
    it('should handle API errors gracefully', async () => {
      api.fetchProjectMembers.mockRejectedValue(new Error('API Error'));
      
      const { result } = renderHook(() => useMentions(mockProjectKey));
      
      act(() => {
        result.current.handleTextChange('@test', 5, { getBoundingClientRect: () => ({ height: 100 }) });
      });
      
      await act(async () => {
        vi.advanceTimersByTime(300);
      });
      
      expect(result.current.mentionResults).toEqual([]);
      expect(result.current.isLoadingMentions).toBe(false);
    });

    it('should reset loading state after error', async () => {
      api.fetchProjectMembers.mockRejectedValue(new Error('API Error'));
      
      const { result } = renderHook(() => useMentions(mockProjectKey));
      
      act(() => {
        result.current.handleTextChange('@', 1, { getBoundingClientRect: () => ({ height: 100 }) });
      });
      
      await act(async () => {
        vi.advanceTimersByTime(300);
      });
      
      expect(result.current.isLoadingMentions).toBe(false);
    });
  });

  describe('Cleanup', () => {
    it('should clear debounce timer on unmount', () => {
      const clearTimeoutSpy = vi.spyOn(global, 'clearTimeout');
      
      const { result, unmount } = renderHook(() => useMentions(mockProjectKey));
      
      act(() => {
        result.current.handleTextChange('@test', 5, { getBoundingClientRect: () => ({ height: 100 }) });
      });
      
      unmount();
      
      expect(clearTimeoutSpy).toHaveBeenCalled();
    });
  });
});
